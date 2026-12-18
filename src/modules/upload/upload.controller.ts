import 'dotenv/config';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import * as uploads from './upload.service.js';
import { parsePagination } from '../../utils/pagination.js';
import { errorResponse, successResponse } from '../../utils/http.js';
import type { AuthRequest } from '../../middlewares/auth.js';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    api_key: process.env.CLOUDINARY_API_KEY ?? '',
    api_secret: process.env.CLOUDINARY_API_SECRET ?? '',
});

// Store file in memory instead of disk so Vercel doesn't crash
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 4 * 1024 * 1024 }, // 4MB limit (safely under Vercel's 4.5MB limit)
    fileFilter: (_req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(null, false);
        }
    },
});

function uploadToCloudinary(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: 'quinteriors' },
            (error, result) => {
                if (error || !result) return reject(error || new Error('Cloudinary upload failed'));
                resolve(result.secure_url);
            }
        );
        stream.end(buffer);
    });
}

export async function uploadImageController(req: AuthRequest, res: Response) {
    try {
        if (!req.file) {
            return errorResponse(res, 'Choose an image file', 400);
        }

        const fileUrl = await uploadToCloudinary(req.file.buffer);

        const uploadData = await uploads.createUpload({
            file_name: req.file.originalname,
            file_url: fileUrl,
            file_type: req.file.mimetype,
            uploaded_by: req.admin?.id ?? null,
        });

        return successResponse(res, uploadData, 201);
    } catch (error) {
        console.error('Upload error:', error);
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
        if (error.code === 'LIMIT_FILE_SIZE') return errorResponse(res, 'Choose an image up to 4 MB', 413);
        return errorResponse(res, 'Send one file in the image field', 400);
    }
    console.error('Media library request failed', error);
    return errorResponse(res, 'Unable to complete the media request', 500);
}
