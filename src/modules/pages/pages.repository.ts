import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

export interface PageFields {
    title: string;
    slug: string;
    content: string | null;
    meta_title: string | null;
    meta_description: string | null;
    is_published: 0 | 1;
}

interface PageRecord extends PageFields {
    id: number;
    created_at: string;
    updated_at: string;
}

const summary = 'id, title, slug, is_published, meta_title, created_at, updated_at';

interface PageOptions extends PaginationParams {
    search?: string | undefined;
    published?: boolean | undefined;
    sortField?: string | undefined;
    sortOrder?: string | undefined;
}

export function list({ page, limit, search, published, sortField, sortOrder }: PageOptions) {
    const filters = ['deleted_at IS NULL'];
    const values: Array<string | number> = [];
    if (search) {
        const pattern = `%${search.replace(/[!%_]/g, '!$&')}%`;
        filters.push("(title LIKE ? ESCAPE '!' OR slug LIKE ? ESCAPE '!')");
        values.push(pattern, pattern);
    }
    if (published !== undefined) {
        filters.push('COALESCE(is_published, 0) = ?');
        values.push(published ? 1 : 0);
    }

    return paginate<Omit<PageRecord, 'content' | 'meta_description'>>({
        table: 'pages',
        select: summary, page, limit, values,
        whereClause: `WHERE ${filters.join(' AND ')}`,
        orderBy: buildSortClause(sortField, sortOrder, ['title', 'slug', 'is_published', 'created_at', 'updated_at'], 'updated_at'),
    });
}

export async function find(id: number) {
    const [rows] = await db.query<(PageRecord & RowDataPacket)[]>(
        `SELECT ${summary}, content, meta_description FROM pages WHERE id = ? AND deleted_at IS NULL`, [id],
    );
    return rows[0] ?? null;
}

export async function insert(record: PageFields) {
    const [result] = await db.query<ResultSetHeader>(
        `INSERT INTO pages (title, slug, content, meta_title, meta_description, is_published)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [record.title, record.slug, record.content, record.meta_title, record.meta_description, record.is_published],
    );
    return result.insertId;
}

export async function update(id: number, changes: Partial<PageFields>) {
    const keys = (['title', 'slug', 'content', 'meta_title', 'meta_description', 'is_published'] as const)
        .filter((field) => changes[field] !== undefined);
    const assignments = keys.map((field) => `${field} = ?`).join(', ');
    await db.query(
        `UPDATE pages SET ${assignments} WHERE id = ? AND deleted_at IS NULL`,
        [...keys.map((field) => changes[field]), id],
    );
}

export async function remove(id: number) {
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE pages SET deleted_at = CURRENT_TIMESTAMP, is_published = 0 WHERE id = ? AND deleted_at IS NULL', [id],
    );
    return result.affectedRows > 0;
}
