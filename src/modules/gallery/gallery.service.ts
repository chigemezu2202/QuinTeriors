import { z } from 'zod';
import * as repo from './gallery.repository.js';

const image = z.string().trim().min(1).refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 65535,
    'Image URL is too long.',
).refine((value) => {
    if (/^\/uploads\/[\w-]+\.[a-z0-9]+$/i.test(value)) return true;
    try {
        const url = new URL(value);
        return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
    } catch {
        return false;
    }
}, 'Use an uploaded image or an HTTP or HTTPS image URL.');

export const gallerySchema = z.object({
    title: z.string().trim().min(1).max(255),
    category: z.string().trim().max(100).nullish(),
    image_url: image,
});

type Input = z.infer<typeof gallerySchema>;

// The validation middleware validates without applying Zod transformations.
function fields(input: Input) {
    return {
        title: input.title.trim(),
        category: input.category?.trim() || null,
        image_url: input.image_url.trim(),
    };
}

export async function getGallery(options: repo.GalleryOptions & { includeCategories?: boolean }) {
    const images = await repo.findGallery(options);
    if (!options.includeCategories) return images;
    return { ...images, categories: await repo.listCategories() };
}

export const find = repo.find;
export const remove = repo.remove;

export async function create(input: Input) {
    const id = await repo.insert(fields(input));
    return repo.find(id);
}

export async function update(id: number, input: Input) {
    if (!await repo.update(id, fields(input))) return null;
    return repo.find(id);
}
