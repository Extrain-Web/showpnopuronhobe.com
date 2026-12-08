"use client";

import React from 'react';
import Link from 'next/link';
import {
    FiStar, FiShare2, FiCreditCard, FiAward, FiShoppingBag, FiHeart, FiUser,
    FiUserPlus, FiUsers, FiTrendingUp, FiMapPin, FiGitBranch,
} from 'react-icons/fi';
import { useAppSelector } from '@/redux/hooks';

const ITEMS: { label: string; href: string; icon: React.ElementType; from: string; to: string }[] = [
    { label: 'Refer', href: '/dashboard/user/commission/refer', icon: FiUserPlus, from: '#f43f5e', to: '#fb923c' },
    { label: 'Generation', href: '/dashboard/user/commission/generation', icon: FiGitBranch, from: '#0ea5e9', to: '#22d3ee' },
    { label: 'Club', href: '/dashboard/user/commission/club', icon: FiUsers, from: '#6366f1', to: '#a855f7' },
    { label: 'Royalty', href: '/dashboard/user/commission/royalty', icon: FiTrendingUp, from: '#d97706', to: '#fbbf24' },
    { label: 'Dealership', href: '/dashboard/user/commission/dealer', icon: FiMapPin, from: '#0f766e', to: '#34d399' },
    { label: 'Wallet', href: '/dashboard/user/wallet', icon: FiCreditCard, from: '#16a34a', to: '#4ade80' },
    { label: 'Membership', href: '/dashboard/user/membership', icon: FiStar, from: '#1d4ed8', to: '#60a5fa' },
    { label: 'G-Tree', href: '/dashboard/user/g-tree', icon: FiShare2, from: '#0891b2', to: '#2dd4bf' },
    { label: 'Leaders', href: '/dashboard/user/leaderboard', icon: FiAward, from: '#ea580c', to: '#facc15' },
    { label: 'My Orders', href: '/dashboard/user/orders', icon: FiShoppingBag, from: '#7c3aed', to: '#c084fc' },
    { label: 'Wishlist', href: '/dashboard/user/wishlist', icon: FiHeart, from: '#db2777', to: '#f472b6' },
    { label: 'Profile', href: '/dashboard/user/profile', icon: FiUser, from: '#475569', to: '#94a3b8' },
];

/** App-style launcher: every member page, one tap away. */
export default function MemberIconGrid() {
    const wishlistCount = useAppSelector((state: any) => state.wishlist.totalItems);

    return (
        <nav aria-label="Member menu" className="grid grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-4">
            {ITEMS.map(({ label, href, icon: Icon, from, to }) => (
                <Link key={href} href={href}
                    className="relative min-w-0 flex flex-col items-center gap-2 py-3 sm:py-4 rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md active:scale-95 transition">
                    <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white"
                        style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
                        <Icon size={24} />
                    </span>
                    <span className="w-full text-center text-[11px] tracking-tight sm:tracking-normal sm:text-sm font-medium text-gray-700 truncate">{label}</span>
                    {label === 'Wishlist' && wishlistCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{wishlistCount}</span>
                    )}
                </Link>
            ))}
        </nav>
    );
}
