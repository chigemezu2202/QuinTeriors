import rateLimit from 'express-rate-limit';
import type { AuthRequest } from './auth.js';

export const loginRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many login attempts. Please try again later.' },
});

export const leadsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many lead requests. Please try again later.' },
});

export const recoveryRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many reset requests. Wait a minute and try again.' },
});

export const resetRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many attempts. Wait a minute and try again.' },
});

// Runs after authorization, so changing networks cannot reset the account's limit.
export const accountChangeRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    keyGenerator: (req: AuthRequest) => String(req.admin?.id),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many account change attempts. Wait a minute and try again.' },
});
