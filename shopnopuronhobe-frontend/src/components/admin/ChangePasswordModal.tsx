"use client";

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiCopy, FiKey, FiRefreshCw } from 'react-icons/fi';
import { useSetUserPasswordMutation } from '@/redux/api/userApi';
import { Btn, Field, Modal, inputStyle, T } from './ui';

// No 0/O, 1/l/I: the admin often reads this out over the phone.
const CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
const generate = () => Array.from(crypto.getRandomValues(new Uint32Array(10)), n => CHARS[n % CHARS.length]).join('');

/**
 * Admin sets a new password for a user. Old passwords are stored only as a hash
 * and cannot be shown; the new one is visible here until the window is closed.
 * Render it only while a user is selected, so every opening starts clean.
 */
export default function ChangePasswordModal({ user, onClose }: { user: any; onClose: () => void }) {
    const [password, setPassword] = useState('');
    const [saved, setSaved] = useState(false);
    const [setUserPassword, { isLoading }] = useSetUserPasswordMutation();
    const name = [user.firstName, user.lastName].filter((p: string) => p && p !== '.').join(' ') || user.email;

    const save = async () => {
        if (password.length < 6) return toast.error('Password must be at least 6 characters');
        try {
            await setUserPassword({ id: user._id, password }).unwrap();
            setSaved(true);
            toast.success('Password changed');
        } catch (err: any) {
            toast.error(err?.data?.message || 'Could not change the password');
        }
    };
    const copy = async () => {
        try { await navigator.clipboard.writeText(password); toast.success('Password copied'); }
        catch { toast.error('Could not copy. Select the password and copy it.'); }
    };

    return (
        <Modal
            open
            onClose={onClose}
            title={`Change password: ${name}`}
            footer={saved ? <Btn variant="primary" onClick={onClose}>Done</Btn> : (
                <>
                    <Btn onClick={onClose}>Cancel</Btn>
                    <Btn variant="primary" icon={<FiKey size={14} />} onClick={save} disabled={isLoading || password.length < 6}>
                        {isLoading ? 'Saving…' : 'Change password'}
                    </Btn>
                </>
            )}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: T.body }}>
                    {[user.memberId && `#${user.memberId}`, user.phone, user.email].filter(Boolean).join(' · ')}
                </p>
                <Field label="New password" hint="min 6 characters">
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <input aria-label="New password" style={{ ...inputStyle, flex: 1, minWidth: 0, fontFamily: 'monospace' }} value={password} readOnly={saved}
                            maxLength={72} autoComplete="off" spellCheck={false} onChange={e => setPassword(e.target.value)} placeholder="Type or generate" />
                        {saved
                            ? <Btn icon={<FiCopy size={14} />} onClick={copy}>Copy</Btn>
                            : <Btn icon={<FiRefreshCw size={14} />} onClick={() => setPassword(generate())}>Generate</Btn>}
                    </div>
                </Field>
                <p style={{ margin: 0, fontSize: '12.5px', color: saved ? '#B45309' : T.faint }}>
                    {saved
                        ? 'Give this password to the user now. It cannot be seen again after you close this window.'
                        : 'The old password stops working and the user is logged out everywhere. Saved passwords cannot be viewed, only replaced.'}
                </p>
            </div>
        </Modal>
    );
}
