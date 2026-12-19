import { randomUUID } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { type AdminRecord, findAdminByEmail, findAdminById, replaceOwnPassword, saveAuthToken, deleteAuthToken } from './auth.repository.js';
import { jwtExpiry, jwtSecret } from '../../constants/jwt.js';

export const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
const google = new OAuth2Client();

export async function authenticateAdmin(email: string, password: string) {
    const admin = await findAdminByEmail(email);
    if (!admin) return null;

    const isValid = await bcrypt.compare(password, admin.password_hash);
    if (!isValid) return null;

    return startSession(admin);
}

export async function authenticateGoogleAdmin(credential: string) {
    if (!googleClientId) return null;

    const ticket = await google.verifyIdToken({ idToken: credential, audience: googleClientId })
        .catch(() => null);
    const claims = ticket?.getPayload();
    if (!claims?.sub || !claims.email || claims.email_verified !== true) return null;

    // For third-party email addresses Google may no longer control the mailbox.
    const email = claims.email.toLowerCase();
    if (!email.endsWith('@gmail.com') && !claims.hd) return null;

    const admin = await findAdminByEmail(email);
    if (!admin || admin.verification_required || admin.email.toLowerCase() !== email) return null;
    return startSession(admin);
}

async function startSession(admin: AdminRecord) {
    const token = jwt.sign({ adminId: admin.id }, jwtSecret, {
        expiresIn: jwtExpiry as NonNullable<jwt.SignOptions['expiresIn']>,
        jwtid: randomUUID(),
    });
    const claims = jwt.decode(token);
    if (!claims || typeof claims === 'string' || !claims.exp) throw new Error('Missing session expiry');
    const profile = await saveAuthToken(admin, token, claims.exp);
    return profile ? { token, admin: profile } : null;
}

export async function getAdminProfile(adminId: number) {
    return findAdminById(adminId);
}

export async function verifyCurrentPassword(actor: Pick<AdminRecord, 'id' | 'email'>, password: string) {
    const admin = await findAdminByEmail(actor.email);
    if (!admin || admin.id !== actor.id) return 'expired';
    return await bcrypt.compare(password, admin.password_hash) ? admin : 'incorrect';
}

export async function changeOwnPassword(
    actor: Pick<AdminRecord, 'id' | 'email'>, sessionToken: string, currentPassword: string, newPassword: string,
) {
    const admin = await verifyCurrentPassword(actor, currentPassword);
    if (typeof admin === 'string') return admin;
    if (currentPassword === newPassword) return 'unchanged';

    const passwordHash = await bcrypt.hash(newPassword, 12);
    return await replaceOwnPassword(admin, sessionToken, passwordHash) ? 'changed' : 'expired';
}

export async function logoutAdmin(token: string) {
    return deleteAuthToken(token);
}
