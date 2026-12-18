"use client";

import React from 'react';
import { useGetSiteContentQuery } from '@/redux/api/siteContentApi';

/**
 * One line of scrolling text at the very top of the member area. The text comes from
 * Admin → Site Content → Member Dashboard; until that is filled in, the
 * site's active announcement is used, then a plain welcome line.
 */
export default function MemberTicker() {
    const { data: res, isLoading } = useGetSiteContentQuery(undefined);
    const site = res?.data;
    const company = site?.footer?.companyName || 'Swapno Puron Hobe';
    const text: string = site?.memberDashboard?.scrollText?.trim()
        || (site?.announcement?.active && site.announcement.message?.trim())
        || `Welcome to ${company}`;

    // Enough copies that one half is always wider than the screen, so the loop has no gap.
    const copies = Math.max(2, Math.ceil(320 / Math.max(text.length, 1)));
    const seconds = Math.max(25, Math.round((copies * (text.length + 8)) / 8));

    return (
        <div className="h-8 overflow-hidden bg-[#0284C7] text-white text-[13px] font-semibold flex items-center">
            {!isLoading && (
                <>
                    <p className="sr-only">{text}</p>
                    <div className="animate-marquee whitespace-nowrap" style={{ animationDuration: `${seconds}s` }} aria-hidden>
                        {Array.from({ length: copies * 2 }, (_, i) => (
                            <span key={i} className="inline-block pr-16">{text}</span>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
