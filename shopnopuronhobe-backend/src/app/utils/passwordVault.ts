import crypto from 'crypto';
import config from '../config';

/**
 * Members' passwords in a form the admin can read back (the client's requirement).
 * Login never uses this: it still checks the bcrypt hash. The copy is encrypted with
 * PASSWORD_VIEW_KEY, which lives only in the server's environment, so a stolen database
 * alone does not reveal any password. Without the key nothing is stored.
 */
const key = config.password_view_key.length >= 32
    ? crypto.createHash('sha256').update(config.password_view_key).digest()
    : null;

export const vaultEnabled = !!key;

// The user's id is bound in, so a copy moved to another account cannot be opened there.
export const sealPassword = (userId: unknown, password: string): string | undefined => {
    if (!key) return undefined;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(String(userId)));
    const data = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
};

/** null when it cannot be opened (no key, or it was saved with a different key). */
export const openPassword = (userId: unknown, sealed?: string): string | null => {
    if (!key || !sealed) return null;
    try {
        const raw = Buffer.from(sealed, 'base64');
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
        decipher.setAAD(Buffer.from(String(userId)));
        decipher.setAuthTag(raw.subarray(12, 28));
        return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    } catch {
        return null;
    }
};
