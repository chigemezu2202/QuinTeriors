import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import { successResponse, errorResponse } from '../../utils/http.js';
import { recoveryConfig, sendPasswordChanged, sendResetLink } from './recovery.mail.js';
import { activeLink, changePassword, discardLink, reserveLink } from './recovery.repository.js';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const unavailable = (res: Response) => errorResponse(res, 'Password recovery is temporarily unavailable.', 503);
const expired = (res: Response) => errorResponse(res, 'This link is invalid, expired or already used.', 410);

export async function forgotPassword(req: Request, res: Response) {
    res.set('Cache-Control', 'no-store');
    const config = recoveryConfig();
    if (!config) return unavailable(res);

    const token = randomBytes(32).toString('base64url');
    const tokenHash = digest(token);
    let recipient: string | null;
    try {
        recipient = await reserveLink(req.body.email.trim().toLowerCase(), tokenHash);
    } catch {
        return unavailable(res);
    }

    // Keep delivery time and mailbox existence out of the public response.
    successResponse(res, { message: 'If the account exists, check your email for the reset link.' }, 202);
    if (!recipient) return;
    try {
        await sendResetLink(config, recipient, token);
    } catch {
        // Remove only this attempt so delivery can be retried without waiting for expiry.
        await discardLink(tokenHash).catch(() => console.error('Could not discard an undelivered reset link.'));
        console.error('Password reset delivery failed. Check the Resend configuration and delivery logs.');
    }
}

export async function verifyLink(req: Request, res: Response) {
    res.set('Cache-Control', 'no-store');
    try {
        const id = await activeLink(digest(req.body.token));
        return id ? successResponse(res, { valid: true }) : expired(res);
    } catch {
        return unavailable(res);
    }
}

export async function resetPassword(req: Request, res: Response) {
    res.set('Cache-Control', 'no-store');
    const tokenHash = digest(req.body.token);
    let recipient: string | null;
    try {
        const id = await activeLink(tokenHash);
        if (!id) return expired(res);
        const passwordHash = await bcrypt.hash(req.body.password, 12);
        recipient = await changePassword(id, tokenHash, passwordHash);
    } catch {
        return unavailable(res);
    }
    if (!recipient) return expired(res);

    successResponse(res, { message: 'Password updated. Sign in with your new password.' });
    const config = recoveryConfig();
    if (config) {
        await sendPasswordChanged(config, recipient)
            .catch(() => console.error('Password change notification could not be delivered.'));
    }
}
