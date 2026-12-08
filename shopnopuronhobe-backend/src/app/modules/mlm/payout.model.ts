import { Schema, model } from 'mongoose';

/* Commissions the admin decides and pays month by month: royalty and dealerships. */

// ── Royalty: one payout per calendar month ────────────────────────
const royaltySchema = new Schema({
    month: { type: String, required: true, unique: true },   // YYYY-MM — blocks paying a month twice
    amount: { type: Number, default: 0 },                    // really paid to wallets
    breakdown: [{
        rank: Number,
        name: String,
        pool: Number,
        members: Number,
        perMember: Number,
        _id: false,
    }],
    note: { type: String, default: '' },
}, { timestamps: true });

export const RoyaltyDistribution = model('RoyaltyDistribution', royaltySchema);

// ── Dealerships: one dealer per place, at any level ───────────────
export const DEALER_LEVELS = ['division', 'district', 'thana', 'union'] as const;

const dealershipSchema = new Schema({
    level: { type: String, enum: DEALER_LEVELS, required: true },
    division: { type: String, required: true },
    district: { type: String, default: '' },
    thana: { type: String, default: '' },
    union: { type: String, default: '' },
    areaKey: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, default: 0 },                    // monthly commission, set by the admin per place
    active: { type: Boolean, default: true },
}, { timestamps: true });
dealershipSchema.index({ division: 1, district: 1 });

export const Dealership = model('Dealership', dealershipSchema);

const dealerPaymentSchema = new Schema({
    areaKey: { type: String, required: true },
    area: { type: String, required: true },
    month: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
}, { timestamps: true });
dealerPaymentSchema.index({ areaKey: 1, month: 1 }, { unique: true }); // a place is paid once a month

export const DealerPayment = model('DealerPayment', dealerPaymentSchema);
