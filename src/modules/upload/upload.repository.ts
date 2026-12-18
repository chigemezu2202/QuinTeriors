import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

export interface UploadRecord {
    id: number;
    file_name: string | null;
    file_url: string | null;
    file_type: string | null;
    uploaded_by: number | null;
    uploader_email: string | null;
    created_at: string;
    updated_at: string;
}

const select = `id, file_name, file_url, file_type, uploaded_by, created_at, updated_at,
    (SELECT email FROM admins WHERE admins.id = uploads.uploaded_by) AS uploader_email`;

export interface UploadOptions extends PaginationParams {
    search?: string | undefined;
    file_type?: string | undefined;
    sortField?: string | undefined;
    sortOrder?: string | undefined;
}

export function findUploads(options: UploadOptions) {
    const { page, limit, search, file_type, sortField, sortOrder } = options;
    const filters = ['deleted_at IS NULL'];
    const values: Array<string | number> = [];

    if (search) {
        const pattern = `%${search.replace(/[!%_]/g, '!$&')}%`;
        filters.push("(file_name LIKE ? ESCAPE '!' OR file_type LIKE ? ESCAPE '!')");
        values.push(pattern, pattern);
    }
    if (file_type) {
        filters.push('file_type = ?');
        values.push(file_type);
    }
    return paginate<UploadRecord>({
        table: 'uploads',
        select, page, limit, values,
        whereClause: `WHERE ${filters.join(' AND ')}`,
        orderBy: buildSortClause(sortField, sortOrder, ['file_name', 'file_type', 'uploader_email', 'created_at'], 'created_at'),
    });
}

export async function listTypes() {
    const [rows] = await db.query<(RowDataPacket & { file_type: string })[]>(
        `SELECT DISTINCT file_type FROM uploads
         WHERE deleted_at IS NULL AND file_type IS NOT NULL AND file_type <> ''
         ORDER BY file_type`,
    );
    return rows.map((row) => row.file_type);
}

export async function find(id: number) {
    const [rows] = await db.query<(UploadRecord & RowDataPacket)[]>(
        `SELECT ${select} FROM uploads WHERE id = ? AND deleted_at IS NULL`, [id],
    );
    return rows[0] ?? null;
}

export async function createUpload(data: {
    file_name: string;
    file_url: string;
    file_type: string;
    uploaded_by?: number | null;
}) {
    const [result] = await db.query(
        'INSERT INTO uploads (file_name, file_url, file_type, uploaded_by) VALUES (?, ?, ?, ?)',
        [data.file_name, data.file_url, data.file_type, data.uploaded_by],
    );
    const insertResult = result as { insertId: number };
    return insertResult.insertId;
}

export async function rename(id: number, name: string) {
    await db.query('UPDATE uploads SET file_name = ? WHERE id = ? AND deleted_at IS NULL', [name, id]);
}

// Media URLs can be referenced independently by other modules.
export async function remove(id: number) {
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE uploads SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL', [id],
    );
    return result.affectedRows > 0;
}
