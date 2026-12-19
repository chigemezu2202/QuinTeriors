import { Router } from 'express';
import { z } from 'zod';
import { authorize } from '../../middlewares/auth.js';
import { validateSchema } from '../../middlewares/validate.js';
import { paginatedListSchema } from '../../utils/pagination.js';
import * as admins from './admins.controller.js';
import { createSchema, updateSchema, roleSchema } from './admins.service.js';

const router = Router();
const params = z.object({
    id: z.string().regex(/^[1-9]\d*$/).refine((id) => Number(id) <= 2147483647),
});
const query = paginatedListSchema.shape.query.extend({
    search: z.string().max(255).optional(),
    role: roleSchema.optional(),
    sortField: z.enum(['created_at', 'email', 'role', 'last_login']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
});

router.use(authorize);
router.get('/', validateSchema(z.object({ query })), admins.list);
router.get('/:id', validateSchema(z.object({ params })), admins.show);
router.post('/', validateSchema(z.object({ body: createSchema })), admins.registerAdminController);
router.put('/:id', admins.requireSuperAdmin, validateSchema(z.object({ params, body: updateSchema })), admins.update);
router.delete('/:id', admins.requireSuperAdmin, validateSchema(z.object({ params })), admins.remove);
router.use(admins.handleError);

export default router;
