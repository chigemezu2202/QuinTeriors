import type { NextFunction, Request, Response } from 'express';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import * as pages from './pages.service.js';

export async function list(req: Request, res: Response) {
    const { search, is_published, sortField, sortOrder } = req.query;
    const result = await pages.list({
        ...parsePagination(req.query),
        search: typeof search === 'string' ? search.trim() : undefined,
        published: is_published === undefined ? undefined : is_published === '1',
        sortField: typeof sortField === 'string' ? sortField : undefined,
        sortOrder: typeof sortOrder === 'string' ? sortOrder : undefined,
    });
    return successResponse(res, result);
}

export async function show(req: Request, res: Response) {
    const record = await pages.find(Number(req.params.id));
    if (!record) return errorResponse(res, 'Page not found', 404);
    return successResponse(res, record);
}

export async function create(req: Request, res: Response) {
    const record = await pages.create(req.body);
    return successResponse(res, record, 201);
}

export async function update(req: Request, res: Response) {
    const record = await pages.update(Number(req.params.id), req.body);
    if (!record) return errorResponse(res, 'Page not found', 404);
    return successResponse(res, record);
}

export async function remove(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!await pages.remove(id)) return errorResponse(res, 'Page not found', 404);
    return successResponse(res, { id });
}

export function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (error instanceof Error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
        return errorResponse(res, 'This slug is already in use. Choose a different slug.', 409);
    }
    console.error('Pages request failed', error);
    return errorResponse(res, 'Unable to complete the pages request', 500);
}
