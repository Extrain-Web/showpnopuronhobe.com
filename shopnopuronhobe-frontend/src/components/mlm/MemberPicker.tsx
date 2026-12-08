"use client";

import React, { useEffect, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { useGetMlmMembersQuery } from '@/redux/api/mlmApi';
import { inputCls, memberName, MEMBER_STATUS } from './AdminUi';

/** Admin: find a registered member by name, phone or Member ID. */
export default function MemberPicker({ value, onChange }: { value: any | null; onChange: (u: any | null) => void }) {
    const [text, setText] = useState('');
    const [term, setTerm] = useState('');
    useEffect(() => {
        const t = setTimeout(() => setTerm(text.trim()), 300);
        return () => clearTimeout(t);
    }, [text]);
    const { data, isFetching } = useGetMlmMembersQuery({ search: term, limit: 8 }, { skip: term.length < 2 });
    const rows: any[] = data?.data || [];

    if (value) {
        return (
            <div className={`${inputCls} flex items-center justify-between gap-2 bg-gray-50`}>
                <span className="truncate"><b>{memberName(value)}</b> #{value.memberId}{value.phone ? ` · ${value.phone}` : ''}</span>
                <button type="button" onClick={() => { onChange(null); setText(''); setTerm(''); }} title="Choose someone else" className="text-gray-500"><FiX /></button>
            </div>
        );
    }
    return (
        <div>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Dealer: name, phone or Member ID" aria-label="Find member" className={inputCls} />
            {term.length >= 2 && (
                <div className="mt-1 bg-white border border-gray-200 rounded-md shadow-sm max-h-64 overflow-y-auto">
                    {isFetching ? <p className="p-3 text-sm text-gray-400">Searching…</p>
                        : rows.length === 0 ? <p className="p-3 text-sm text-gray-400">No member found.</p>
                            : rows.map(u => (
                                <button type="button" key={u._id} onClick={() => onChange(u)} className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-50">
                                    <b>{memberName(u)}</b> #{u.memberId}
                                    <span className="block text-xs text-gray-500">{u.phone || u.email} · {(MEMBER_STATUS[u.memberStatus] || MEMBER_STATUS.none).label}</span>
                                </button>
                            ))}
                </div>
            )}
        </div>
    );
}
