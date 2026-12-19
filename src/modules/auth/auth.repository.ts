import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { db } from '../../config/db.js';

export interface AdminRecord {
    id: number;
    email: string;
    password_hash: string;
    verification_required?: number;
    role: string;
}

export async function findAdminByEmail(email: string): Promise<AdminRecord | null> {
    const [rows] = await db.query(`SELECT a.id, a.email, a.password_hash, a.role, COALESCE(p.verification_required, 1) AS verification_required
         FROM admins a LEFT JOIN admin_profiles p ON p.admin_id = a.id WHERE a.email = ?`, [email]);
    const results = rows as AdminRecord[];
    return results[0] ?? null;
}

type AdminProfile = Pick<AdminRecord, 'id' | 'email' | 'role'> & {
    full_name: string | null;
    phone: string | null;
    photo: string | null;
    email_verified_at: Date | null;
    verification_required: number;
    created_at: Date;
    last_login: Date | null;
};

export async function findAdminById(adminId: number): Promise<AdminProfile | null> {
    const [rows] = await db.query<(RowDataPacket & AdminProfile)[]>(
        `SELECT a.id, a.email, a.role, a.created_at, a.last_login,
                p.full_name, p.phone, p.photo, p.email_verified_at, COALESCE(p.verification_required, 1) AS verification_required
         FROM admins a LEFT JOIN admin_profiles p ON p.admin_id = a.id WHERE a.id = ?`, [adminId],
    );
    return rows[0] ?? null;
}

export async function withActiveSession<T>(
    admin: AdminRecord, sessionToken: string,
    apply: (connection: PoolConnection, sessionId: number) => Promise<T>,
): Promise<T | null> {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        // Recheck both the credentials and session after the slow bcrypt work.
        const [accounts] = await connection.query<RowDataPacket[]>(
            'SELECT email, password_hash FROM admins WHERE id = ? FOR UPDATE', [admin.id],
        );
        const [sessions] = await connection.query<RowDataPacket[]>(
            `SELECT id FROM auth_tokens WHERE admin_id = ? AND token = ?
             AND expires_at > CURRENT_TIMESTAMP FOR UPDATE`,
            [admin.id, sessionToken],
        );
        if (!sessions[0] || accounts[0]?.password_hash !== admin.password_hash || accounts[0]?.email !== admin.email) {
            await connection.rollback();
            return null;
        }

        const result = await apply(connection, sessions[0].id);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function replaceOwnPassword(admin: AdminRecord, sessionToken: string, passwordHash: string) {
    return withActiveSession(admin, sessionToken, async (connection) => {
        await connection.query('UPDATE admins SET password_hash = ? WHERE id = ?', [passwordHash, admin.id]);
        await connection.query('DELETE FROM password_reset_tokens WHERE admin_id = ?', [admin.id]);
        await connection.query('DELETE FROM auth_tokens WHERE admin_id = ?', [admin.id]);
        return true;
    });
}

export async function saveAuthToken(admin: AdminRecord, token: string, expiresAt: number) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        // The credentials may have changed while bcrypt was comparing the password.
        const [rows] = await connection.query<(RowDataPacket & AdminRecord)[]>(
            'SELECT id, email, role, password_hash FROM admins WHERE id = ? FOR UPDATE', [admin.id],
        );
        const current = rows[0];
        if (!current || current.password_hash !== admin.password_hash || current.email !== admin.email) {
            await connection.rollback();
            return null;
        }
        await connection.query(
            'INSERT INTO auth_tokens (admin_id, token, expires_at) VALUES (?, ?, FROM_UNIXTIME(?))',
            [current.id, token, expiresAt],
        );
        await connection.query('UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [current.id]);
        await connection.commit();
        return { id: current.id, email: current.email, role: current.role, verification_required: !!admin.verification_required };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function deleteAuthToken(token: string) {
    const [result] = await db.query('DELETE FROM auth_tokens WHERE token = ?', [token]);
    const deleteResult = result as { affectedRows: number };
    return deleteResult.affectedRows > 0;
}

export async function cleanupExpiredTokens() {
    const [result] = await db.query('DELETE FROM auth_tokens WHERE expires_at < NOW()');
    const deleteResult = result as { affectedRows: number };
    return deleteResult.affectedRows;
}
