import { Router } from 'express';
import { errorResponse, successResponse } from '../utils/http.js';
import { paginate } from '../utils/paginate.js';
import { paginatedListSchema } from '../utils/pagination.js';

// Public projections are explicit. Never mount the management routers here.
const collections = [
    {
        path: '/service-items', table: 'service_items',
        select: 'id, service_id, name, description, image_url',
    },
    {
        path: '/portfolio', table: 'portfolio',
        select: 'id, title, category, before_image, after_image, description, is_featured',
    },
    {
        path: '/gallery', table: 'gallery',
        select: 'id, title, image_url, category',
    },
    {
        path: '/testimonials', table: 'testimonials',
        select: 'id, name, message, rating, is_featured',
    },
    {
        path: '/pages', table: 'pages',
        select: 'id, title, slug, content, meta_title, meta_description',
    },
];

const router = Router();
for (const { path, table, select } of collections) {
    router.get(path, async (req, res) => {
        const parsed = paginatedListSchema.safeParse({ query: req.query });
        if (!parsed.success) return errorResponse(res, 'Invalid pagination');
        const { page = 1, limit = 10 } = parsed.data.query;
        if (!Number.isSafeInteger(page * limit)) return errorResponse(res, 'Invalid page');
        const data = await paginate({
            table, select, page, limit,
            whereClause: table === 'pages'
                ? 'WHERE deleted_at IS NULL AND is_published = 1'
                : 'WHERE deleted_at IS NULL',
            orderBy: 'ORDER BY created_at DESC, id DESC',
        });
        return successResponse(res, data);
    });
}

export default router;
