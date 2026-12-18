import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

interface Testimonial {
    id: number;
    name: string | null;
    message: string | null;
    rating: number | null;
    is_featured: number;
    created_at: string;
    updated_at: string;
}

type Fields = Pick<Testimonial, 'name' | 'message' | 'rating' | 'is_featured'>;
const select = 'id, name, message, rating, is_featured, created_at, updated_at';

export function findTestimonials(options: PaginationParams & {
    search?: string | undefined;
    rating?: string | undefined;
    featured?: number | undefined;
    sortField?: string | undefined;
    sortOrder?: string | undefined;
}) {
    const { page, limit, search, rating, featured, sortField, sortOrder } = options;
    const filters = ['deleted_at IS NULL'];
    const values: Array<string | number> = [];

    if (search) {
        filters.push('(name LIKE ? OR message LIKE ?)');
        values.push(`%${search}%`, `%${search}%`);
    }
    if (featured !== undefined) {
        filters.push('is_featured = ?');
        values.push(featured);
    }
    if (rating === 'unrated') {
        filters.push('rating IS NULL');
    } else if (rating) {
        filters.push('rating = ?');
        values.push(Number(rating));
    }

    // Keep unrated feedback after the rated entries in either direction.
    const ratingOrder = 'rating IS NULL, rating';
    const orderBy = buildSortClause(
        sortField === 'rating' ? ratingOrder : sortField,
        sortOrder,
        ['name', ratingOrder, 'created_at', 'is_featured', 'message'],
        'created_at',
    );
    return paginate<Testimonial>({
        table: 'testimonials',
        select, page, limit, values,
        whereClause: `WHERE ${filters.join(' AND ')}`,
        orderBy,
    });
}

export async function find(id: number) {
    const [rows] = await db.query<(Testimonial & RowDataPacket)[]>(
        `SELECT ${select} FROM testimonials WHERE id = ? AND deleted_at IS NULL`, [id],
    );
    return rows[0] ?? null;
}

export async function insert(record: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        'INSERT INTO testimonials (name, message, rating, is_featured) VALUES (?, ?, ?, ?)',
        [record.name, record.message, record.rating, record.is_featured],
    );
    return result.insertId;
}

export async function update(id: number, record: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        `UPDATE testimonials SET name = ?, message = ?, rating = ?, is_featured = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [record.name, record.message, record.rating, record.is_featured, id],
    );
    return result.affectedRows > 0;
}

export async function remove(id: number) {
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE testimonials SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL', [id],
    );
    return result.affectedRows > 0;
}
