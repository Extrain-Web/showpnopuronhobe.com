"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { FiArrowLeft, FiClock, FiList } from 'react-icons/fi';
import { useGetMySummaryQuery, useGetMyTransactionsQuery, taka } from '@/redux/api/mlmApi';

// txType is the wallet transaction type; without one the commission has no rules yet.
const COMMISSIONS: Record<string, { title: string; txType?: string; about: string }> = {
    refer: { title: 'Refer Commission', txType: 'referral_bonus', about: 'Earned when the people you referred become Active members.' },
    generation: { title: 'Generation Commission', txType: 'generation', about: 'Your share when someone in your team earns a referral bonus.' },
    club: { title: 'Club Commission', txType: 'club', about: 'Your share of the Rank Club fund, paid by rank.' },
    royalty: { title: 'Royalty Commission', about: 'Royalty Commission has not started yet.' },
    dealer: { title: 'Dealer Commission', about: 'Dealer Commission has not started yet.' },
};

export default function CommissionPage() {
    const { type } = useParams<{ type: string }>();
    if (!Object.hasOwn(COMMISSIONS, type)) notFound();
    const c = COMMISSIONS[type];

    return (
        <div className="space-y-5">
            <Link href="/dashboard/user" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-800"><FiArrowLeft /> Dashboard</Link>
            {c.txType ? <Earnings key={type} title={c.title} about={c.about} txType={c.txType} /> : (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-10 text-center">
                    <FiClock size={36} className="mx-auto mb-3 text-amber-500" />
                    <h1 className="text-lg font-bold text-gray-800">{c.title}</h1>
                    <p className="text-sm font-bold text-amber-600 mt-1">Coming soon</p>
                    <p className="text-sm text-gray-500 mt-1">{c.about}</p>
                </div>
            )}
        </div>
    );
}

function Earnings({ title, about, txType }: { title: string; about: string; txType: string }) {
    const [page, setPage] = useState(1);
    const { data: sum } = useGetMySummaryQuery();
    const { data, isFetching, isError } = useGetMyTransactionsQuery({ page, type: txType });
    const rows: any[] = data?.data || [];
    const meta = data?.meta;
    const total = sum?.data?.earnedByType?.[txType];

    return (
        <>
            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#0b2a5b] to-[#16438c]">
                <h1 className="text-lg font-bold">{title}</h1>
                <p className="text-3xl font-extrabold mt-2">{total === undefined ? '—' : taka(total)}</p>
                <p className="text-xs text-blue-100 mt-1">Total earned · {meta?.total ?? 0} payments</p>
                <p className="text-sm text-blue-100 mt-3">{about}</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-3"><FiList className="text-[var(--color-primary)]" /> History</h2>
                {rows.length === 0 ? (
                    <p className="text-sm text-gray-400 py-4 text-center">{isFetching ? 'Loading…' : isError ? 'Could not load the history.' : 'No payments yet.'}</p>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {rows.map(t => (
                            <li key={t._id} className="py-3 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm text-gray-700 break-words">{t.note || title}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{new Date(t.createdAt).toLocaleString()}</p>
                                </div>
                                <p className="font-bold text-green-700 whitespace-nowrap">+{taka(t.amount)}</p>
                            </li>
                        ))}
                    </ul>
                )}
                {meta && meta.totalPages > 1 && (
                    <div className="flex justify-end gap-2 mt-3">
                        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 text-sm rounded border disabled:opacity-40">Prev</button>
                        <span className="text-sm text-gray-500 py-1">{page} / {meta.totalPages}</span>
                        <button disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 text-sm rounded border disabled:opacity-40">Next</button>
                    </div>
                )}
            </div>
        </>
    );
}
