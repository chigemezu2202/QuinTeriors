import { z } from 'zod';
import * as repo from './portfolio.repository.js';

const text = z.string().trim().refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 65535,
    'Text is too long.',
);

const image = text.refine((value) => {
    if (!value || /^\/uploads\/[\w-]+\.[a-z0-9]+$/i.test(value)) return true;
    try {
        const url = new URL(value);
        return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
    } catch {
        return false;
    }
}, 'Use an uploaded image or an HTTP or HTTPS image URL.');

export const projectSchema = z.object({
    title: z.string().trim().min(1).max(255),
    category: z.string().trim().max(100).nullish(),
    description: text.nullish(),
    before_image: image.nullish(),
    after_image: image.nullish(),
    is_featured: z.boolean().optional(),
});

type Input = z.infer<typeof projectSchema>;

// The validation middleware validates without applying Zod transformations.
function fields(input: Input) {
    return {
        title: input.title.trim(),
        category: input.category?.trim() || null,
        description: input.description?.trim() || null,
        before_image: input.before_image?.trim() || null,
        after_image: input.after_image?.trim() || null,
        is_featured: input.is_featured ? 1 : 0,
    };
}

export async function getPortfolio(options: repo.PortfolioOptions & { includeCategories?: boolean }) {
    const projects = await repo.findPortfolio(options);
    if (!options.includeCategories) return projects;
    return { ...projects, categories: await repo.listCategories() };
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
