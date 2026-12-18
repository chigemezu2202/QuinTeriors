import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../../config/db.js';
import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';
import { buildSortClause } from '../../utils/sorting.js';

interface Fields {
    service_id: number;
    name: string;
    description: string | null;
    image_url: string | null;
}

interface ServiceItem extends Fields {
    id: number;
    service_name: string;
    created_at: string;
    updated_at: string;
}

const table = 'service_items i JOIN services s ON s.id = i.service_id';
const select = `i.id AS id, i.name AS name, i.service_id, s.name AS service_name,
    i.description, i.image_url, i.created_at AS created_at, i.updated_at`;

export function list(options: PaginationParams & {
    serviceId: number | undefined;
    search: string | undefined;
    sortField: string | undefined;
    sortOrder: string | undefined;
}) {
    const { page, limit, serviceId, search, sortField, sortOrder } = options;
    const filters = ['i.deleted_at IS NULL'];
    const values: Array<string | number> = [];

    if (serviceId) {
        filters.push('i.service_id = ?');
        values.push(serviceId);
    }
    if (search) {
        filters.push('(i.name LIKE ? OR i.description LIKE ?)');
        values.push(`%${search}%`, `%${search}%`);
    }

    return paginate<ServiceItem>({
        table, select, page, limit, values,
        whereClause: `WHERE ${filters.join(' AND ')}`,
        orderBy: buildSortClause(sortField, sortOrder, ['name', 'service_name', 'created_at'], 'created_at'),
    });
}

export async function find(id: number) {
    const [rows] = await db.query<(ServiceItem & RowDataPacket)[]>(
        `SELECT ${select} FROM ${table} WHERE i.id = ? AND i.deleted_at IS NULL`, [id],
    );
    return rows[0] ?? null;
}

export async function insert(item: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        'INSERT INTO service_items (service_id, name, description, image_url) VALUES (?, ?, ?, ?)',
        [item.service_id, item.name, item.description, item.image_url],
    );
    return result.insertId;
}

export async function update(id: number, item: Fields) {
    const [result] = await db.query<ResultSetHeader>(
        `UPDATE service_items SET service_id = ?, name = ?, description = ?, image_url = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [item.service_id, item.name, item.description, item.image_url, id],
    );
    return result.affectedRows > 0;
}

export async function remove(id: number) {
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE service_items SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL', [id],
    );
    return result.affectedRows > 0;
}
