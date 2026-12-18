"use client";

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGetSiteContentQuery } from '@/redux/api/siteContentApi';

interface Banner { imageUrl?: string; link?: string; active?: boolean; mediaType?: string }

const MAX = 3;
const AUTOPLAY_MS = 4000;
const SWIPE_PX = 40;

const usable = (list?: Banner[]) =>
    (list || []).filter((b) => b.active !== false && b.imageUrl && b.mediaType !== 'video');

/**
 * Up to three banners that slide by themselves on the account home. They come from
 * Admin → Site Content → Member Dashboard; with none uploaded there, the
 * storefront's own hero banners are shown instead.
 */
export default function MemberBanners() {
    const { data: res, isLoading } = useGetSiteContentQuery(undefined);
    const site = res?.data;
    const own = usable(site?.memberDashboard?.banners);
    const banners = (own.length ? own : [...usable(site?.heroSlides), ...usable(site?.heroSideBanners)]).slice(0, MAX);
    const count = banners.length;

    const [index, setIndex] = useState(0);
    const touchX = useRef<number | null>(null);
    const current = count ? index % count : 0;

    // Restarts after every change, so a manual swipe gets its full time on screen.
    useEffect(() => {
        if (count < 2) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        const t = setTimeout(() => setIndex((current + 1) % count), AUTOPLAY_MS);
        return () => clearTimeout(t);
    }, [count, current]);

    const size = 'h-[160px] sm:h-[220px] lg:h-[280px] rounded-2xl';
    if (isLoading) return <div className={`${size} bg-gray-100 animate-pulse`} />;
    if (!count) return null;

    const onTouchEnd = (e: React.TouchEvent) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (count > 1 && Math.abs(dx) > SWIPE_PX) setIndex((current + (dx < 0 ? 1 : -1) + count) % count);
    };

    return (
        <div
            className={`relative overflow-hidden ${size}`}
            style={{ touchAction: 'pan-y' }}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={onTouchEnd}
        >
            <div className="flex h-full transition-transform duration-700 ease-out" style={{ transform: `translateX(-${current * 100}%)` }}>
                {banners.map((b, i) => {
                    // eslint-disable-next-line @next/next/no-img-element
                    const img = <img src={b.imageUrl} alt={`Banner ${i + 1}`} draggable={false} className="w-full h-full object-cover" />;
                    return (
                        <div key={i} className="w-full h-full shrink-0" aria-hidden={i !== current}>
                            {b.link ? <Link href={b.link} tabIndex={i === current ? 0 : -1} className="block w-full h-full">{img}</Link> : img}
                        </div>
                    );
                })}
            </div>

            {count > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/35 px-2 py-1.5">
                    {banners.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setIndex(i)}
                            aria-label={`Go to banner ${i + 1}`}
                            className={`h-2 rounded-full transition-all ${i === current ? 'w-5 bg-white' : 'w-2 bg-white/60'}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
