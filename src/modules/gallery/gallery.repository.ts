import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

interface GalleryImage {
    id: number;
    title: string | null;
    category: string | null;
    image_url: string | null;
    created_at: string;
    updated_at: string;
}

type Fields = Omit<GalleryImage, 'id' | 'created_at' | 'updated_at'>;
const select = 'id, title, category, image_url, created_at, updated_at';

export interface GalleryOptions extends PaginationParams {
    search?: string | undefined;
    category?: string | undefined;
    sortField?: string | undefined;
    sortOrder?: string | undefined;
}

export function findGallery(options: GalleryOptions) {
    const { page, limit, search, category, sortField, sortOrder } = options;
    const filters = ['deleted_at IS NULL'];
    const values: Array<string | number> = [];

    if (search) {
        const pattern = `%${search.replace(/[!%_]/g, '!$&')}%`;
        filters.push("(title LIKE ? ESCAPE '!' OR category LIKE ? ESCAPE '!')");
        values.push(pattern, pattern);
    }
    if (category) {
        filters.push('category = ?');
        values.push(category);
    }
    return paginate<GalleryImage>({
        table: 'gallery',
        select, page, limit, values,
        whereClause: `WHERE ${filters.join(' AND ')}`,
        orderBy: buildSortClause(sortField, sortOrder, ['title', 'category', 'image_url', 'created_at'], 'created_at'),
    });
}

export async function listCategories() {
    const [rows] = await db.query<(RowDataPacket & { category: string })[]>(
        `SELECT DISTINCT category FROM gallery
         WHERE deleted_at IS NULL AND category IS NOT NULL AND category <> ''
         ORDER BY category`,
    );
    return rows.map((row) => row.category);
}

export async function find(id: number) {
    const [rows] = await db.query<(GalleryImage & RowDataPacket)[]>(
        `SELECT ${select} FROM gallery WHERE id = ? AND deleted_at IS NULL`, [id],
    );
    return rows[0] ?? null;
}

export async function insert(record: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        `INSERT INTO gallery (title, category, image_url)
         VALUES (?, ?, ?)`,
        [record.title, record.category, record.image_url],
    );
    return result.insertId;
}

export async function update(id: number, record: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        `UPDATE gallery SET title = ?, category = ?, image_url = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [record.title, record.category, record.image_url, id],
    );
    return result.affectedRows > 0;
}

export async function remove(id: number) {
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE gallery SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL', [id],
    );
    return result.affectedRows > 0;
}
