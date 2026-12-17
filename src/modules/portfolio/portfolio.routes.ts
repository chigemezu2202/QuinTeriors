import { Router } from 'express';
import { authorize } from '../../middlewares/auth.js';
import { validateSchema } from '../../middlewares/validate.js';
import { paginatedListSchema } from '../../utils/pagination.js';
import { getPortfolioController, portfolioPlaceholderController } from './portfolio.controller.js';

const router = Router();

router.get('/', authorize, validateSchema(paginatedListSchema), getPortfolioController);
router.post('/', portfolioPlaceholderController);

export default router;
