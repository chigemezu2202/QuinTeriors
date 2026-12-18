import type { NextFunction, Request, Response } from 'express';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import * as testimonials from './testimonials.service.js';

export async function list(req: Request, res: Response) {
    const { search, rating, is_featured, sortField, sortOrder } = req.query;
    const result = await testimonials.getTestimonials({
        ...parsePagination(req.query),
        search: typeof search === 'string' ? search.trim() : undefined,
        rating: typeof rating === 'string' ? rating : undefined,
        featured: typeof is_featured === 'string' ? Number(is_featured) : undefined,
        sortField: typeof sortField === 'string' ? sortField : undefined,
        sortOrder: typeof sortOrder === 'string' ? sortOrder : undefined,
    });
    return successResponse(res, result);
}

export async function show(req: Request, res: Response) {
    const record = await testimonials.find(Number(req.params.id));
    if (!record) return errorResponse(res, 'Testimonial not found', 404);
    return successResponse(res, record);
}

export async function create(req: Request, res: Response) {
    const record = await testimonials.create(req.body);
    return successResponse(res, record, 201);
}

export async function update(req: Request, res: Response) {
    const record = await testimonials.update(Number(req.params.id), req.body);
    if (!record) return errorResponse(res, 'Testimonial not found', 404);
    return successResponse(res, record);
}

export async function remove(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!await testimonials.remove(id)) return errorResponse(res, 'Testimonial not found', 404);
    return successResponse(res, { id });
}

export function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    console.error('Testimonial request failed', error);
    return errorResponse(res, 'Unable to complete the testimonial request', 500);
}
