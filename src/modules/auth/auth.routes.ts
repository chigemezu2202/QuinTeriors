import { Router } from 'express';
import { changePasswordController, googleConfigController, googleLoginController, loginController, meController, logoutController } from './auth.controller.js';
import * as profile from './profile.controller.js';
import { authorize, authorizeSession } from '../../middlewares/auth.js';
import { validateSchema } from '../../middlewares/validate.js';
import { z } from 'zod';
import { createSchema } from '../admins/admins.service.js';
import * as emailChange from './email-change.controller.js';
import * as recovery from './recovery.controller.js';
import { accountChangeRateLimiter, loginRateLimiter, recoveryRateLimiter, resetRateLimiter } from '../../middlewares/rateLimit.js';

const router = Router();

const loginSchema = z.object({
    body: z.object({
        email: z.string().email(),
        password: z.string().min(8),
    }),
});

const resetLink = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }).strict();
router.post('/forgot-password', recoveryRateLimiter, validateSchema(z.object({
    body: createSchema.pick({ email: true }),
})), recovery.forgotPassword);
router.post('/reset-password/verify', resetRateLimiter, validateSchema(z.object({
    body: resetLink,
})), recovery.verifyLink);
router.post('/reset-password', resetRateLimiter, validateSchema(z.object({
    body: resetLink.extend({ password: createSchema.shape.password }),
})), recovery.resetPassword);

router.post('/login', loginRateLimiter, validateSchema(loginSchema), loginController);
router.get('/google', googleConfigController);
router.post('/google', loginRateLimiter, validateSchema(z.object({
    body: z.object({ credential: z.string().min(1).max(8192) }),
})), googleLoginController);
router.get('/me', authorizeSession, meController);
router.put('/me', authorize, validateSchema(z.object({ body: profile.profileSchema })), profile.update);
router.post('/verify-email/resend', authorizeSession, recoveryRateLimiter, profile.resend);
router.post('/verify-email', authorizeSession, resetRateLimiter, validateSchema(z.object({
    body: z.object({ code: z.string().regex(/^\d{6}$/) }).strict(),
})), profile.verify);
router.post('/change-password', authorize, accountChangeRateLimiter, validateSchema(z.object({
    body: z.object({
        currentPassword: z.string().min(1),
        newPassword: createSchema.shape.password,
    }).strict(),
})), changePasswordController);
router.post('/change-email', authorizeSession, accountChangeRateLimiter, validateSchema(z.object({
    body: z.object({ currentPassword: z.string().min(1), newEmail: createSchema.shape.email }).strict(),
})), emailChange.requestChange);
router.post('/change-email/confirm', resetRateLimiter, validateSchema(z.object({
    body: resetLink,
})), emailChange.confirmChange);
router.post('/logout', authorizeSession, logoutController);

export default router;
