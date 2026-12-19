import type { RowDataPacket } from 'mysql2/promise';
import { db } from '../../config/db.js';
import { type AdminRecord, withActiveSession } from './auth.repository.js';

export function reserveEmailChange(admin: AdminRecord, session: string, email: string, tokenHash: string) {
    return withActiveSession(admin, session, async (connection, sessionId) => {
        const [existing] = await connection.query<RowDataPacket[]>(
            'SELECT id FROM admins WHERE email = ?', [email],
        );
        if (existing.length) return 'taken' as const;
        const [recent] = await connection.query<RowDataPacket[]>(
            'SELECT admin_id FROM admin_email_changes WHERE admin_id = ? AND created_at > CURRENT_TIMESTAMP - INTERVAL 1 MINUTE',
            [admin.id],
        );
        if (recent.length) return 'recent' as const;

        await connection.query('DELETE FROM admin_email_changes WHERE admin_id = ?', [admin.id]);
        await connection.query(
            `INSERT INTO admin_email_changes (admin_id, session_id, current_email, new_email, token_hash, expires_at)
             VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP + INTERVAL 15 MINUTE)`,
            [admin.id, sessionId, admin.email, email, tokenHash],
        );
        return 'pending' as const;
    });
}

export async function discardEmailChange(tokenHash: string) {
    await db.query('DELETE FROM admin_email_changes WHERE token_hash = ?', [tokenHash]);
}

export async function confirmEmailChange(tokenHash: string) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [rows] = await connection.query<RowDataPacket[]>(
            `SELECT c.admin_id, c.current_email, c.new_email FROM admin_email_changes c
             JOIN admins a ON a.id = c.admin_id AND a.email = c.current_email
             JOIN auth_tokens t ON t.id = c.session_id AND t.admin_id = a.id
             WHERE c.token_hash = ? AND c.expires_at > CURRENT_TIMESTAMP
             AND t.expires_at > CURRENT_TIMESTAMP FOR UPDATE`, [tokenHash],
        );
        const change = rows[0];
        if (!change) {
            await connection.rollback();
            return null;
        }

        // The unique email constraint also covers an address claimed after the request.
        await connection.query('UPDATE admins SET email = ? WHERE id = ?', [change.new_email, change.admin_id]);
        await connection.query(
            `INSERT INTO admin_profiles (admin_id, verification_required, email_verified_at)
             VALUES (?, 0, CURRENT_TIMESTAMP)
             ON DUPLICATE KEY UPDATE verification_required = 0, email_verified_at = CURRENT_TIMESTAMP,
                code_hash = NULL, code_sent_at = NULL, failed_attempts = 0`, [change.admin_id],
        );
        await connection.query('DELETE FROM password_reset_tokens WHERE admin_id = ?', [change.admin_id]);
        // Deleting the initiating session also consumes its pending verification.
        await connection.query('DELETE FROM auth_tokens WHERE admin_id = ?', [change.admin_id]);
        await connection.commit();
        return { id: change.admin_id as number, oldEmail: change.current_email as string };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}
