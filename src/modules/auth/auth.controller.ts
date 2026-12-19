import { Request, Response } from 'express';
import {
    authenticateAdmin, authenticateGoogleAdmin, changeOwnPassword, getAdminProfile, googleClientId, logoutAdmin,
} from './auth.service.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import { recoveryConfig, sendPasswordChanged } from './recovery.mail.js';
import { AuthRequest } from '../../middlewares/auth.js';

export async function loginController(req: Request, res: Response) {
    try {
        const { email, password } = req.body as { email: string; password: string };
        const result = await authenticateAdmin(email, password);

        if (!result) {
            return errorResponse(res, 'Invalid email or password', 401);
        }

        return successResponse(res, result);
    } catch (error) {
          console.error('Login error:', error);
        return errorResponse(res, 'Unable to authenticate admin');
    }
}

// Only the public web client ID is needed by Google's sign-in button.
export function googleConfigController(_req: Request, res: Response) {
    res.set('Cache-Control', 'no-store');
    return successResponse(res, { clientId: googleClientId });
}

export async function googleLoginController(req: Request, res: Response) {
    if (!googleClientId) {
        return errorResponse(res, 'Google sign-in is not configured. Use your email and password.', 503);
    }

    try {
        const result = await authenticateGoogleAdmin(req.body.credential);
        if (!result) {
            return errorResponse(res, 'Use a Google account matching an existing administrator or sign in with your password.', 401);
        }
        return successResponse(res, result);
    } catch {
        return errorResponse(res, 'Google sign-in is unavailable. Try again or use your password.', 503);
    }
}

export async function meController(req: AuthRequest, res: Response) {
    try {
        const admin = await getAdminProfile(req.admin?.id ?? 0);
        if (!admin) {
            return errorResponse(res, 'Admin not found', 404);
        }

        res.set('Cache-Control', 'no-store');
        return successResponse(res, { ...admin, verification_required: !!admin.verification_required });
    } catch (error) {
        return errorResponse(res, 'Unable to load profile');
    }
}

export async function changePasswordController(req: AuthRequest, res: Response) {
    res.set('Cache-Control', 'no-store');
    const header = req.headers.authorization;
    if (!req.admin || !header?.startsWith('Bearer ')) {
        return errorResponse(res, 'Please sign in again.', 401);
    }

    try {
        const { currentPassword, newPassword } = req.body;
        const status = await changeOwnPassword(req.admin, header.slice(7), currentPassword, newPassword);
        if (status === 'expired') return errorResponse(res, 'Please sign in again.', 401);
        if (status === 'incorrect') return errorResponse(res, 'Your current password is incorrect.', 400);
        if (status === 'unchanged') return errorResponse(res, 'Choose a different new password.', 422);
    } catch {
        return errorResponse(res, 'Unable to change your password. Please try again.', 500);
    }

    successResponse(res, { message: 'Password changed. Sign in with your new password.' });
    const config = recoveryConfig();
    if (config) {
        await sendPasswordChanged(config, req.admin.email)
            .catch(() => console.error('Password change notification could not be delivered.'));
    }
}

export async function logoutController(req: AuthRequest, res: Response) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return errorResponse(res, 'Authorization token is missing', 401);
        }

        const token = authHeader.slice(7);
        const deleted = await logoutAdmin(token);

        if (!deleted) {
            return errorResponse(res, 'Token not found or already expired', 404);
        }

        return successResponse(res, { message: 'Logged out successfully' });
    } catch (error) {
        return errorResponse(res, 'Unable to logout');
    }
}
