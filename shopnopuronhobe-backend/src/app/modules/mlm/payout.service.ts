import { isValidObjectId } from 'mongoose';
import AppError from '../../utils/AppError';
import { User } from '../user/user.model';
import { MlmService } from './mlm.service';
import { RoyaltyDistribution, Dealership, DealerPayment, DEALER_LEVELS } from './payout.model';

const floor2 = (n: number) => Math.floor(Math.round(n * 1e6) / 1e4) / 100;
const clean = (v: any) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isDuplicate = (e: any) => e?.code === 11000;
const MEMBER_FIELDS = 'firstName lastName memberId phone memberStatus';

/** The current month in Bangladesh (UTC+6), as YYYY-MM. */
const currentMonth = () => new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 7);

const checkMonth = (v: any) => {
    const month = String(v || '');
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new AppError(400, 'Choose a month');
    if (month > currentMonth()) throw new AppError(400, 'You cannot pay for a month that has not started');
    return month;
};

const checkAmount = (v: any) => {
    const n = Number(v ?? 0);
    if (!Number.isFinite(n) || n < 0) throw new AppError(400, 'Amount must be a number of 0 or more');
    return floor2(n);
};

const placeOf = (d: any) => [d.union, d.thana, d.district, d.division].filter(Boolean).join(', ');

/** Keeps only the parts the level needs, and requires each of them. */
const checkArea = (p: any) => {
    const depth = DEALER_LEVELS.indexOf(p.level);
    if (depth < 0) throw new AppError(400, 'Choose division, district, thana or union');
    const area: any = { level: p.level, division: '', district: '', thana: '', union: '' };
    DEALER_LEVELS.slice(0, depth + 1).forEach((l) => {
        area[l] = clean(p[l]);
        if (!area[l]) throw new AppError(400, `Choose a ${l}`);
    });
    area.areaKey = DEALER_LEVELS.map((l) => area[l].toLowerCase()).join('|');
    return area;
};

const PayoutService = {
    /* ── Royalty ─────────────────────────────────────────────── */
    async adminGetRoyalty() {
        const [s, counts, history]: any[] = await Promise.all([
            MlmService.getSettings(),
            User.aggregate([{ $match: { memberStatus: 'active', rank: { $gte: 1 } } }, { $group: { _id: '$rank', n: { $sum: 1 } } }]),
            RoyaltyDistribution.find().sort({ month: -1 }).limit(60),
        ]);
        return {
            currentMonth: currentMonth(),
            ranks: s.ranks.map((r: any) => ({
                rank: r.level, name: r.name, percent: r.sharePercent,
                members: counts.find((c: any) => c._id === r.level)?.n || 0,
            })),
            history,
        };
    },

    /** The admin gives an amount per rank; members of the same rank split it equally. */
    async distributeRoyalty(payload: any) {
        const month = checkMonth(payload?.month);
        const s: any = await MlmService.getSettings();
        const given: any[] = Array.isArray(payload?.amounts) ? payload.amounts : [];

        const plan: any[] = [];
        for (const r of s.ranks) {
            const pool = checkAmount(given.find((a) => Number(a?.rank) === r.level)?.amount);
            if (!pool) continue;
            const members: any[] = await User.find({ memberStatus: 'active', rank: r.level }).select('_id');
            plan.push({ rank: r.level, name: r.name, pool, ids: members.map((m) => m._id), perMember: members.length ? floor2(pool / members.length) : 0 });
        }
        if (!plan.some((p) => p.perMember > 0)) throw new AppError(400, 'Nothing to pay: enter an amount for a rank that has members');

        // Creating the row claims the month, so a double click cannot pay twice.
        let dist: any;
        try {
            dist = await RoyaltyDistribution.create({ month, note: String(payload?.note || '').trim().slice(0, 200) });
        } catch (e) {
            if (isDuplicate(e)) throw new AppError(409, `Royalty for ${month} was already paid`);
            throw e;
        }

        let total = 0;
        const breakdown: any[] = [];
        for (const p of plan) {
            let paid = 0;
            for (let i = 0; p.perMember > 0 && i < p.ids.length; i += 50) {
                const results = await Promise.allSettled(p.ids.slice(i, i + 50).map(async (id: any) => {
                    const tx = await MlmService.credit(id, p.perMember, 'royalty', `Royalty ${month} (${p.name})`, null, String(dist._id));
                    if (!tx) throw new Error('Member not found');
                }));
                results.forEach((r, k) => {
                    if (r.status === 'fulfilled') paid += 1;
                    else console.error(`Royalty ${month} failed for`, String(p.ids[i + k]), r.reason?.message);
                });
                await Promise.allSettled(p.ids.slice(i, i + 50).filter((_: any, k: number) => results[k].status === 'fulfilled').map((id: any) =>
                    MlmService.notify(id, 'royalty', `৳${p.perMember} royalty commission`, `Your ${p.name} royalty for ${month} is in your wallet.`, '/dashboard/user/commission/royalty')));
            }
            total += paid * p.perMember;
            breakdown.push({ rank: p.rank, name: p.name, pool: p.pool, members: paid, perMember: p.perMember });
        }
        dist.set({ amount: floor2(total), breakdown });
        await dist.save();
        return dist;
    },

    /* ── Dealerships (admin) ─────────────────────────────────── */
    async adminListDealers(query: any) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = 20;
        const month = checkMonth(query.month || currentMonth());
        const filter: any = {};
        if (query.level) filter.level = String(query.level);
        if (query.division) filter.division = String(query.division);
        if (query.district) filter.district = String(query.district);
        const search = clean(query.search);
        if (search) {
            const re = new RegExp(escapeRe(search), 'i');
            const or: any[] = [{ firstName: re }, { lastName: re }, { phone: re }];
            const id = Number(search.replace('#', ''));
            if (Number.isInteger(id)) or.push({ memberId: id });
            const users = await User.find({ $or: or }).select('_id').limit(500);
            filter.$or = [{ user: { $in: users.map((u) => u._id) } }, { thana: re }, { union: re }, { district: re }];
        }

        const [rows, total, payments, payable]: any[] = await Promise.all([
            Dealership.find(filter).sort({ division: 1, district: 1, thana: 1, union: 1 }).skip((page - 1) * limit).limit(limit).populate('user', MEMBER_FIELDS).lean(),
            Dealership.countDocuments(filter),
            DealerPayment.find({ month }).lean(),
            Dealership.find({ active: true, amount: { $gt: 0 } }).select('areaKey amount').lean(),
        ]);
        const paid = new Map(payments.map((p: any) => [p.areaKey, p.amount]));
        const due = payable.filter((d: any) => !paid.has(d.areaKey));
        return {
            data: rows.map((d: any) => ({ ...d, paidAmount: paid.get(d.areaKey) ?? null })),
            meta: {
                page, limit, total, totalPages: Math.ceil(total / limit), month, currentMonth: currentMonth(),
                dueCount: due.length, dueTotal: floor2(due.reduce((a: number, d: any) => a + d.amount, 0)),
                paidTotal: floor2(payments.reduce((a: number, p: any) => a + p.amount, 0)),
            },
        };
    },

    async findDealer(userId: any) {
        const u: any = isValidObjectId(userId) ? await User.findOne({ _id: userId, role: 'user' }).select(MEMBER_FIELDS) : null;
        if (!u) throw new AppError(400, 'Choose a member for this dealership');
        return u;
    },

    async adminAddDealer(payload: any) {
        const area = checkArea(payload || {});
        const amount = checkAmount(payload.amount);
        const u = await this.findDealer(payload.user);
        try {
            const d: any = await Dealership.create({ ...area, user: u._id, amount });
            await this.notifyDealer(d);
            return d;
        } catch (e) {
            if (isDuplicate(e)) throw new AppError(409, `${placeOf(area)} already has a dealer. Change or remove that one first.`);
            throw e;
        }
    },

    async adminUpdateDealer(id: string, payload: any) {
        const d: any = isValidObjectId(id) ? await Dealership.findById(id) : null;
        if (!d) throw new AppError(404, 'Dealership not found');
        if (payload.amount !== undefined) d.amount = checkAmount(payload.amount);
        if (payload.active !== undefined) d.active = payload.active === true;
        const changed = payload.user !== undefined && String(payload.user) !== String(d.user);
        if (changed) d.user = (await this.findDealer(payload.user))._id;
        await d.save();
        if (changed) await this.notifyDealer(d);
        return d;
    },

    async adminDeleteDealer(id: string) {
        const d = isValidObjectId(id) ? await Dealership.findByIdAndDelete(id) : null;
        if (!d) throw new AppError(404, 'Dealership not found');
    },

    notifyDealer(d: any) {
        return MlmService.notify(d.user, 'dealer', 'You are now a dealer 🎉', `Dealership area: ${placeOf(d)}.`, '/dashboard/user/commission/dealer');
    },

    /** Pays the month's commission to one dealership (id) or to every dealership still due. */
    async payDealers(payload: any) {
        const month = checkMonth(payload?.month);
        const filter: any = { active: true, amount: { $gt: 0 } };
        if (payload.id !== undefined) {
            if (!isValidObjectId(payload.id)) throw new AppError(404, 'Dealership not found');
            filter._id = payload.id;
        }
        const dealers: any[] = await Dealership.find(filter).lean();
        let count = 0;
        let total = 0;
        for (const d of dealers) {
            const area = placeOf(d);
            let payment: any;
            // The unique (place, month) row is written first: it is what stops a double payment.
            try {
                payment = await DealerPayment.create({ areaKey: d.areaKey, area, month, user: d.user, amount: d.amount });
            } catch (e) {
                if (isDuplicate(e)) continue;
                throw e;
            }
            const tx = await MlmService.credit(d.user, d.amount, 'dealer', `Dealer commission ${month} (${area})`, null, String(payment._id));
            if (!tx) { // the account no longer exists
                await DealerPayment.deleteOne({ _id: payment._id });
                continue;
            }
            await MlmService.notify(d.user, 'dealer', `৳${d.amount} dealer commission`, `${area} — ${month}. It is in your wallet.`, '/dashboard/user/commission/dealer');
            count += 1;
            total += d.amount;
        }
        if (!count) throw new AppError(400, payload.id !== undefined
            ? `Nothing to pay: already paid for ${month}, turned off, or the amount is 0`
            : `No dealership is due for ${month}`);
        return { count, total: floor2(total) };
    },

    /* ── Dealerships (member) — never exposes the amounts ────── */
    async myDealerships(userId: string) {
        const rows: any[] = await Dealership.find({ user: userId, active: true }).select('level division district thana union createdAt').lean();
        return rows.map((d) => ({ ...d, place: placeOf(d) }));
    },

    async findDealers(query: any) {
        const division = clean(query.division);
        if (!division) return [];
        const rows: any[] = await Dealership.find({
            active: true, division, $or: [{ level: 'division' }, { district: clean(query.district) || '-' }],
        }).select('level division district thana union user').populate('user', 'firstName lastName memberId').lean();
        return rows.filter((d) => d.user).map(({ user, ...d }) => ({
            ...d, dealer: { name: [user.firstName, user.lastName].filter((p: string) => p && p !== '.').join(' '), memberId: user.memberId },
        }));
    },
};

export default PayoutService;
