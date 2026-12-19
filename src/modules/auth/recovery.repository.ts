import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { db } from '../../config/db.js';

async function transaction<T>(work: (connection: PoolConnection) => Promise<T>) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const result = await work(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export function reserveLink(email: string, tokenHash: string): Promise<string | null> {
    return transaction(async (connection) => {
        // Serialize requests on the account, even when it has no reset row yet.
        const [rows] = await connection.query<RowDataPacket[]>(
            `SELECT a.id, a.email, r.created_at > CURRENT_TIMESTAMP - INTERVAL 1 MINUTE AS recent
             FROM admins a JOIN admin_profiles p ON p.admin_id = a.id AND p.verification_required = 0
             LEFT JOIN password_reset_tokens r ON r.admin_id = a.id
             WHERE a.email = ? FOR UPDATE`, [email],
        );
        const admin = rows[0];
        if (!admin || admin.email.toLowerCase() !== email || admin.recent) return null;

        await connection.query('DELETE FROM password_reset_tokens WHERE admin_id = ?', [admin.id]);
        await connection.query(
            `INSERT INTO password_reset_tokens (admin_id, token_hash, expires_at)
             VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL 15 MINUTE)`, [admin.id, tokenHash],
        );
        return admin.email;
    });
}

export async function discardLink(tokenHash: string) {
    await db.query('DELETE FROM password_reset_tokens WHERE token_hash = ?', [tokenHash]);
}

export async function activeLink(tokenHash: string): Promise<number | null> {
    const [rows] = await db.query<RowDataPacket[]>(
        'SELECT admin_id FROM password_reset_tokens WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP',
        [tokenHash],
    );
    return rows[0]?.admin_id ?? null;
}

export function changePassword(adminId: number, tokenHash: string, passwordHash: string): Promise<string | null> {
    return transaction(async (connection) => {
        const [admins] = await connection.query<RowDataPacket[]>(
            'SELECT email FROM admins WHERE id = ? FOR UPDATE', [adminId],
        );
        if (!admins[0]) return null;
        // A previous check is advisory. Only one caller can consume this unexpired link.
        const [deleted] = await connection.query<ResultSetHeader>(
            `DELETE FROM password_reset_tokens
             WHERE admin_id = ? AND token_hash = ? AND expires_at > CURRENT_TIMESTAMP`,
            [adminId, tokenHash],
        );
        if (deleted.affectedRows !== 1) return null;

        await connection.query('UPDATE admins SET password_hash = ? WHERE id = ?', [passwordHash, adminId]);
        await connection.query('DELETE FROM auth_tokens WHERE admin_id = ?', [adminId]);
        return admins[0].email;
    });
}
