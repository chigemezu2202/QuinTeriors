import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import { verifyCurrentPassword } from './auth.service.js';
import { reserveEmailChange, discardEmailChange, confirmEmailChange } from './email-change.repository.js';
import { recoveryConfig, sendEmailVerification, notifyPreviousEmail } from './recovery.mail.js';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const taken = (res: Response) => errorResponse(res, 'That email address is already in use.', 409);

export async function requestChange(req: AuthRequest, res: Response) {
    res.set('Cache-Control', 'no-store');
    const header = req.headers.authorization;
    if (!req.admin || !header?.startsWith('Bearer ')) return errorResponse(res, 'Please sign in again.', 401);
    const config = recoveryConfig();
    if (!config) return errorResponse(res, 'Email verification is unavailable.', 503);

    const email = req.body.newEmail.trim().toLowerCase();
    const token = randomBytes(32).toString('base64url');
    const tokenHash = digest(token);
    try {
        const admin = await verifyCurrentPassword(req.admin, req.body.currentPassword);
        if (admin === 'expired') return errorResponse(res, 'Please sign in again.', 401);
        if (admin === 'incorrect') return errorResponse(res, 'Your current password is incorrect.', 400);
        if (admin.email.toLowerCase() === email) return errorResponse(res, 'Use a different email address.', 422);

        const result = await reserveEmailChange(admin, header.slice(7), email, tokenHash);
        if (!result) return errorResponse(res, 'Please sign in again.', 401);
        if (result === 'taken') return taken(res);
        if (result === 'recent') return errorResponse(res, 'Wait a minute before requesting another email.', 429);
    } catch {
        return errorResponse(res, 'Unable to request an email change.', 500);
    }

    try {
        await sendEmailVerification(config, email, token);
        return successResponse(res, { message: 'Check the new email address to confirm the change.' }, 202);
    } catch {
        await discardEmailChange(tokenHash).catch(() => console.error('Unable to clear pending verification.'));
        return errorResponse(res, 'Unable to send the verification email. Please try again.', 503);
    }
}

export async function confirmChange(req: Request, res: Response) {
    res.set('Cache-Control', 'no-store');
    try {
        const change = await confirmEmailChange(digest(req.body.token));
        if (!change) return errorResponse(res, 'This verification link is no longer valid.', 410);
        successResponse(res, { id: change.id });
        const config = recoveryConfig();
        if (config) {
            await notifyPreviousEmail(config, change.oldEmail)
                .catch(() => console.error('Could not send the email change notification.'));
        }
    } catch (error) {
        if ((error as { code?: string }).code === 'ER_DUP_ENTRY') return taken(res);
        return errorResponse(res, 'Unable to change your email address. Please try again.', 500);
    }
}
