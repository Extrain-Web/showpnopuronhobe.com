"use client";

import React from 'react';
import { useAppSelector } from '@/redux/hooks';
import Link from 'next/link';
import {
    FiPackage,
    FiShoppingBag,
    FiArrowRight,
    FiCheckCircle,
    FiDollarSign,
} from 'react-icons/fi';
import { useGetMyOrdersQuery } from '@/redux/api/orderApi';
import MembershipSummaryCard from '@/components/mlm/MembershipSummaryCard';
import MemberIconGrid from '@/components/user/MemberIconGrid';
import MemberBanners from '@/components/user/MemberBanners';
import RankProgress from '@/components/mlm/RankProgress';
import { useGetSiteContentQuery } from '@/redux/api/siteContentApi';
import BrandLogo from '@/components/shared/BrandLogo';
import { useTheme } from '@/components/shared/ThemeProvider';

// Brand accent — the storefront's orange. Used for buttons and icon tiles here.
const ORANGE = 'var(--filter-accent)';
const ORANGE_SOFT = '#FEF1E6';

const StatusBadge = ({ status }: { status: string }) => {
    const map: Record<string, { bg: string; color: string; label: string }> = {
        pending:    { bg: '#FFF8E7', color: '#B45309', label: 'Pending' },
        confirmed:  { bg: '#EFF6FF', color: '#1D4ED8', label: 'Confirmed' },
        processing: { bg: '#F5F3FF', color: '#7C3AED', label: 'Processing' },
        shipped:    { bg: '#EEF2FF', color: '#3730A3', label: 'Shipped' },
        delivered:  { bg: 'var(--color-primary-lightest)', color: '#065F46', label: 'Delivered' },
        cancelled:  { bg: '#FEF2F2', color: '#991B1B', label: 'Cancelled' },
    };
    const s = map[status] || map.pending;
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '4px',
            padding: '3px 10px', borderRadius: '20px',
            background: s.bg, color: s.color,
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.3px',
        }}>
            {s.label}
        </span>
    );
};

const UserDashboard = () => {
    const { user } = useAppSelector((state) => state.auth);
    const { data: ordersData, isLoading: ordersLoading } = useGetMyOrdersQuery({ limit: 5 });

    const orders = ordersData?.data || [];
    const totalOrders = ordersData?.meta?.total || orders.length || 0;
    const totalSpent = orders.reduce((sum: number, o: any) => sum + (o.total || 0), 0);
    const delivered = orders.filter((o: any) => o.status === 'delivered').length;

    const avatarUrl = (user as any)?.avatar as string | undefined;
    const { logoUrl } = useTheme();
    const { data: siteRes } = useGetSiteContentQuery(undefined);
    const companyName = siteRes?.data?.footer?.companyName || 'Swapno Puron Hobe';
    const initials = (user?.name || 'U').charAt(0).toUpperCase();

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

            <MemberBanners />

            {/* ── Name card ── */}
            <div className="relative overflow-hidden rounded-2xl border border-[#BAE6FD] p-5 sm:p-7 flex items-center gap-4 sm:gap-6"
                style={{ background: 'linear-gradient(120deg, #F0F9FF 0%, #BAE6FD 100%)' }}>
                <div className="w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0 rounded-full overflow-hidden bg-white flex items-center justify-center text-3xl font-extrabold"
                    style={{ border: '3px solid #0EA5E9', color: '#0284C7' }}>
                    {avatarUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                        : initials}
                </div>
                <div className="flex-1 min-w-0 pr-14 sm:pr-20">
                    <p className="text-base sm:text-xl font-extrabold text-[#0369A1] leading-tight mb-1.5">{companyName}</p>
                    <p className="text-xs font-semibold text-[#075985] mb-1">Welcome back</p>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#0C4A6E] leading-tight break-words">{user?.name || 'User'}</h1>
                </div>
                <BrandLogo src={logoUrl} className="absolute top-3 right-3 h-12 sm:h-16 w-auto max-w-[96px] object-contain rounded-lg" />
            </div>

            <RankProgress title="My Target" barColor="#0EA5E9" />

            <MembershipSummaryCard />

            <MemberIconGrid />

            {/* ── Stats Row ── */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                {[
                    { icon: FiShoppingBag, label: 'Total Orders', value: totalOrders, color: ORANGE, bg: ORANGE_SOFT },
                    { icon: FiCheckCircle, label: 'Delivered', value: delivered, color: ORANGE, bg: ORANGE_SOFT },
                    { icon: FiDollarSign, label: 'Total Spent', value: `৳${totalSpent.toLocaleString()}`, color: ORANGE, bg: ORANGE_SOFT },
                ].map((s, i) => (
                    <div key={i} className="min-w-0 bg-white rounded-2xl border border-gray-100 p-3 sm:px-6 sm:py-5 flex flex-col sm:flex-row items-center gap-2.5 sm:gap-4 text-center sm:text-left">
                        <div style={{
                            width: '46px', height: '46px', borderRadius: '12px',
                            background: s.bg, color: s.color,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                        }}>
                            <s.icon size={20} />
                        </div>
                        <div>
                            <p className="text-lg sm:text-[22px] font-extrabold text-[#111] leading-none">
                                {ordersLoading ? '—' : s.value}
                            </p>
                            <p className="mt-1.5 text-[10px] sm:text-[11px] font-semibold text-gray-500 uppercase">
                                {s.label}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Recent Orders ── */}
            <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <h2 style={{ fontSize: '15px', fontWeight: 800, color: '#111', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Recent Orders
                    </h2>
                    <Link href="/dashboard/user/orders" style={{ fontSize: '12px', color: ORANGE, fontWeight: 700, textDecoration: 'none' }}>
                        View All →
                    </Link>
                </div>

                <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid #f0f0f0', overflow: 'hidden' }}>
                    {ordersLoading ? (
                        <div style={{ padding: '48px', textAlign: 'center' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '3px solid #f0f0f0', borderTopColor: ORANGE, animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
                            <p style={{ color: '#bbb', fontSize: '13px', marginTop: '12px' }}>Loading orders...</p>
                        </div>
                    ) : orders.length === 0 ? (
                        <div style={{ padding: '60px', textAlign: 'center' }}>
                            <FiPackage size={42} color="#e0e0e0" style={{ display: 'block', margin: '0 auto 16px' }} />
                            <p style={{ fontWeight: 700, color: '#555', fontSize: '15px', margin: '0 0 6px' }}>No orders yet</p>
                            <p style={{ color: '#aaa', fontSize: '13px', margin: '0 0 20px' }}>Start shopping to see your orders here</p>
                            <Link href="/" style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px',
                                padding: '12px 28px', background: ORANGE, color: '#fff',
                                borderRadius: '10px', fontWeight: 700, fontSize: '13px',
                                textDecoration: 'none', letterSpacing: '0.5px',
                                boxShadow: '0 6px 16px rgba(244,135,33,0.28)',
                            }}>
                                Start Shopping <FiArrowRight size={14} />
                            </Link>
                        </div>
                    ) : (
                        <div>
                            {orders.slice(0, 5).map((order: any, i: number) => (
                                <Link key={order._id} href={`/dashboard/user/orders/${order._id}`}
                                    className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6"
                                    style={{
                                        borderTop: i > 0 ? '1px solid #f8f8f8' : 'none',
                                    }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#fafafa'}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                        <div style={{
                                            width: '40px', height: '40px', borderRadius: '10px',
                                            background: ORANGE_SOFT, display: 'flex',
                                            alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <FiPackage size={17} color={ORANGE} />
                                        </div>
                                        <div>
                                            <p style={{ fontSize: '13px', fontWeight: 700, color: '#111', margin: '0 0 2px' }}>
                                                #{order.orderId || order._id?.slice(-8).toUpperCase()}
                                            </p>
                                            <p style={{ fontSize: '11px', color: '#bbb', margin: 0 }}>
                                                {order.items?.length || 0} item{order.items?.length !== 1 ? 's' : ''} · {new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                                        <p style={{ fontSize: '14px', fontWeight: 800, color: '#111', margin: 0 }}>
                                            ৳{order.total?.toLocaleString()}
                                        </p>
                                        <StatusBadge status={order.status} />
                                        <FiArrowRight size={14} color="#ccc" className="hidden sm:block" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default UserDashboard;
