import type { NextFunction, Request, Response } from 'express';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import * as items from './service-items.service.js';

export async function list(req: Request, res: Response) {
    const { service_id, search, sortField, sortOrder } = req.query;
    const data = await items.list({
        ...parsePagination(req.query),
        serviceId: service_id ? Number(service_id) : undefined,
        search: typeof search === 'string' ? search.trim() : undefined,
        sortField: typeof sortField === 'string' ? sortField : undefined,
        sortOrder: typeof sortOrder === 'string' ? sortOrder : undefined,
    });
    return successResponse(res, data);
}

export async function show(req: Request, res: Response) {
    const item = await items.find(Number(req.params.id));
    if (!item) return errorResponse(res, 'Service item not found', 404);
    return successResponse(res, item);
}

export async function create(req: Request, res: Response) {
    const item = await items.create(req.body);
    return successResponse(res, item, 201);
}

export async function update(req: Request, res: Response) {
    const item = await items.update(Number(req.params.id), req.body);
    if (!item) return errorResponse(res, 'Service item not found', 404);
    return successResponse(res, item);
}

export async function remove(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!await items.remove(id)) return errorResponse(res, 'Service item not found', 404);
    return successResponse(res, { id });
}

export function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ER_NO_REFERENCED_ROW_2') {
        return errorResponse(res, 'body.service_id Select an existing service.', 422);
    }
    console.error('Service item request failed', error);
    return errorResponse(res, 'Unable to complete the service item request', 500);
}
