import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import * as uploads from './upload.service.js';
import { parsePagination } from '../../utils/pagination.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import type { AuthRequest } from '../../middlewares/auth.js';

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, 'uploads/'); // Ensure this directory exists
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (_req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(null, false);
        }
    },
});

export async function uploadImageController(req: AuthRequest, res: Response) {
    try {
        if (!req.file) {
            return errorResponse(res, 'Choose an image file', 400);
        }

        const fileUrl = `/uploads/${req.file.filename}`;
        const uploadData = await uploads.createUpload({
            file_name: req.file.originalname,
            file_url: fileUrl,
            file_type: req.file.mimetype,
            uploaded_by: req.admin?.id ?? null,
        });

        return successResponse(res, uploadData, 201);
    } catch (error) {
        return errorResponse(res, 'Unable to upload image', 500);
    }
}

export { upload };

export async function list(req: Request, res: Response) {
    const { search, file_type, includeTypes, sortField, sortOrder } = req.query;
    const result = await uploads.list({
        ...parsePagination(req.query),
        search: typeof search === 'string' ? search.trim() : undefined,
        file_type: typeof file_type === 'string' ? file_type.trim() : undefined,
        includeTypes: includeTypes === '1',
        sortField: typeof sortField === 'string' ? sortField : undefined,
        sortOrder: typeof sortOrder === 'string' ? sortOrder : undefined,
    });
    return successResponse(res, result);
}

export async function show(req: Request, res: Response) {
    const record = await uploads.find(Number(req.params.id));
    if (!record) return errorResponse(res, 'File not found', 404);
    return successResponse(res, record);
}

export async function rename(req: Request, res: Response) {
    const record = await uploads.rename(Number(req.params.id), req.body.file_name);
    if (!record) return errorResponse(res, 'File not found', 404);
    if (record === 'extension_changed') return errorResponse(res, 'Keep the original file extension', 422);
    return successResponse(res, record);
}

export async function remove(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!await uploads.remove(id)) return errorResponse(res, 'File not found', 404);
    return successResponse(res, { id });
}

export function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') return errorResponse(res, 'Choose an image up to 5 MB', 413);
        return errorResponse(res, 'Send one file in the image field', 400);
    }
    console.error('Media library request failed', error);
    return errorResponse(res, 'Unable to complete the media request', 500);
}
