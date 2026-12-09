import { Router } from 'express';
import {
    createLeadController,
    getLeadsController,
    getLeadByIdController,
    updateLeadController,
    deleteLeadController,
    getDeletedLeadsController,
    restoreLeadController,
} from './leads.controller.js';
import { authorize } from '../../middlewares/auth.js';
import { leadsRateLimiter } from '../../middlewares/rateLimit.js';
import { validateSchema } from '../../middlewares/validate.js';
import { z } from 'zod';

const router = Router();

const createLeadSchema = z.object({
    body: z.object({
        name: z.string().min(1),
        phone: z.string().min(7),
        email: z.string().email().optional(),
        message: z.string().optional(),
        service_id: z.number().int().positive().optional(),
    }),
});

const updateLeadSchema = z.object({
    body: z.object({
        name: z.string().min(1).optional(),
        phone: z.string().min(7).optional(),
        email: z.string().email().optional(),
        message: z.string().optional(),
        service_id: z.number().int().positive().optional(),
        status: z.enum(['new', 'contacted', 'closed']).optional(),
    }),
    params: z.object({
        id: z.string().regex(/^[0-9]+$/),
    }),
});

router.post('/', leadsRateLimiter, validateSchema(createLeadSchema), createLeadController);

router.get('/trash', authorize, getDeletedLeadsController);
router.get('/', authorize, getLeadsController);
router.get('/:id', authorize, getLeadByIdController);
router.patch('/:id', authorize, validateSchema(updateLeadSchema), updateLeadController);
router.patch('/:id/restore', authorize, restoreLeadController);
router.delete('/:id', authorize, deleteLeadController);

export default router;