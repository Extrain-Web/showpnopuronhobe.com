import { Schema, model } from 'mongoose';

// ── Ticker Item ──
const tickerItemSchema = new Schema({
    text: { type: String, required: true },
    emoji: { type: String, default: '' },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
}, { _id: true });

// ── Contact Info ──
const businessHourSchema = new Schema({
    day: { type: String, required: true },
    time: { type: String, required: true },
}, { _id: true });

const socialLinkSchema = new Schema({
    label: { type: String, required: true },
    url: { type: String, default: '#' },
    color: { type: String, default: '#000000' },
    active: { type: Boolean, default: true },
}, { _id: true });

// ── Home page product slider ──
// One entry = one titled slider on the home page. `source` decides which
// products fill it; the admin can add, reorder, retitle or hide any of them.
const homeSectionSchema = new Schema({
    title: { type: String, required: true },
    source: {
        type: String,
        enum: ['newest', 'best-selling', 'top-rated', 'category', 'flag', 'manual'],
        default: 'newest',
    },
    category: { type: Schema.Types.ObjectId, ref: 'Category', default: null }, // source: 'category'
    flag: { type: String, default: '' },                                        // source: 'flag'
    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],                // source: 'manual'
    // How the section is drawn: a plain product slider, or the orange "combo deals" cards.
    layout: { type: String, enum: ['slider', 'combo'], default: 'slider' },
    limit: { type: Number, default: 10, min: 1, max: 40 },
    viewAllHref: { type: String, default: '' },   // blank = derived from the source
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
}, { _id: true });

// ── Top Selling section (home page) ──
// Admin hand-picks the products shown in the home page "Top Selling" block.
// When `products` is empty the storefront falls back to auto (most-sold first).
const topSellingSchema = new Schema({
    title: { type: String, default: 'Top Selling Products' },
    active: { type: Boolean, default: true },
    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    limit: { type: Number, default: 8, min: 1, max: 40 },
}, { _id: false });

// ── Header navigation menu ──
// Extra, hand-built items only. The header always renders the category tree on
// its own, and these sit before or after it — so an empty list is the normal
// case, not a fallback.
const navChildSchema = new Schema({
    label: { type: String, required: true, trim: true },
    href: { type: String, default: '' },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
}, { _id: true });

const navItemSchema = new Schema({
    label: { type: String, required: true, trim: true },
    href: { type: String, default: '' },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    // Where this item sits relative to the auto category list in the nav bar.
    position: { type: String, enum: ['before', 'after'], default: 'after' },
    children: { type: [navChildSchema], default: [] },
}, { _id: true });

// ── Main Site Content Schema ──
const siteContentSchema = new Schema({
    // Only one document — singleton
    _key: { type: String, default: 'main', unique: true },

    // ── Delivery Charge ──
    deliveryCharge: {
        insideDhaka: { type: Number, default: 60 },
        outsideDhaka: { type: Number, default: 120 },
    },

    // ── Header Ticker ──
    ticker: [tickerItemSchema],

    // ── Home page product sliders ──
    homeSections: [homeSectionSchema],

    // ── Header navigation menu ──
    navMenu: [navItemSchema],

    // ── Home page "Top Selling" block (admin hand-picked) ──
    topSelling: { type: topSellingSchema, default: () => ({}) },

    // ── Contact Page ──
    contact: {
        phone: { type: String, default: '' },
        whatsapp: { type: String, default: '' },
        email: { type: String, default: '' },
        address: { type: String, default: '' },
        hours: [businessHourSchema],
        tips: [{ type: String }],
        socials: [socialLinkSchema],
        subjects: [{ type: String }],
    },

    // ── Floating Widget ──
    floating: {
        phone: { type: String, default: '' },
        whatsapp: { type: String, default: '' },
        messenger: { type: String, default: '' },
        telegram: { type: String, default: '' },          // Telegram username or t.me link
        showPhone: { type: Boolean, default: true },
        showWhatsapp: { type: Boolean, default: true },
        showMessenger: { type: Boolean, default: true },
        showTelegram: { type: Boolean, default: true },
    },

    // ── Mobile Payment Numbers (bKash / Rocket / Nagad) ──
    payment: {
        bkash:  { number: { type: String, default: '' }, accountType: { type: String, default: 'Personal' }, active: { type: Boolean, default: true } },
        rocket: { number: { type: String, default: '' }, accountType: { type: String, default: 'Personal' }, active: { type: Boolean, default: true } },
        nagad:  { number: { type: String, default: '' }, accountType: { type: String, default: 'Personal' }, active: { type: Boolean, default: true } },
        instructions: { type: String, default: 'Send Money to the number above, then submit your number, transaction ID and payment time below.' },
    },

    // ── Footer ──
    footer: {
        companyName: { type: String, default: 'Swapno Puron Hobe' },
        copyright: { type: String, default: '' },
        links: [{
            label: { type: String, required: true },
            url: { type: String, required: true },
        }],
    },

    // ── Default Product Tagline ──
    defaultTagline: { type: String, default: 'Lower price than others but quality higher' },

    // ── SEO / Meta ──
    seo: {
        title: { type: String, default: 'Swapno Puron Hobe - Premium Online Shopping Experience' },
        description: { type: String, default: 'Shop the latest products with amazing deals at Swapno Puron Hobe.' },
        keywords: { type: String, default: 'shopnopuronhobe global, ecommerce, online shopping' },
    },

    // ── Announcement Bar ──
    announcement: {
        message: { type: String, default: '' },
        bgColor: { type: String, default: '#E4525C' },
        textColor: { type: String, default: '#FFFFFF' },
        active: { type: Boolean, default: false },
        dismissible: { type: Boolean, default: true },
    },

    // ── Content pages (Terms, Privacy, Refund, About Us, FAQs) ──
    legalPages: [{
        slug: { type: String, required: true, enum: ['terms', 'privacy', 'refund', 'about', 'faq'] },
        title: { type: String, required: true },
        content: { type: String, default: '' },
        active: { type: Boolean, default: true },
        lastUpdated: { type: Date, default: Date.now },
    }],

    // ── Theme / Appearance ──
    theme: {
        primaryColor: { type: String, default: '#0B4222' },
        secondaryColor: { type: String, default: '#E4525C' },
        logoUrl: { type: String, default: '' },
        faviconUrl: { type: String, default: '' },
        // Text color shown on top of the primary color (buttons, ticker, etc.)
        // 'auto'  → picked automatically from the primary color's brightness
        // 'light' → always white   |   'dark' → always near-black
        primaryTextMode: { type: String, enum: ['auto', 'light', 'dark'], default: 'auto' },
    },

    // ── Hero Slides (image OR video — uploaded video / YouTube link) ──
    heroSlides: [{
        mediaType:  { type: String, enum: ['image', 'video'], default: 'image' },
        imageUrl:   { type: String, default: '' }, // when mediaType === 'image'
        videoUrl:   { type: String, default: '' }, // uploaded video (Cloudinary)
        youtubeUrl: { type: String, default: '' }, // YouTube link
        link:       { type: String, default: '' }, // where the banner navigates on click
        active: { type: Boolean, default: true },
        order: { type: Number, default: 0 },
    }],

    // ── Member dashboard (the account home page) ──
    // Blank text / no banners → the dashboard falls back to the announcement and
    // the storefront's hero banners.
    memberDashboard: {
        scrollText: { type: String, default: '', trim: true, maxlength: 500 },
        banners: {
            type: [{
                imageUrl: { type: String, default: '' },
                link:     { type: String, default: '' },
                active:   { type: Boolean, default: true },
            }],
            default: [],
            validate: { validator: (v: unknown[]) => v.length <= 3, message: 'At most 3 dashboard banners' },
        },
    },

    // ── Hero Side Banner — legacy single panel, migrated into heroSideBanners ──
    heroSideBanner: {
        imageUrl: { type: String, default: '' },
        link:     { type: String, default: '' },
        active:   { type: Boolean, default: true },
    },

    // ── Hero Side Banners (the narrow panel beside the carousel) ──
    // More than one rotates just like the main carousel.
    heroSideBanners: [{
        imageUrl: { type: String, default: '' },
        link:     { type: String, default: '' },
        active:   { type: Boolean, default: true },
        order:    { type: Number, default: 0 },
    }],

}, { timestamps: true });

export const SiteContent = model('SiteContent', siteContentSchema);
