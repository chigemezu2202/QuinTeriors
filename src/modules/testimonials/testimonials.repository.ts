import { paginate } from '../../utils/paginate.js';
import type { PaginationParams } from '../../utils/pagination.js';

interface Testimonial {
    id: number;
    name: string | null;
    message: string | null;
    rating: number | null;
    is_featured: number;
    created_at: string;
}

export function findTestimonials({ page, limit }: PaginationParams) {
    return paginate<Testimonial>({
        table: 'testimonials',
        select: 'id, name, message, rating, is_featured, created_at',
        orderBy: 'ORDER BY created_at DESC, id DESC',
        page,
        limit,
    });
}
