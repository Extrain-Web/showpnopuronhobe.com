"use client";

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useGetRoyaltyQuery, useDistributeRoyaltyMutation, errMsg, taka, lastMonths, monthLabel } from '@/redux/api/mlmApi';
import { PageHead, Panel, inputCls, btnPrimary } from '@/components/mlm/AdminUi';

// Same rounding as the server, so the preview is what is paid.
const floor2 = (n: number) => Math.floor(Math.round(n * 1e6) / 1e4) / 100;

export default function AdminRoyaltyPage() {
    const { data, isLoading, isError } = useGetRoyaltyQuery();
    const [distribute, { isLoading: paying }] = useDistributeRoyaltyMutation();
    const [month, setMonth] = useState('');
    const [total, setTotal] = useState('');
    const [amounts, setAmounts] = useState<Record<number, string>>({});
    const [note, setNote] = useState('');
    const r = data?.data;

    if (isError) return <div className="p-10 text-center text-red-500">Could not load royalty.</div>;
    if (isLoading || !r) return <div className="p-10 text-center text-gray-400 animate-pulse">Loading…</div>;

    const selected = month || r.currentMonth;
    const isPaid = (m: string) => r.history.some((h: any) => h.month === m);
    const rows: any[] = r.ranks.map((k: any) => {
        const pool = Math.max(0, Number(amounts[k.rank]) || 0);
        return { ...k, pool, each: k.members ? floor2(pool / k.members) : 0 };
    });
    const willPay = rows.reduce((a, k) => a + k.each * k.members, 0);

    const split = () => setAmounts(Object.fromEntries(r.ranks.map((k: any) => [k.rank, String(floor2((Number(total) || 0) * k.percent / 100))])));

    const pay = async () => {
        if (!confirm(`Pay ${taka(willPay)} royalty for ${monthLabel(selected)} to member wallets?\nThis cannot be undone, and a month can be paid only once.`)) return;
        try {
            const res = await distribute({ month: selected, note, amounts: rows.map(k => ({ rank: k.rank, amount: k.pool })) }).unwrap();
            toast.success(`${taka(res.data.amount)} royalty paid`);
            setAmounts({}); setTotal(''); setNote('');
        } catch (e) { toast.error(errMsg(e)); }
    };

    return (
        <div className="space-y-5">
            <PageHead title="Royalty" sub="Once a month, give rank holders a share of the company profit. You decide the amounts; members of the same rank get equal shares." />

            <Panel title="Pay royalty">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                    <label className="text-xs text-gray-500">Month
                        <select value={selected} onChange={e => setMonth(e.target.value)} className={`${inputCls} mt-1`}>
                            {lastMonths(r.currentMonth).map(m => <option key={m} value={m}>{monthLabel(m)}{isPaid(m) ? ' (paid)' : ''}</option>)}
                        </select>
                    </label>
                    <label className="text-xs text-gray-500">Total royalty (optional)
                        <input type="number" min={0} step="0.01" value={total} onChange={e => setTotal(e.target.value)} placeholder="৳" className={`${inputCls} mt-1`} />
                    </label>
                    <button type="button" onClick={split} disabled={!(Number(total) > 0)} className="self-end px-4 py-2 rounded-md text-sm font-bold border border-gray-300 disabled:opacity-40">Split by rank %</button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs text-gray-500 border-b bg-gray-50">
                                <th className="p-2 text-left">Rank</th><th className="p-2 text-center">Rank %</th><th className="p-2 text-center">Members</th>
                                <th className="p-2 text-left">Amount for this rank</th><th className="p-2 text-right">Each gets</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(k => (
                                <tr key={k.rank} className="border-b border-gray-50">
                                    <td className="p-2">Rank {k.rank} · {k.name}</td>
                                    <td className="p-2 text-center text-gray-500">{k.percent}%</td>
                                    <td className="p-2 text-center">{k.members}</td>
                                    <td className="p-2">
                                        <input type="number" min={0} step="0.01" aria-label={`Amount for rank ${k.rank}`} value={amounts[k.rank] ?? ''}
                                            onChange={e => setAmounts(a => ({ ...a, [k.rank]: e.target.value }))} placeholder="৳" className={`${inputCls} min-w-[110px] max-w-[160px]`} />
                                    </td>
                                    <td className="p-2 text-right font-bold">{k.members ? taka(k.each) : <span className="text-xs text-gray-400 font-normal">no members, not paid</span>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <input value={note} onChange={e => setNote(e.target.value)} maxLength={200} placeholder="Note for your own record (optional)" className={`${inputCls} mt-4`} />
                <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                    <p className="text-sm text-gray-600">Will be paid: <b className="text-lg text-gray-800">{taka(willPay)}</b></p>
                    <button onClick={pay} disabled={paying || willPay <= 0 || isPaid(selected)} className={btnPrimary}>
                        {paying ? 'Paying…' : isPaid(selected) ? `${monthLabel(selected)} is already paid` : `Pay for ${monthLabel(selected)}`}
                    </button>
                </div>
            </Panel>

            <Panel title="Royalty history">
                {r.history.length === 0 ? <p className="text-sm text-gray-400">No royalty paid yet.</p> : (
                    <div className="space-y-3">
                        {r.history.map((h: any) => (
                            <details key={h._id} className="border border-gray-100 rounded-lg p-3">
                                <summary className="cursor-pointer text-sm">
                                    <b className="mr-4">{monthLabel(h.month)}</b><span className="mr-4">{taka(h.amount)} paid</span>
                                    <span className="text-xs text-gray-400">{new Date(h.createdAt).toLocaleString()}</span>
                                </summary>
                                {h.note && <p className="text-xs text-gray-500 mt-2">{h.note}</p>}
                                <table className="w-full text-xs mt-2">
                                    <tbody>
                                        {h.breakdown.map((b: any) => (
                                            <tr key={b.rank} className="border-t border-gray-50">
                                                <td className="py-1">Rank {b.rank} · {b.name}</td><td>{b.members} members</td><td className="text-right">{taka(b.perMember)} each</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </details>
                        ))}
                    </div>
                )}
            </Panel>
        </div>
    );
}
