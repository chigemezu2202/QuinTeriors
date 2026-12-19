import type { Response } from 'express';
import { z } from 'zod';
import type { AuthRequest } from '../../middlewares/auth.js';
import { db } from '../../config/db.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import { findAdminById } from './auth.repository.js';
import { issueCode, verifyCode } from './profile.service.js';

// Profile photos are small JPEG thumbnails, never public gallery uploads.
export const profileSchema = z.object({
    full_name: z.string().trim().min(1).max(120).nullable(),
    phone: z.string().trim().regex(/^[+()0-9 .-]{6,32}$/).refine(v => v.replace(/\D/g, '').length >= 6).nullable(),
    photo: z.string().max(64000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/).nullable(),
}).strict();

export async function update(req: AuthRequest, res: Response) {
    if (!req.admin) return errorResponse(res, 'Sign in again.', 401);
    try {
        const { full_name, phone, photo } = profileSchema.parse(req.body);
        await db.query(
            'UPDATE admin_profiles SET full_name = ?, phone = ?, photo = ? WHERE admin_id = ? AND verification_required = 0',
            [full_name, phone, photo, req.admin.id],
        );
        const admin = await findAdminById(req.admin.id);
        if (!admin || admin.verification_required) return errorResponse(res, 'Verify your email first.', 403);
        return successResponse(res, { ...admin, verification_required: false });
    } catch {
        return errorResponse(res, 'Could not save profile details.', 500);
    }
}

export async function resend(req: AuthRequest, res: Response) {
    if (!req.admin) return errorResponse(res, 'Sign in again.', 401);
    const status = await issueCode(req.admin.id, req.admin.email);
    if (status === 'recent') return errorResponse(res, 'Wait a minute before requesting another code.', 429);
    if (status === 'unavailable') return errorResponse(res, 'Could not send a code. Please try again.', 503);
    return successResponse(res, { message: 'Verification code sent.' });
}

export async function verify(req: AuthRequest, res: Response) {
    if (!req.admin) return errorResponse(res, 'Sign in again.', 401);
    try {
        if (!await verifyCode(req.admin.id, req.admin.email, req.body.code)) {
            return errorResponse(res, 'Code is incorrect or expired. Request a new code after five attempts.', 400);
        }
        return successResponse(res, { message: 'Email verified.' });
    } catch {
        return errorResponse(res, 'Could not verify your email.', 500);
    }
}
