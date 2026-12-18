"use client";

import React from 'react';
import Link from 'next/link';
import { FiAward } from 'react-icons/fi';
import { useGetMySummaryQuery } from '@/redux/api/mlmApi';
import { LINK_COLORS } from '@/components/mlm/GTree';

const Bar = ({ value, max, color }: { value: number; max: number; color: string }) => {
    const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
    return (
        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
        </div>
    );
};

/** Target bar: how far the member is from the next rank. Shown on the account home and the Membership page. */
export default function RankProgress({ title = 'Rank Progress', barColor = 'var(--color-primary)' }: { title?: string; barColor?: string }) {
    const { data } = useGetMySummaryQuery();
    const s = data?.data;
    if (!s) return null;

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2"><FiAward className="text-blue-600" />{title}</h3>
                <Link href="/dashboard/user/leaderboard" className="text-xs font-bold text-[var(--color-primary)]">Leaderboard →</Link>
            </div>
            {!s.nextRank ? (
                <p className="text-green-700 font-semibold">🏆 You reached the highest rank — {s.rankName}!</p>
            ) : (
                <>
                    <p className="text-sm text-gray-600 mb-3">Next: <b>Rank {s.nextRank.level} · {s.nextRank.name}</b>{s.nextRank.reward ? <> — reward: <b className="text-amber-600">{s.nextRank.reward}</b></> : null}</p>
                    {s.nextRank.target?.direct !== undefined ? (
                        <>
                            <div className="flex justify-between text-xs text-gray-500 mb-1"><span>Direct active referrals</span><span>{s.directActiveCount} / {s.nextRank.target.direct}</span></div>
                            <Bar value={s.directActiveCount} max={s.nextRank.target.direct} color={barColor} />
                            {s.memberStatus !== 'active' && <p className="text-xs text-gray-500 mt-2">Become an Active member first.</p>}
                        </>
                    ) : (
                        <div className="space-y-3">
                            {s.nextRank.target.links.map((need: number, i: number) => (
                                <div key={i}>
                                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                                        <span className="font-semibold" style={{ color: LINK_COLORS[i] }}>Link {i + 1}{i === 3 ? ' (other legs)' : ''}</span>
                                        <span>{s.legs[i]} / {need}</span>
                                    </div>
                                    <Bar value={s.legs[i]} max={need} color={LINK_COLORS[i]} />
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
