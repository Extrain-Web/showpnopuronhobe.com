"use client";

import React, { useState } from 'react';
import { FiMapPin, FiSearch } from 'react-icons/fi';
import { useGetMyDealershipsQuery, useFindDealersQuery } from '@/redux/api/mlmApi';
import AreaPicker, { AREA_LABEL, AREA_LEVELS, AreaLevel, EMPTY_AREA } from './AreaPicker';

/** Member view: my dealership areas, and who the dealer of any place is. No amounts here. */
export default function DealerInfo() {
    const { data: mine } = useGetMyDealershipsQuery();
    const [area, setArea] = useState(EMPTY_AREA);
    const { data, isFetching, isError } = useFindDealersQuery({ division: area.division, district: area.district }, { skip: !area.division });
    const dealers: any[] = area.division ? data?.data || [] : [];
    const my: any[] = mine?.data || [];

    const dealerOf = (i: number) =>
        dealers.find(d => d.level === AREA_LEVELS[i] && AREA_LEVELS.slice(0, i + 1).every(l => d[l] === area[l]))?.dealer;

    return (
        <>
            {my.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                    <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-3"><FiMapPin className="text-teal-600" /> My dealership</h2>
                    <ul className="space-y-2">
                        {my.map(d => (
                            <li key={d._id} className="rounded-lg bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900">
                                {d.place}<span className="block text-xs font-normal text-teal-700">{AREA_LABEL[d.level as AreaLevel]} dealer</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-3"><FiSearch className="text-teal-600" /> Dealerships in Bangladesh</h2>
                <AreaPicker value={area} onChange={setArea} extra={dealers} />
                {!area.division ? <p className="text-sm text-gray-500 mt-4">Choose a place to see its dealer.</p>
                    : isError ? <p className="text-sm text-red-600 mt-4">Could not load the dealers.</p> : (
                        <ul className="mt-4 divide-y divide-gray-100">
                            {AREA_LEVELS.map((l, i) => {
                                if (!area[l]) return null;
                                const dealer = dealerOf(i);
                                return (
                                    <li key={l} className="py-3 flex items-center justify-between gap-3 text-sm">
                                        <span className="min-w-0"><span className="block text-xs text-gray-500">{AREA_LABEL[l]}</span><b className="text-gray-800 break-words">{area[l]}</b></span>
                                        {isFetching ? <span className="text-gray-400">…</span>
                                            : dealer ? <span className="text-right font-semibold text-teal-700">{dealer.name}<span className="block text-xs font-normal text-gray-500">#{dealer.memberId}</span></span>
                                                : <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-700 whitespace-nowrap">No dealer yet</span>}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
            </div>
        </>
    );
}
