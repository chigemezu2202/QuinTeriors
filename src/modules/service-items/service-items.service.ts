import { z } from 'zod';
import * as repo from './service-items.repository.js';

const fitsText = (value: string) => Buffer.byteLength(value, 'utf8') <= 65535;

export const serviceItemSchema = z.object({
    service_id: z.number().int().positive().max(2147483647),
    name: z.string().trim().min(1).max(255),
    description: z.string().trim().refine(fitsText, 'Description is too long.').nullish(),
    image_url: z.string().trim().url().regex(/^https?:\/\//i).refine(fitsText, 'URL is too long.').nullish(),
});

type Input = z.infer<typeof serviceItemSchema>;

// validateSchema checks the request but leaves the original body in place.
function fields(input: Input) {
    return {
        service_id: input.service_id,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        image_url: input.image_url?.trim() || null,
    };
}

export const list = repo.list;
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
