import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

interface Project {
    id: number;
    title: string | null;
    category: string | null;
    before_image: string | null;
    after_image: string | null;
    description: string | null;
    is_featured: number;
    created_at: string;
    updated_at: string;
}

type Fields = Omit<Project, 'id' | 'created_at' | 'updated_at'>;
const select = 'id, title, category, before_image, after_image, description, is_featured, created_at, updated_at';

export interface PortfolioOptions extends PaginationParams {
    search?: string | undefined;
    category?: string | undefined;
    featured?: number | undefined;
    sortField?: string | undefined;
    sortOrder?: string | undefined;
}

export function findPortfolio(options: PortfolioOptions) {
    const { page, limit, search, category, featured, sortField, sortOrder } = options;
    const filters = ['deleted_at IS NULL'];
    const values: Array<string | number> = [];

    if (search) {
        const pattern = `%${search}%`;
        filters.push('(title LIKE ? OR category LIKE ? OR description LIKE ?)');
        values.push(pattern, pattern, pattern);
    }
    if (category) {
        filters.push('category = ?');
        values.push(category);
    }
    if (featured !== undefined) {
        filters.push('is_featured = ?');
        values.push(featured);
    }
    return paginate<Project>({
        table: 'portfolio',
        select, page, limit, values,
        whereClause: `WHERE ${filters.join(' AND ')}`,
        orderBy: buildSortClause(sortField, sortOrder, ['title', 'category', 'is_featured', 'created_at'], 'created_at'),
    });
}

export async function listCategories() {
    const [rows] = await db.query<(RowDataPacket & { category: string })[]>(
        `SELECT DISTINCT category FROM portfolio
         WHERE deleted_at IS NULL AND category IS NOT NULL AND category <> ''
         ORDER BY category`,
    );
    return rows.map((row) => row.category);
}

export async function find(id: number) {
    const [rows] = await db.query<(Project & RowDataPacket)[]>(
        `SELECT ${select} FROM portfolio WHERE id = ? AND deleted_at IS NULL`, [id],
    );
    return rows[0] ?? null;
}

export async function insert(record: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        `INSERT INTO portfolio (title, category, description, before_image, after_image, is_featured)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [record.title, record.category, record.description, record.before_image, record.after_image, record.is_featured],
    );
    return result.insertId;
}

export async function update(id: number, record: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        `UPDATE portfolio SET title = ?, category = ?, description = ?, before_image = ?, after_image = ?, is_featured = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [record.title, record.category, record.description, record.before_image, record.after_image, record.is_featured, id],
    );
    return result.affectedRows > 0;
}

export async function remove(id: number) {
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE portfolio SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL', [id],
    );
    return result.affectedRows > 0;
}
