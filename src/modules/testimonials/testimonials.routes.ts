import { Router } from 'express';
import { authorize } from '../../middlewares/auth.js';
import { validateSchema } from '../../middlewares/validate.js';
import { paginatedListSchema } from '../../utils/pagination.js';
import { getTestimonialsController, testimonialsPlaceholderController } from './testimonials.controller.js';

const router = Router();

router.get('/', authorize, validateSchema(paginatedListSchema), getTestimonialsController);
router.post('/', testimonialsPlaceholderController);

export default router;
