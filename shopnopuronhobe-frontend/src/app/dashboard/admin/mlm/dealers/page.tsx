"use client";

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiTrash2, FiPlus } from 'react-icons/fi';
import { BD_DIVISIONS, BD_LOCATIONS } from '@/data/bdLocations';
import {
    useGetDealersQuery, useAddDealerMutation, useUpdateDealerMutation, useDeleteDealerMutation, usePayDealersMutation,
    errMsg, taka, lastMonths, monthLabel,
} from '@/redux/api/mlmApi';
import { PageHead, Panel, Pager, Stat, inputCls, btnPrimary, memberName } from '@/components/mlm/AdminUi';
import AreaPicker, { AREA_LABEL, AREA_LEVELS, AreaLevel, EMPTY_AREA } from '@/components/mlm/AreaPicker';
import MemberPicker from '@/components/mlm/MemberPicker';

const place = (d: any) => [d.union, d.thana, d.district, d.division].filter(Boolean).join(', ');

export default function AdminDealersPage() {
    const [filter, setFilter] = useState({ page: 1, month: '', level: '', division: '', district: '', search: '' });
    const setF = (p: Partial<typeof filter>) => setFilter(f => ({ ...f, page: 1, ...p }));
    const { data, isFetching, isError } = useGetDealersQuery(Object.fromEntries(Object.entries(filter).filter(([, v]) => v !== '')));
    const rows: any[] = data?.data || [];
    const meta = data?.meta;
    const month: string = filter.month || meta?.currentMonth || '';

    const [pay, { isLoading: paying }] = usePayDealersMutation();
    const [update] = useUpdateDealerMutation();
    const [remove] = useDeleteDealerMutation();

    const run = async (action: Promise<any>, done: string | ((r: any) => string)) => {
        try {
            const r = await action;
            toast.success(typeof done === 'string' ? done : done(r));
        } catch (e) { toast.error(errMsg(e)); }
    };
    const paidText = (r: any) => `${taka(r.data.total)} paid to ${r.data.count} dealership${r.data.count > 1 ? 's' : ''}`;

    const payAll = () => {
        if (!confirm(`Pay ${taka(meta.dueTotal)} to ${meta.dueCount} dealership(s) for ${monthLabel(month)}?\nThis covers every unpaid dealership, not only the ones listed here. It cannot be undone.`)) return;
        run(pay({ month }).unwrap(), paidText);
    };
    const payOne = (d: any) => {
        if (!confirm(`Pay ${taka(d.amount)} to ${memberName(d.user)} for ${place(d)}, ${monthLabel(month)}?\nThis cannot be undone.`)) return;
        run(pay({ month, id: d._id }).unwrap(), paidText);
    };
    const onRemove = (d: any) => {
        if (!confirm(`Remove the dealership of ${place(d)}? Past payments stay in the records.`)) return;
        run(remove(d._id).unwrap(), 'Dealership removed');
    };

    return (
        <div className="space-y-5">
            <PageHead title="Dealerships" sub="Give a dealership for any division, district, thana or union, and set its monthly commission. Members never see the amounts you set." />

            <AddDealer />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="rounded-xl p-4 bg-white border border-gray-200 text-xs text-gray-500">Commission month
                    <select value={month} onChange={e => setF({ month: e.target.value })} className={`${inputCls} mt-1`}>
                        {meta && lastMonths(meta.currentMonth).map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
                    </select>
                </label>
                <Stat label="Paid for this month" value={taka(meta?.paidTotal)} tone="green" />
                <Stat label={`Still due (${meta?.dueCount ?? 0})`} value={taka(meta?.dueTotal)} tone="amber" />
                <button onClick={payAll} disabled={paying || !meta?.dueCount} className={btnPrimary}>{paying ? 'Paying…' : 'Pay all due'}</button>
            </div>

            <Panel title="All dealerships" right={<span className="text-xs text-gray-400">{meta?.total ?? 0} found</span>}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                    <select aria-label="Filter by level" value={filter.level} onChange={e => setF({ level: e.target.value })} className={inputCls}>
                        <option value="">All levels</option>
                        {AREA_LEVELS.map(l => <option key={l} value={l}>{AREA_LABEL[l]}</option>)}
                    </select>
                    <select aria-label="Filter by division" value={filter.division} onChange={e => setF({ division: e.target.value, district: '' })} className={inputCls}>
                        <option value="">All divisions</option>
                        {BD_DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select aria-label="Filter by district" value={filter.district} disabled={!filter.division} onChange={e => setF({ district: e.target.value })} className={inputCls}>
                        <option value="">All districts</option>
                        {(BD_LOCATIONS[filter.division] || []).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <input value={filter.search} onChange={e => setF({ search: e.target.value })} placeholder="Search dealer or place…" className={inputCls} />
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs text-gray-500 border-b bg-gray-50">
                                <th className="p-2 text-left">Place</th><th className="p-2 text-left">Dealer</th><th className="p-2 text-right">Monthly amount</th>
                                <th className="p-2 text-center">{month && monthLabel(month)}</th><th className="p-2 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-400">{isFetching ? 'Loading…' : isError ? 'Could not load dealerships.' : 'No dealership found.'}</td></tr>}
                            {rows.map(d => (
                                <DealerRow key={d._id} d={d} paying={paying} onPay={() => payOne(d)} onRemove={() => onRemove(d)}
                                    onToggle={() => run(update({ id: d._id, active: !d.active }).unwrap(), d.active ? 'Dealership turned off' : 'Dealership turned on')} />
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pager meta={meta} page={filter.page} setPage={page => setFilter(f => ({ ...f, page }))} />
            </Panel>
        </div>
    );
}

function DealerRow({ d, paying, onPay, onToggle, onRemove }: { d: any; paying: boolean; onPay: () => void; onToggle: () => void; onRemove: () => void }) {
    const [edit, setEdit] = useState<{ user: any; amount: string } | null>(null);
    const [update, { isLoading }] = useUpdateDealerMutation();

    const save = async () => {
        if (!edit?.user) { toast.error('Choose a dealer'); return; }
        try {
            await update({ id: d._id, user: edit.user._id, amount: Number(edit.amount) || 0 }).unwrap();
            toast.success('Dealership saved');
            setEdit(null);
        } catch (e) { toast.error(errMsg(e)); }
    };

    return (
        <>
            <tr className={`border-b border-gray-50 ${d.active ? '' : 'opacity-60'}`}>
                <td className="p-2"><p className="font-semibold text-gray-800">{place(d)}</p><p className="text-xs text-gray-400">{AREA_LABEL[d.level as AreaLevel]}</p></td>
                <td className="p-2">{d.user ? <>{memberName(d.user)}<p className="text-xs text-gray-400">#{d.user.memberId} · {d.user.phone}</p></> : <span className="text-red-600">Account deleted</span>}</td>
                <td className="p-2 text-right font-bold">{d.amount > 0 ? taka(d.amount) : <span className="text-xs font-normal text-gray-400">not set</span>}</td>
                <td className="p-2 text-center whitespace-nowrap">
                    {d.paidAmount !== null ? <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-700">Paid {taka(d.paidAmount)}</span>
                        : !d.active ? <span className="text-xs text-gray-500">Off</span>
                            : d.amount > 0 && d.user ? <button onClick={onPay} disabled={paying} className="text-xs font-bold px-3 py-1.5 rounded-md bg-green-600 text-white disabled:opacity-40">Pay</button>
                                : <span className="text-xs text-gray-400">—</span>}
                </td>
                <td className="p-2">
                    <div className="flex justify-end gap-1.5">
                        <button onClick={onToggle} className="px-2 h-8 rounded-md bg-gray-100 text-gray-700 text-xs font-bold whitespace-nowrap">{d.active ? 'Turn off' : 'Turn on'}</button>
                        <button onClick={() => setEdit(edit ? null : { user: d.user, amount: String(d.amount || '') })} title="Change dealer or amount" className="w-8 h-8 rounded-md bg-blue-50 text-blue-700 flex items-center justify-center"><FiEdit2 /></button>
                        <button onClick={onRemove} title="Remove" className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center"><FiTrash2 /></button>
                    </div>
                </td>
            </tr>
            {edit && (
                <tr className="bg-blue-50/40">
                    <td colSpan={5} className="p-3">
                        <div className="grid grid-cols-1 md:grid-cols-[1fr_200px_auto_auto] items-start gap-2">
                            <MemberPicker value={edit.user} onChange={user => setEdit({ ...edit, user })} />
                            <input type="number" min={0} step="0.01" aria-label="Monthly amount" value={edit.amount} onChange={e => setEdit({ ...edit, amount: e.target.value })} placeholder="Monthly amount ৳" className={inputCls} />
                            <button onClick={save} disabled={isLoading} className={btnPrimary}>Save</button>
                            <button onClick={() => setEdit(null)} className="px-4 py-2 rounded-md text-sm font-bold border border-gray-300 bg-white">Cancel</button>
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
}

function AddDealer() {
    const [level, setLevel] = useState<AreaLevel>('thana');
    const [area, setArea] = useState(EMPTY_AREA);
    const [user, setUser] = useState<any>(null);
    const [amount, setAmount] = useState('');
    const [round, setRound] = useState(0); // a new key clears what was typed inside the pickers
    const [add, { isLoading }] = useAddDealerMutation();

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!area[level].trim()) { toast.error(`Choose a ${level}`); return; }
        if (!user) { toast.error('Choose a dealer'); return; }
        try {
            await add({ ...area, level, user: user._id, amount: Number(amount) || 0 }).unwrap();
            toast.success(`${memberName(user)} is now the dealer of ${area[level]}`);
            setArea(EMPTY_AREA); setUser(null); setAmount(''); setRound(n => n + 1);
        } catch (err) { toast.error(errMsg(err)); }
    };

    return (
        <Panel title="Give a dealership">
            <form onSubmit={submit} className="space-y-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Dealership level">
                    {AREA_LEVELS.map(l => (
                        <button type="button" key={l} aria-pressed={level === l} onClick={() => setLevel(l)}
                            className={`px-4 py-2 rounded-md text-sm font-bold border ${level === l ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-200 text-gray-600'}`}>{AREA_LABEL[l]}</button>
                    ))}
                </div>
                <AreaPicker key={`area-${round}`} value={area} onChange={setArea} level={level} allowOther />
                <div className="grid grid-cols-1 md:grid-cols-[1fr_220px_auto] items-start gap-3">
                    <MemberPicker key={`member-${round}`} value={user} onChange={setUser} />
                    <input type="number" min={0} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Monthly commission ৳" aria-label="Monthly commission" className={inputCls} />
                    <button disabled={isLoading} className={`${btnPrimary} flex items-center justify-center gap-1.5`}><FiPlus /> {isLoading ? 'Saving…' : 'Give dealership'}</button>
                </div>
            </form>
        </Panel>
    );
}
