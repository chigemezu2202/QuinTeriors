import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

export interface AdminFields {
    email: string;
    password_hash: string;
    role: 'super_admin' | 'editor';
}

interface AdminRecord {
    id: number;
    email: string;
    role: AdminFields['role'];
    last_login: string | null;
    created_at: string;
    verification_required: number;
    email_verified_at: Date | null;
}

interface AdminOptions extends PaginationParams {
    search?: string | undefined;
    role?: AdminFields['role'] | undefined;
    sortField?: string | undefined;
    sortOrder?: string | undefined;
}

// Sort the role by its text, independently of the order of the MySQL enum.
const select = `id, email, CAST(role AS CHAR) AS role, last_login, created_at,
    COALESCE((SELECT verification_required FROM admin_profiles WHERE admin_id = admins.id), 1) AS verification_required,
    (SELECT email_verified_at FROM admin_profiles WHERE admin_id = admins.id) AS email_verified_at`;

export function list({ page, limit, search, role, sortField, sortOrder }: AdminOptions) {
    const filters: string[] = [];
    const values: string[] = [];
    if (search) {
        filters.push("email LIKE ? ESCAPE '!'");
        values.push(`%${search.replace(/[!%_]/g, '!$&')}%`);
    }
    if (role) {
        filters.push('role = ?');
        values.push(role);
    }
    return paginate<AdminRecord>({
        table: 'admins', select, page, limit, values,
        whereClause: filters.length ? `WHERE ${filters.join(' AND ')}` : '',
        orderBy: buildSortClause(sortField, sortOrder, ['email', 'role', 'last_login', 'created_at'], 'created_at'),
    });
}

export async function find(id: number, connection: Pick<PoolConnection, 'query'> = db) {
    const [rows] = await connection.query<(RowDataPacket & AdminRecord)[]>(
        `SELECT ${select} FROM admins WHERE id = ?`, [id],
    );
    return rows[0] ?? null;
}

export async function insertAdmin(data: AdminFields) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [result] = await connection.query<ResultSetHeader>(
            'INSERT INTO admins (email, password_hash, role) VALUES (?, ?, ?)',
            [data.email, data.password_hash, data.role],
        );
        await connection.query('INSERT INTO admin_profiles (admin_id) VALUES (?)', [result.insertId]);
        await connection.commit();
        return result.insertId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

// Serialize changes to both accounts so simultaneous demotions cannot remove all super admins.
async function manage<T>(actorId: number, id: number, change: (connection: PoolConnection) => Promise<T>) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [rows] = await connection.query<RowDataPacket[]>(
            'SELECT id, role FROM admins WHERE id IN (?, ?) ORDER BY id FOR UPDATE', [actorId, id],
        );
        if (!rows.some((row) => row.id === actorId && row.role === 'super_admin')) {
            await connection.rollback();
            return 'forbidden' as const;
        }
        if (!rows.some((row) => row.id === id)) {
            await connection.rollback();
            return null;
        }
        const result = await change(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export function update(actorId: number, id: number, changes: Partial<AdminFields>) {
    return manage(actorId, id, async (connection) => {
        const previous = await find(id, connection);
        const emailChanged = changes.email !== undefined && previous?.email.toLowerCase() !== changes.email;
        await connection.query('UPDATE admins SET ? WHERE id = ?', [changes, id]);
        if (emailChanged) {
            await connection.query(
                `INSERT INTO admin_profiles (admin_id) VALUES (?)
                 ON DUPLICATE KEY UPDATE verification_required = 1, email_verified_at = NULL,
                     code_hash = NULL, code_sent_at = NULL, failed_attempts = 0`, [id],
            );
        }
        if (changes.email !== undefined || changes.password_hash) {
            await connection.query('DELETE FROM password_reset_tokens WHERE admin_id = ?', [id]);
        }
        if (changes.password_hash || emailChanged) {
            await connection.query('DELETE FROM auth_tokens WHERE admin_id = ?', [id]);
        }
        return find(id, connection);
    });
}

export function remove(actorId: number, id: number) {
    return manage(actorId, id, async (connection) => {
        const [result] = await connection.query<ResultSetHeader>('DELETE FROM admins WHERE id = ?', [id]);
        return result.affectedRows > 0;
    });
}
