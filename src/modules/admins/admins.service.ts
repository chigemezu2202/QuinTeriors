import bcrypt from 'bcrypt';
import { z } from 'zod';
import * as repo from './admins.repository.js';

export const roleSchema = z.enum(['editor', 'super_admin']);
export const createSchema = z.object({
    email: z.string().trim().email().max(255),
    password: z.string().min(8).refine(
        (password) => Buffer.byteLength(password, 'utf8') <= 72, 'Password must be 72 bytes or fewer.',
    ),
    role: roleSchema.optional(),
}).strict();
export const updateSchema = createSchema.partial().refine(
    (input) => Object.keys(input).length > 0, 'Supply at least one account field.',
);

export const list = repo.list;
export const find = repo.find;
export const remove = repo.remove;

export async function registerAdmin(data: z.infer<typeof createSchema>) {
    const email = data.email.trim().toLowerCase();
    const role = data.role ?? 'editor';
    const password_hash = await bcrypt.hash(data.password, 12);
    const id = await repo.insertAdmin({ email, password_hash, role });
    return { id, email, role };
}

export async function update(actorId: number, id: number, data: z.infer<typeof updateSchema>) {
    const changes: Partial<repo.AdminFields> = {};
    if (data.email !== undefined) changes.email = data.email.trim().toLowerCase();
    if (data.role !== undefined) changes.role = data.role;
    if (data.password !== undefined) changes.password_hash = await bcrypt.hash(data.password, 12);
    return repo.update(actorId, id, changes);
}
