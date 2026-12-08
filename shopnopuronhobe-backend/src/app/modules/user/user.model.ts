import { Schema, model } from 'mongoose';
import bcrypt from 'bcryptjs';
import config from '../../config';
import { sealPassword } from '../../utils/passwordVault';
import { IUser, IUserMethods, UserModel } from './user.interface';

const shippingAddressSchema = new Schema({
    label: { type: String, default: 'Home' },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    area: { type: String, default: '' },
    city: { type: String, required: true },
    postalCode: { type: String, default: '' },
    isDefault: { type: Boolean, default: false },
}, { _id: true });

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
    {
        // ── Basic Info ──────────────────────────────
        email: {
            type: String, required: [true, 'Email is required'], unique: true,
            lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
        },
        password: {
            type: String, required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters'], select: false,
        },
        firstName: { type: String, required: [true, 'First name is required'], trim: true, maxlength: 50 },
        lastName: { type: String, required: [true, 'Last name is required'], trim: true, maxlength: 50 },
        phone: { type: String, trim: true, default: '' },
        avatar: { type: String, default: '' },

        // ── Role & Status ────────────────────────────
        role: {
            type: String,
            enum: { values: ['admin', 'user'], message: '{VALUE} is not a valid role' },
            default: 'user',
        },
        status: {
            type: String,
            enum: { values: ['active', 'blocked', 'pending'], message: '{VALUE} is not a valid status' },
            default: 'active',
        },
        isEmailVerified: { type: Boolean, default: false },
        isDeleted: { type: Boolean, default: false },

        // ── Shipping Addresses ───────────────────────
        shippingAddresses: { type: [shippingAddressSchema], default: [] },

        // ── Wishlist ─────────────────────────────────
        wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],

        // ── Stats ────────────────────────────────────
        totalOrders: { type: Number, default: 0 },
        totalSpent: { type: Number, default: 0 },

        // ── Location (registration form) ─────────────
        division: { type: String, default: '' },
        district: { type: String, default: '' },
        village: { type: String, default: '' },

        // ── Username (chosen at registration, also works as a referral code) ──
        username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },

        // ── Membership / referral network ────────────
        memberId: { type: Number, unique: true, sparse: true },
        referralCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
        referredBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
        // All sponsors above this user, nearest first: [sponsor, sponsor's sponsor, …]
        ancestors: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], default: [] },
        points: { type: Number, default: 0 },
        memberStatus: { type: String, enum: ['none', 'pending', 'active', 'rejected'], default: 'none' },
        memberRequestedAt: { type: Date, default: null },
        memberActivatedAt: { type: Date, default: null },
        memberRejectReason: { type: String, default: '' },
        rank: { type: Number, default: 0 },                // 0 = no rank, 1..7
        rankAchievedAt: { type: Date, default: null },
        directActiveCount: { type: Number, default: 0 },   // active members referred directly
        teamActiveCount: { type: Number, default: 0 },     // active members anywhere below
        referralBonusCount: { type: Number, default: 0 },  // times the referral bonus was paid
        walletBalance: { type: Number, default: 0 },
        totalEarned: { type: Number, default: 0 },

        // ── Password Reset ───────────────────────────
        passwordResetToken: String,
        passwordResetExpires: Date,
        passwordChangedAt: Date,
        passwordVault: { type: String, select: false },
        sessionsRevokedAt: Date,
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: function (doc, ret) {
                delete ret.password;
                delete ret.passwordVault;
                delete ret.passwordResetToken;
                delete ret.passwordResetExpires;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// ── Indexes ──────────────────────────────────────
userSchema.index({ role: 1, status: 1 });
userSchema.index({ referredBy: 1 });
userSchema.index({ ancestors: 1 });
userSchema.index({ memberStatus: 1, rank: -1 });

// ── Virtuals ─────────────────────────────────────
userSchema.virtual('fullName').get(function () {
    return `${this.firstName} ${this.lastName}`;
});

// ── Pre-save: Hash password ───────────────────────
userSchema.pre('save', async function (next) {
    // Every account gets a sequential Member ID and a referral code.
    if (!this.memberId) {
        const { nextMemberId } = await import('../mlm/mlm.model');
        this.memberId = await nextMemberId();
    }
    if (!this.referralCode) this.referralCode = `SPH${this.memberId}`;

    if (!this.isModified('password')) return next();
    // Never for admins, nor for the random placeholder of an invited account.
    const viewable = this.role !== 'admin' && !(this.isNew && this.status === 'pending');
    this.passwordVault = viewable ? sealPassword(this._id, this.password) : undefined;
    this.password = await bcrypt.hash(this.password, config.bcrypt_salt_rounds);
    if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
    next();
});

// ── Pre-find: Exclude deleted ─────────────────────
userSchema.pre('find', function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
userSchema.pre('findOne', function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});

// ── Instance Methods ──────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
    return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isPasswordChangedAfterJwtIssued = function (jwtTimestamp: number): boolean {
    if (this.passwordChangedAt) {
        const changedTimestamp = Math.floor(this.passwordChangedAt.getTime() / 1000);
        return jwtTimestamp < changedTimestamp;
    }
    return false;
};

// ── Static Methods ────────────────────────────────
userSchema.statics.findByEmail = async function (email: string) {
    return await this.findOne({ email }).select('+password');
};

userSchema.statics.isUserExists = async function (email: string) {
    const user = await this.findOne({ email });
    return !!user;
};

export const User = model<IUser, UserModel>('User', userSchema);
