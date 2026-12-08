"use client";

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiCopy, FiEye, FiEyeOff } from 'react-icons/fi';
import { useViewUserPasswordMutation } from '@/redux/api/userApi';
import { Btn, T } from './ui';

/** A member's current password, hidden until the admin asks for it. */
export default function PasswordReveal({ userId }: { userId: string }) {
    // undefined: hidden, null: no copy saved yet
    const [password, setPassword] = useState<string | null | undefined>();
    const [view, { isLoading, reset }] = useViewUserPasswordMutation();

    const show = async () => {
        try { setPassword((await view(userId).unwrap()).data.password); }
        catch (err: any) { toast.error(err?.data?.message || 'Could not show the password'); }
        finally { reset(); } // do not keep it in the store
    };
    const copy = async () => {
        try { await navigator.clipboard.writeText(password || ''); toast.success('Password copied'); }
        catch { toast.error('Could not copy. Select the password and copy it.'); }
    };

    if (password === null) {
        return <span style={{ fontSize: '12.5px', fontWeight: 400, color: T.body }}>Not saved yet. It will show after the user logs in once, or set a new one.</span>;
    }
    return (
        <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '14px', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{password ?? '••••••••'}</span>
            {password === undefined
                ? <Btn size="sm" icon={<FiEye size={13} />} onClick={show} disabled={isLoading}>{isLoading ? 'Loading…' : 'Show'}</Btn>
                : <>
                    <Btn size="sm" icon={<FiCopy size={13} />} onClick={copy}>Copy</Btn>
                    <Btn size="sm" icon={<FiEyeOff size={13} />} onClick={() => setPassword(undefined)}>Hide</Btn>
                </>}
        </span>
    );
}
