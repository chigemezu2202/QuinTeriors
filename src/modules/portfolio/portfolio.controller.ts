import type { NextFunction, Request, Response } from 'express';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import * as portfolio from './portfolio.service.js';

export async function list(req: Request, res: Response) {
    const { search, category, includeCategories, is_featured, sortField, sortOrder } = req.query;
    const result = await portfolio.getPortfolio({
        ...parsePagination(req.query),
        search: typeof search === 'string' ? search.trim() : undefined,
        category: typeof category === 'string' ? category.trim() : undefined,
        includeCategories: includeCategories === '1',
        featured: typeof is_featured === 'string' ? Number(is_featured) : undefined,
        sortField: typeof sortField === 'string' ? sortField : undefined,
        sortOrder: typeof sortOrder === 'string' ? sortOrder : undefined,
    });
    return successResponse(res, result);
}

export async function show(req: Request, res: Response) {
    const record = await portfolio.find(Number(req.params.id));
    if (!record) return errorResponse(res, 'Project not found', 404);
    return successResponse(res, record);
}

export async function create(req: Request, res: Response) {
    const record = await portfolio.create(req.body);
    return successResponse(res, record, 201);
}

export async function update(req: Request, res: Response) {
    const record = await portfolio.update(Number(req.params.id), req.body);
    if (!record) return errorResponse(res, 'Project not found', 404);
    return successResponse(res, record);
}

export async function remove(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!await portfolio.remove(id)) return errorResponse(res, 'Project not found', 404);
    return successResponse(res, { id });
}

export function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    console.error('Testimonial request failed', error);
    return errorResponse(res, 'Unable to complete the project request', 500);
}
