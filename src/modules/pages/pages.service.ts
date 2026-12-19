import { z } from 'zod';
import * as repo from './pages.repository.js';

export const pageSchema = z.object({
    title: z.string().trim().min(1, 'Enter a page title.').max(255),
    slug: z.string().trim().max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens.'),
    content: z.string().nullish(),
    meta_title: z.string().trim().max(255).nullish(),
    meta_description: z.string().trim().refine(
        (value) => Buffer.byteLength(value, 'utf8') <= 65535, 'Meta description is too long.',
    ).nullish(),
    is_published: z.boolean().optional(),
}).strict();

export const updateSchema = pageSchema.partial().refine(
    (input) => Object.keys(input).length > 0, 'Supply at least one page field.',
);

type Input = z.infer<typeof pageSchema>;

export const list = repo.list;
export const find = repo.find;
export const remove = repo.remove;

export async function create(input: Input) {
    const id = await repo.insert({
        title: input.title.trim(),
        slug: input.slug.trim(),
        content: input.content || null,
        meta_title: input.meta_title?.trim() || null,
        meta_description: input.meta_description?.trim() || null,
        is_published: input.is_published ? 1 : 0,
    });
    return repo.find(id);
}

export async function update(id: number, input: Partial<Input>) {
    const changes: Partial<repo.PageFields> = {};
    if (input.title !== undefined) changes.title = input.title.trim();
    if (input.slug !== undefined) changes.slug = input.slug.trim();
    if (input.content !== undefined) changes.content = input.content || null;
    if (input.meta_title !== undefined) changes.meta_title = input.meta_title?.trim() || null;
    if (input.meta_description !== undefined) changes.meta_description = input.meta_description?.trim() || null;
    if (input.is_published !== undefined) changes.is_published = input.is_published ? 1 : 0;
    await repo.update(id, changes);
    return repo.find(id);
}
