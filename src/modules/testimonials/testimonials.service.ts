import { z } from 'zod';
import * as repo from './testimonials.repository.js';

export const testimonialSchema = z.object({
    name: z.string().trim().min(1).max(255),
    message: z.string().trim().min(1).refine(
        (value) => Buffer.byteLength(value, 'utf8') <= 65535,
        'Message is too long.',
    ),
    rating: z.number().int().min(1).max(5).nullish(),
    is_featured: z.boolean().optional(),
});

type Input = z.infer<typeof testimonialSchema>;

// The validation middleware leaves the original request body in place.
function fields(input: Input) {
    return {
        name: input.name.trim(),
        message: input.message.trim(),
        rating: input.rating ?? null,
        is_featured: input.is_featured ? 1 : 0,
    };
}

export const getTestimonials = repo.findTestimonials;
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
