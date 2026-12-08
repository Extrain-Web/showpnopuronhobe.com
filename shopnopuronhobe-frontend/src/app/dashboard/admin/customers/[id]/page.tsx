"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiEdit3, FiKey, FiUserX } from 'react-icons/fi';
import { useGetAdminUserByIdQuery, useUpdateUserMutation } from '@/redux/api/userApi';
import { BD_DIVISIONS, BD_LOCATIONS } from '@/data/bdLocations';
import ChangePasswordModal from '@/components/admin/ChangePasswordModal';
import PasswordReveal from '@/components/admin/PasswordReveal';
import { Btn, Card, CardHeader, EmptyState, Field, Modal, PageHeader, PageShell, Spinner, inputStyle, T } from '@/components/admin/ui';

// Accounts registered with only a phone number get a made-up address on this domain.
const realEmail = (email?: string) => (email && !email.endsWith('@guest.shopnopuronhobe.com') ? email : '');
const realLast = (last?: string) => (last && last !== '.' ? last : '');
const fullName = (u: any) => [u?.firstName, realLast(u?.lastName)].filter(Boolean).join(' ');
const dateTime = (d?: string) => (d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const taka = (n?: number) => `৳${Number(n || 0).toLocaleString('en-IN')}`;

const MEMBER_LABEL: Record<string, string> = { none: 'Not a member', pending: 'Request pending', active: 'Active member', rejected: 'Request rejected' };

function Row({ label, children }: { label: string; children?: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', padding: '12px 20px', borderTop: `1px solid ${T.divider}`, fontSize: '13px' }}>
            <span style={{ width: '140px', flexShrink: 0, color: T.muted }}>{label}</span>
            <span style={{ flex: '1 1 180px', minWidth: 0, color: T.heading, fontWeight: 600, overflowWrap: 'anywhere' }}>
                {children || <span style={{ color: T.faint, fontWeight: 400 }}>Not given</span>}
            </span>
        </div>
    );
}

function EditModal({ user, onClose }: { user: any; onClose: () => void }) {
    const [form, setForm] = useState({
        firstName: user.firstName || '', lastName: realLast(user.lastName), username: user.username || '',
        phone: user.phone || '', email: realEmail(user.email),
        division: user.division || '', district: user.district || '', village: user.village || '',
    });
    const [updateUser, { isLoading }] = useUpdateUserMutation();
    const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setForm(f => ({ ...f, [k]: e.target.value, ...(k === 'division' ? { district: '' } : {}) }));

    const save = async () => {
        if (!form.firstName.trim()) return toast.error('First name is required');
        try {
            await updateUser({ id: user._id, ...form }).unwrap();
            toast.success('Details updated');
            onClose();
        } catch (err: any) {
            toast.error(err?.data?.message || 'Could not update the details');
        }
    };
    const input = (k: keyof typeof form, label: string, hint?: string) => (
        <Field label={label} hint={hint}>
            <input aria-label={label} style={inputStyle} value={form[k]} onChange={set(k)} autoComplete="off" />
        </Field>
    );
    // A saved place that is not in the list must stay selectable.
    const options = (list: string[], current: string) => (current && !list.includes(current) ? [current, ...list] : list);

    return (
        <Modal open onClose={onClose} title="Edit details" footer={
            <>
                <Btn onClick={onClose}>Cancel</Btn>
                <Btn variant="primary" onClick={save} disabled={isLoading}>{isLoading ? 'Saving…' : 'Save'}</Btn>
            </>
        }>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
                {input('firstName', 'First name')}
                {input('lastName', 'Last name')}
                {input('username', 'Username', 'used to log in')}
                {input('phone', 'Phone')}
                {input('email', 'Email')}
                <Field label="Division">
                    <select aria-label="Division" style={inputStyle} value={form.division} onChange={set('division')}>
                        <option value="">Select</option>
                        {options(BD_DIVISIONS, form.division).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </Field>
                <Field label="District">
                    <select aria-label="District" style={inputStyle} value={form.district} onChange={set('district')} disabled={!form.division}>
                        <option value="">Select</option>
                        {options(BD_LOCATIONS[form.division] || [], form.district).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </Field>
                {input('village', 'Village / Area')}
            </div>
        </Modal>
    );
}

export default function UserDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const { data, isLoading } = useGetAdminUserByIdQuery(id);
    const [editing, setEditing] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const user = data?.data;

    const back = <Link href="/dashboard/admin/customers"><Btn icon={<FiArrowLeft size={14} />}>All users</Btn></Link>;

    if (isLoading) return <Spinner />;
    if (!user) return <EmptyState icon={<FiUserX size={34} color="#d0d5dd" />} title="User not found" action={back} height={320} />;

    const sponsor = user.referredBy;
    const addresses: any[] = user.shippingAddresses || [];

    return (
        <PageShell>
            <PageHeader title={fullName(user) || 'User'} subtitle={`Member ID: ${user.memberId || '—'}`} actions={
                <>
                    {back}
                    <Btn icon={<FiEdit3 size={14} />} onClick={() => setEditing(true)}>Edit details</Btn>
                    {user.role !== 'admin' && <Btn variant="primary" icon={<FiKey size={14} />} onClick={() => setChangingPassword(true)}>Change password</Btn>}
                </>
            } />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '18px', alignItems: 'start' }}>
                <Card padded={false}>
                    <CardHeader title="Registration details" />
                    <Row label="Full name">{fullName(user)}</Row>
                    <Row label="Username">{user.username}</Row>
                    <Row label="Phone">{user.phone}</Row>
                    <Row label="Email">{realEmail(user.email)}</Row>
                    <Row label="Division">{user.division}</Row>
                    <Row label="District">{user.district}</Row>
                    <Row label="Village / Area">{user.village}</Row>
                    <Row label="Referred by">
                        {sponsor && <Link href={`/dashboard/admin/customers/${sponsor._id}`} style={{ color: '#2563EB' }}>{fullName(sponsor)} (#{sponsor.memberId})</Link>}
                    </Row>
                    <Row label="Password">
                        {user.role === 'admin'
                            ? <span style={{ fontWeight: 400, color: T.body }}>Admin passwords cannot be viewed.</span>
                            : <PasswordReveal key={`${user._id}-${changingPassword}`} userId={user._id} />}
                    </Row>
                    <Row label="Registered">{dateTime(user.createdAt)}</Row>
                </Card>

                <Card padded={false}>
                    <CardHeader title="Account and membership" />
                    <Row label="Role"><span style={{ textTransform: 'capitalize' }}>{user.role}</span></Row>
                    <Row label="Account status"><span style={{ textTransform: 'capitalize' }}>{user.status}</span></Row>
                    <Row label="Membership">{MEMBER_LABEL[user.memberStatus] || MEMBER_LABEL.none}</Row>
                    <Row label="Referral code">{user.referralCode}</Row>
                    <Row label="Rank">{user.rank ? `Rank ${user.rank}` : 'No rank'}</Row>
                    <Row label="Points">{String(user.points || 0)}</Row>
                    <Row label="Direct / Team">{`${user.directActiveCount || 0} / ${user.teamActiveCount || 0}`}</Row>
                    <Row label="Wallet balance">{taka(user.walletBalance)}</Row>
                    <Row label="Total earned">{taka(user.totalEarned)}</Row>
                </Card>

                {addresses.length > 0 && (
                    <Card padded={false}>
                        <CardHeader title="Delivery addresses" />
                        {addresses.map((a, i) => (
                            <Row key={a._id || i} label={a.label || `Address ${i + 1}`}>
                                {[a.fullName, a.phone, a.address, a.area, a.city, a.postalCode].filter(Boolean).join(', ')}
                            </Row>
                        ))}
                    </Card>
                )}
            </div>

            {editing && <EditModal user={user} onClose={() => setEditing(false)} />}
            {changingPassword && <ChangePasswordModal user={user} onClose={() => setChangingPassword(false)} />}
        </PageShell>
    );
}
