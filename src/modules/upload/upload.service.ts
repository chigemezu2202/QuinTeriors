import path from 'path';
import { z } from 'zod';
import * as repo from './upload.repository.js';

export async function createUpload(data: {
    file_name: string;
    file_url: string;
    file_type: string;
    uploaded_by?: number | null;
}) {
    const id = await repo.createUpload(data);
    return { id, ...data };
}

export const renameSchema = z.object({
    file_name: z.string().trim().min(1).max(255)
        .refine((name) => !/[\\/]/.test(name) && !/^\.+$/.test(name) && !/\p{Cc}/u.test(name), 'Enter a file name without a path.'),
}).strict();

export async function list(options: repo.UploadOptions & { includeTypes?: boolean }) {
    const files = await repo.findUploads(options);
    if (!options.includeTypes) return files;
    return { ...files, types: await repo.listTypes() };
}

export const find = repo.find;
export const remove = repo.remove;

export async function rename(id: number, name: string) {
    const file = await repo.find(id);
    if (!file) return null;
    const next = name.trim();
    const extension = path.extname(file.file_name || '');
    if (extension && extension.toLowerCase() !== path.extname(next).toLowerCase()) return 'extension_changed';
    if (file.file_name === next) return file;
    await repo.rename(id, next);
    return repo.find(id);
}
