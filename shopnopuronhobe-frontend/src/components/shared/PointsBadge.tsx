import React from 'react';
import { FaStar } from 'react-icons/fa';

/**
 * Membership points a product earns per unit, as set by the admin on the product.
 * Renders nothing for products without points, so it is safe to drop on any card.
 *
 * `overlay` sits on the bottom-left of the product picture (the card's media box
 * must be `relative`), so cards with and without points keep the same height.
 */
export default function PointsBadge({ points, overlay = false, className = '' }: {
    points?: number | null;
    overlay?: boolean;
    className?: string;
}) {
    const value = Number(points) || 0;
    if (value <= 0) return null;

    return (
        <span
            title={`You earn ${value} membership point${value === 1 ? '' : 's'} per item`}
            className={`inline-flex items-center gap-1 rounded-full bg-[#FFC933] text-[#4A2C00] font-bold leading-none whitespace-nowrap
                text-[11px] px-2 py-[5px] ${overlay ? 'absolute bottom-1.5 left-1.5 z-10 shadow-[0_1px_4px_rgba(0,0,0,0.22)]' : ''} ${className}`}
        >
            <FaStar size={10} aria-hidden />
            {value.toLocaleString('en-US')} {value === 1 ? 'Point' : 'Points'}
        </span>
    );
}

/** Points a whole cart earns. Lines added before points existed count as 0. */
export const cartPoints = (items: { points?: number; quantity: number }[]) =>
    items.reduce((sum, i) => sum + (Number(i.points) || 0) * i.quantity, 0);
