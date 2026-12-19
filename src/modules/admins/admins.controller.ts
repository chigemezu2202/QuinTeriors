import type { NextFunction, Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import { issueCode } from '../auth/profile.service.js';
import * as admins from './admins.service.js';

export function requireSuperAdmin(req: AuthRequest, res: Response, next: NextFunction) {
    if (req.admin?.role !== 'super_admin') {
        return errorResponse(res, 'Only super admins can change or delete accounts.', 403);
    }
    return next();
}

export async function list(req: Request, res: Response) {
    const { search, role, sortField, sortOrder } = req.query;
    const result = await admins.list({
        ...parsePagination(req.query),
        search: typeof search === 'string' ? search.trim() : undefined,
        role: role === 'editor' || role === 'super_admin' ? role : undefined,
        sortField: typeof sortField === 'string' ? sortField : undefined,
        sortOrder: typeof sortOrder === 'string' ? sortOrder : undefined,
    });
    return successResponse(res, result);
}

export async function show(req: Request, res: Response) {
    const record = await admins.find(Number(req.params.id));
    if (!record) return errorResponse(res, 'Administrator not found.', 404);
    return successResponse(res, record);
}

export async function registerAdminController(req: AuthRequest, res: Response) {
    if (!req.admin) return errorResponse(res, 'Authentication required.', 401);
    if (req.body.role === 'super_admin' && req.admin.role !== 'super_admin') {
        return errorResponse(res, 'Only super admins can create super admin accounts.', 403);
    }
    const admin = await admins.registerAdmin(req.body);
    const delivery = await issueCode(admin.id, admin.email);
    return successResponse(res, { ...admin, verification_required: true, delivery }, 201);
}

export async function update(req: AuthRequest, res: Response) {
    if (!req.admin) return errorResponse(res, 'Authentication required.', 401);
    const id = Number(req.params.id);
    if (id === req.admin.id && req.body.role === 'editor') {
        return errorResponse(res, 'You cannot demote your own account.', 403);
    }
    if (id === req.admin.id && req.body.password !== undefined) {
        return errorResponse(res, 'Change your password from My profile.', 403);
    }
    if (id === req.admin.id && req.body.email && req.body.email.trim().toLowerCase() !== req.admin.email.toLowerCase()) {
        return errorResponse(res, 'Change your sign-in email from My profile.', 403);
    }
    const result = await admins.update(req.admin.id, id, req.body);
    if (result === 'forbidden') return errorResponse(res, 'Super admin access required.', 403);
    if (!result) return errorResponse(res, 'Administrator not found.', 404);
    if (req.body.email && result.verification_required) {
        const delivery = await issueCode(result.id, result.email);
        return successResponse(res, { ...result, delivery });
    }
    return successResponse(res, result);
}

export async function remove(req: AuthRequest, res: Response) {
    if (!req.admin) return errorResponse(res, 'Authentication required.', 401);
    const id = Number(req.params.id);
    if (id === req.admin.id) return errorResponse(res, 'You cannot delete your own account.', 403);
    const result = await admins.remove(req.admin.id, id);
    if (result === 'forbidden') return errorResponse(res, 'Super admin access required.', 403);
    if (!result) return errorResponse(res, 'Administrator not found.', 404);
    return successResponse(res, { id });
}

export function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (error instanceof Error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
        return errorResponse(res, 'An administrator with this email already exists.', 409);
    }
    return errorResponse(res, 'Unable to complete the administrator request.', 500);
}
