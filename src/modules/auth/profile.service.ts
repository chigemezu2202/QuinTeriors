import { createHmac, randomInt } from 'node:crypto';
import type { ResultSetHeader } from 'mysql2/promise';
import { db } from '../../config/db.js';
import { jwtSecret } from '../../constants/jwt.js';
import { recoveryConfig, sendVerificationCode } from './recovery.mail.js';

function codeHash(id: number, email: string, code: string) {
    return createHmac('sha256', jwtSecret).update(JSON.stringify(['verify-email', id, email, code])).digest('hex');
}

export async function issueCode(id: number, email: string) {
    const config = recoveryConfig();
    if (!config) return 'unavailable';
    const code = randomInt(1000000).toString().padStart(6, '0');
    const hash = codeHash(id, email, code);
    try {
        await db.query('INSERT IGNORE INTO admin_profiles (admin_id) VALUES (?)', [id]);
        const [result] = await db.query<ResultSetHeader>(
            `UPDATE admin_profiles p JOIN admins a ON a.id = p.admin_id
             SET p.code_hash = ?, p.failed_attempts = 0, p.code_sent_at = CURRENT_TIMESTAMP
             WHERE a.id = ? AND a.email = ? AND p.email_verified_at IS NULL
             AND (p.code_sent_at IS NULL OR p.code_sent_at <= CURRENT_TIMESTAMP - INTERVAL 1 MINUTE)`,
            [hash, id, email],
        );
        if (!result.affectedRows) return 'recent';
        await sendVerificationCode(config, email, code);
        return 'sent';
    } catch {
        await db.query(
            'UPDATE admin_profiles SET code_hash = NULL, code_sent_at = NULL WHERE admin_id = ? AND code_hash = ?',
            [id, hash],
        ).catch(() => console.error('Unable to discard undelivered verification code.'));
        return 'unavailable';
    }
}

export async function verifyCode(id: number, email: string, code: string) {
    const hash = codeHash(id, email, code);
    const [verified] = await db.query<ResultSetHeader>(
        `UPDATE admin_profiles p JOIN admins a ON p.admin_id = a.id
         SET p.email_verified_at = CURRENT_TIMESTAMP, p.verification_required = 0,
             p.code_hash = NULL, p.code_sent_at = NULL, p.failed_attempts = 0
         WHERE a.id = ? AND a.email = ? AND p.code_hash = ? AND p.failed_attempts < 5
         AND p.code_sent_at > CURRENT_TIMESTAMP - INTERVAL 15 MINUTE`, [id, email, hash],
    );
    if (verified.affectedRows === 1) return true;
    await db.query(
        `UPDATE admin_profiles SET failed_attempts = failed_attempts + 1
         WHERE admin_id = ? AND code_hash IS NOT NULL AND failed_attempts < 5`, [id],
    );
    return false;
}
