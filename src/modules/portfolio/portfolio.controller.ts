import type { Request, Response } from 'express';
import { errorResponse, successResponse } from '../../utils/http.js';
import { parsePagination } from '../../utils/pagination.js';
import { getPortfolio } from './portfolio.service.js';

export async function getPortfolioController(req: Request, res: Response) {
    try {
        const result = await getPortfolio(parsePagination(req.query));
        return successResponse(res, result);
    } catch {
        return errorResponse(res, 'Unable to load portfolio', 500);
    }
}

export async function portfolioPlaceholderController(_req: Request, res: Response) {
    return res.status(501).json({ success: false, error: 'Portfolio module not implemented yet' });
}
