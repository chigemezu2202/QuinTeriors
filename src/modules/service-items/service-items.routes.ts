import { Router } from 'express';
import { z } from 'zod';
import { authorize } from '../../middlewares/auth.js';
import { validateSchema } from '../../middlewares/validate.js';
import { paginatedListSchema } from '../../utils/pagination.js';
import * as items from './service-items.controller.js';
import { serviceItemSchema } from './service-items.service.js';

const router = Router();
const positiveId = z.string().regex(/^[1-9]\d*$/).refine((id) => Number(id) <= 2147483647);
const params = z.object({ id: positiveId });
const listSchema = z.object({
    query: paginatedListSchema.shape.query.extend({
        service_id: positiveId.optional(),
        search: z.string().max(255).optional(),
        sortField: z.enum(['name', 'service_name', 'created_at']).optional(),
        sortOrder: z.enum(['asc', 'desc']).optional(),
    }),
});

router.use(authorize);
router.get('/', validateSchema(listSchema), items.list);
router.get('/:id', validateSchema(z.object({ params })), items.show);
router.post('/', validateSchema(z.object({ body: serviceItemSchema })), items.create);
router.put('/:id', validateSchema(z.object({ params, body: serviceItemSchema })), items.update);
router.delete('/:id', validateSchema(z.object({ params })), items.remove);
router.use(items.handleError);

export default router;
