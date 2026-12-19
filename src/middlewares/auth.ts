import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.js';
import { jwtSecret } from '../constants/jwt.js';
import { errorResponse } from '../utils/http.js';

export interface AuthRequest extends Request {
    admin?: { id: number; email: string; role: string };
}

// Only the restricted account routes may use an unverified session.
export function authorizeSession(req: AuthRequest, res: Response, next: NextFunction) {
    return authenticate(req, res, next, true);
}

export function authorize(req: AuthRequest, res: Response, next: NextFunction) {
    return authenticate(req, res, next, false);
}

async function authenticate(req: AuthRequest, res: Response, next: NextFunction, allowPending: boolean) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return errorResponse(res, 'Authorization token is missing', 401);
    }

    const token = authHeader.slice(7);

    try {
        const payload = jwt.verify(token, jwtSecret) as { adminId: number };
        const [rows] = await db.query(
            `SELECT a.id, a.email, a.role, COALESCE(p.verification_required, 1) AS pending FROM admins a
             LEFT JOIN admin_profiles p ON p.admin_id = a.id
             JOIN auth_tokens t ON t.admin_id = a.id
             WHERE a.id = ? AND t.token = ? AND t.expires_at > CURRENT_TIMESTAMP`,
            [payload.adminId, token],
        );
        const admins = rows as Array<{ id: number; email: string; role: string; pending: number }>;
        const admin = admins[0];

        if (!admin) {
            return errorResponse(res, 'Invalid token', 401);
        }

        if (admin.pending && !allowPending) {
            return errorResponse(res, 'Verify your email to use the workspace.', 403);
        }

        req.admin = { id: admin.id, email: admin.email, role: admin.role };
        return next();
    } catch (error) {
        return errorResponse(res, 'Invalid or expired token', 401);
    }
}
