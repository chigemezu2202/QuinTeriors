import { Router } from 'express';
import { z } from 'zod';
import { authorize } from '../../middlewares/auth.js';
import { validateSchema } from '../../middlewares/validate.js';
import { paginatedListSchema } from '../../utils/pagination.js';
import * as controller from './portfolio.controller.js';
import { projectSchema } from './portfolio.service.js';

const router = Router();
const params = z.object({
    id: z.string().regex(/^[1-9]\d*$/).refine((id) => Number(id) <= 2147483647),
});
const query = paginatedListSchema.shape.query.extend({
    search: z.string().max(255).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    includeCategories: z.literal('1').optional(),
    is_featured: z.enum(['0', '1']).optional(),
    sortField: z.enum(['created_at', 'title', 'category', 'is_featured']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
});

router.use(authorize);
router.get('/', validateSchema(z.object({ query })), controller.list);
router.get('/:id', validateSchema(z.object({ params })), controller.show);
router.post('/', validateSchema(z.object({ body: projectSchema })), controller.create);
router.put('/:id', validateSchema(z.object({ params, body: projectSchema })), controller.update);
router.delete('/:id', validateSchema(z.object({ params })), controller.remove);
router.use(controller.handleError);

export default router;
