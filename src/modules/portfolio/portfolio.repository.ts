import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';

interface Project {
    id: number;
    title: string | null;
    category: string | null;
    before_image: string | null;
    after_image: string | null;
    description: string | null;
    is_featured: number;
    created_at: string;
}

export function findPortfolio({ page, limit }: PaginationParams) {
    return paginate<Project>({
        table: 'portfolio',
        select: 'id, title, category, before_image, after_image, description, is_featured, created_at',
        orderBy: 'ORDER BY created_at DESC, id DESC',
        page,
        limit,
    });
}
