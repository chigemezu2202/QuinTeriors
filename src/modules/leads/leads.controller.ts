import { Request, Response } from 'express';
import * as leadService from './leads.service.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import type { FindLeadsOptions } from '../../utils/find-opt.js';
import { parsePagination } from '../../utils/pagination.js';

function parseListFilter(value: unknown) {
    const filter = typeof value === 'string' ? value.trim() : '';
    return filter && filter !== 'undefined' ? filter : undefined;
}

function getListOptions(query: Request['query'], defaultSortField?: string): FindLeadsOptions {
    return {
        ...parsePagination(query),
        status: parseListFilter(query.status),
        search: parseListFilter(query.search),
        sortField: typeof query.sortField === 'string' ? query.sortField : defaultSortField,
        sortOrder: typeof query.sortOrder === 'string' && query.sortOrder.toUpperCase() === 'ASC'
            ? 'ASC'
            : 'DESC',
    };
}

export async function createLeadController(req: Request, res: Response) {
    try {
        const payload = req.body as {
            name: string;
            phone: string;
            email?: string;
            message?: string;
            service_id?: number;
        };

        const lead = await leadService.createLead({
            ...payload,
            ip_address: req.ip ?? null,
            user_agent: req.headers['user-agent'] ?? null,
        });

        return successResponse(res, lead, 201);
    } catch (error) {
        return errorResponse(res, 'Unable to create lead');
    }
}

export async function getLeadsController(req: Request, res: Response) {
    try {
        const leads = await leadService.getLeads(getListOptions(req.query));
        return successResponse(res, leads);
    } catch (error) {
        return errorResponse(res, 'Unable to fetch leads');
    }
}

export async function getLeadByIdController(req: Request, res: Response) {
    try {
        const id = Number(req.params.id);

        if (Number.isNaN(id) || id < 1) {
            return errorResponse(res, 'Invalid lead id', 400);
        }

        const lead = await leadService.getLeadById(id);

        if (!lead) {
            return errorResponse(res, 'Lead not found', 404);
        }

        return successResponse(res, lead);
    } catch (error) {
        return errorResponse(res, 'Unable to fetch lead');
    }
}

export async function updateLeadController(req: Request, res: Response) {
    try {
        const id = Number(req.params.id);

        if (Number.isNaN(id) || id < 1) {
            return errorResponse(res, 'Invalid lead id', 400);
        }

        const existingLead = await leadService.getLeadById(id);

        if (!existingLead) {
            return errorResponse(res, 'Lead not found', 404);
        }

        const payload = req.body as {
            name?: string;
            phone?: string;
            email?: string;
            message?: string;
            service_id?: number;
            status?: 'new' | 'contacted' | 'closed';
        };

        const updated = await leadService.updateLead(id, payload);

        if (!updated) {
            return errorResponse(res, 'No changes provided', 400);
        }

        const updatedLead = await leadService.getLeadById(id);

        return successResponse(res, updatedLead);
    } catch (error) {
        return errorResponse(res, 'Unable to update lead');
    }
}

export async function deleteLeadController(req: Request, res: Response) {
    try {
        const id = Number(req.params.id);

        if (Number.isNaN(id) || id < 1) {
            return errorResponse(res, 'Invalid lead id', 400);
        }

        const deleted = await leadService.deleteLead(id);

        if (!deleted) {
            return errorResponse(res, 'Lead not found', 404);
        }

        return successResponse(res, {
            message: 'Lead deleted successfully',
        });
    } catch (error) {
        return errorResponse(res, 'Unable to delete lead');
    }
}

export async function getDeletedLeadsController(req: Request, res: Response) {
    try {
        const leads = await leadService.getDeletedLeads(getListOptions(req.query, 'deleted_at'));
        return successResponse(res, leads);
    } catch (error) {
        return errorResponse(res, 'Unable to fetch deleted leads');
    }
}

// Add Restore Controller
export async function restoreLeadController(
    req: Request,
    res: Response,
) {
    try {
        const id = Number(req.params.id);

        if (Number.isNaN(id) || id < 1) {
            return errorResponse(
                res,
                'Invalid lead id',
                400,
            );
        }

        const restored =
            await leadService.restoreLead(id);

        if (!restored) {
            return errorResponse(
                res,
                'Lead not found',
                404,
            );
        }

        return successResponse(res, {
            message:
                'Lead restored successfully',
        });
    } catch (error) {
        return errorResponse(
            res,
            'Unable to restore lead',
        );
    }
}