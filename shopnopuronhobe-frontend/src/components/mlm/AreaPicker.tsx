"use client";

import React, { useEffect, useState } from 'react';
import { BD_DIVISIONS, BD_LOCATIONS } from '@/data/bdLocations';
import { inputCls } from './AdminUi';

export const AREA_LEVELS = ['division', 'district', 'thana', 'union'] as const;
export type AreaLevel = typeof AREA_LEVELS[number];
export type Area = Record<AreaLevel, string>;
export const EMPTY_AREA: Area = { division: '', district: '', thana: '', union: '' };
export const AREA_LABEL: Record<AreaLevel, string> = { division: 'Division', district: 'District', thana: 'Thana', union: 'Union' };

type Named = [name: string, bangla: string];
type Thana = [name: string, bangla: string, unions: Named[]];

// District → thanas/upazilas → unions. About 200 KB, so it is loaded only where it is used.
// Source: github.com/nuhil/bangladesh-geocode (MIT), plus the metropolitan thanas.
let areasPromise: Promise<Record<string, Thana[]>> | null = null;
const loadAreas = () => {
    areasPromise ??= fetch('/data/bd-areas.json')
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .catch(e => { areasPromise = null; throw e; });
    return areasPromise;
};

const OTHER = '__other__';

/**
 * Division → District → Thana → Union, down to `level`.
 * `allowOther` lets the admin type a thana/union/ward that is not in the list;
 * `extra` adds such typed places to the options elsewhere.
 */
export default function AreaPicker({ value, onChange, level = 'union', allowOther = false, extra = [] }: {
    value: Area; onChange: (a: Area) => void; level?: AreaLevel; allowOther?: boolean; extra?: Partial<Area>[];
}) {
    const [areas, setAreas] = useState<Record<string, Thana[]> | null>(null);
    const [failed, setFailed] = useState(false);
    const [typing, setTyping] = useState({ thana: false, union: false });

    useEffect(() => {
        let alive = true;
        loadAreas().then(a => alive && setAreas(a)).catch(() => alive && setFailed(true));
        return () => { alive = false; };
    }, []);

    const depth = AREA_LEVELS.indexOf(level);
    const thanas = areas?.[value.district] || [];
    const unions = thanas.find(t => t[0] === value.thana)?.[2] || [];
    const withExtra = (list: Named[], names: (string | undefined)[]): Named[] =>
        [...list, ...[...new Set(names)].filter((n): n is string => !!n && !list.some(l => l[0] === n)).map((n): Named => [n, ''])];

    const thanaOptions = withExtra(thanas.map((t): Named => [t[0], t[1]]), extra.filter(e => e.district === value.district).map(e => e.thana));
    const unionOptions = withExtra(unions, extra.filter(e => e.district === value.district && e.thana === value.thana).map(e => e.union));

    const set = (l: AreaLevel, v: string) => {
        const next = { ...value, [l]: v };
        AREA_LEVELS.slice(AREA_LEVELS.indexOf(l) + 1).forEach(x => { next[x] = ''; });
        onChange(next);
    };
    const pick = (l: 'thana' | 'union', v: string) => {
        setTyping(t => (l === 'thana' ? { thana: v === OTHER, union: false } : { ...t, union: v === OTHER }));
        set(l, v === OTHER ? '' : v);
    };
    const pickUpper = (l: 'division' | 'district', v: string) => {
        setTyping({ thana: false, union: false });
        set(l, v);
    };

    const select = (l: 'thana' | 'union', label: string, options: Named[], disabled: boolean) => (
        <div>
            <select aria-label={label} value={typing[l] ? OTHER : value[l]} disabled={disabled} onChange={e => pick(l, e.target.value)} className={inputCls}>
                <option value="">{!areas && !failed ? 'Loading…' : `Select ${label}`}</option>
                {options.map(([n, bn]) => <option key={n} value={n}>{bn ? `${n} · ${bn}` : n}</option>)}
                {allowOther && <option value={OTHER}>➕ Not in the list: type it</option>}
            </select>
            {typing[l] && !disabled && (
                <input autoFocus maxLength={60} value={value[l]} onChange={e => set(l, e.target.value)}
                    placeholder={`${label} name`} aria-label={`${label} name`} className={`${inputCls} mt-2`} />
            )}
        </div>
    );

    return (
        <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select aria-label="Division" value={value.division} onChange={e => pickUpper('division', e.target.value)} className={inputCls}>
                    <option value="">Select Division</option>
                    {BD_DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                {depth >= 1 && (
                    <select aria-label="District" value={value.district} disabled={!value.division} onChange={e => pickUpper('district', e.target.value)} className={inputCls}>
                        <option value="">Select District</option>
                        {(BD_LOCATIONS[value.division] || []).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                )}
                {depth >= 2 && select('thana', 'Thana / Upazila', thanaOptions, !value.district)}
                {depth >= 3 && select('union', 'Union / Ward', unionOptions, !value.thana)}
            </div>
            {failed && <p className="text-xs text-red-600 mt-2">Could not load the thana and union list. Reload the page.</p>}
        </>
    );
}
