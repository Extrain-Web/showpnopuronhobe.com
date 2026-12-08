import { Schema, model } from 'mongoose';

// Who looked at whose password, and when.
const passwordViewSchema = new Schema({
    admin: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

export const PasswordView = model('PasswordView', passwordViewSchema);
