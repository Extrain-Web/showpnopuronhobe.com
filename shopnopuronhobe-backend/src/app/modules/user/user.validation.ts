import { z } from 'zod';

export const updateUserValidation = z.object({
    body: z.object({
        firstName: z.string().min(1).max(50).optional(),
        lastName: z.string().min(1).max(50).optional(),
        phone: z.string().optional(),
        avatar: z.string().url().optional(),
    }),
});

export const inviteUserValidation = z.object({
    body: z.object({
        email: z.string().email('A valid email is required'),
        role: z.enum(['admin', 'user']).optional(),
        firstName: z.string().max(50).optional(),
        lastName: z.string().max(50).optional(),
    }),
});

export const addAddressValidation = z.object({
    body: z.object({
        label: z.string().default('Home'),
        fullName: z.string().min(1, 'Full name is required'),
        phone: z.string().min(1, 'Phone is required'),
        address: z.string().min(1, 'Address is required'),
        area: z.string().optional(),
        city: z.string().min(1, 'City is required'),
        postalCode: z.string().optional(),
        isDefault: z.boolean().default(false),
    }),
});

export const updateAddressValidation = z.object({
    body: z.object({
        label: z.string().optional(),
        fullName: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        area: z.string().optional(),
        city: z.string().optional(),
        postalCode: z.string().optional(),
        isDefault: z.boolean().optional(),
    }),
});

export const setPasswordValidation = z.object({
    body: z.object({
        // bcrypt ignores everything after 72 bytes
        password: z.string().min(6, 'Password must be at least 6 characters').max(72, 'Password is too long'),
    }),
});

export const updateStatusValidation = z.object({
    body: z.object({
        status: z.enum(['active', 'blocked', 'pending']),
    }),
});
