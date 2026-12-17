import type { Request, Response } from 'express';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import { getTestimonials } from './testimonials.service.js';

export async function getTestimonialsController(req: Request, res: Response) {
    try {
        const result = await getTestimonials(parsePagination(req.query));
        return successResponse(res, result);
    } catch {
        return errorResponse(res, 'Unable to load testimonials', 500);
    }
}

export async function testimonialsPlaceholderController(_req: Request, res: Response) {
    return res.status(501).json({ success: false, error: 'Testimonials module not implemented yet' });
}
