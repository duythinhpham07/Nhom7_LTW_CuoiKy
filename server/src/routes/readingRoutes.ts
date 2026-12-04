import { Router } from 'express';
import { getSheet, saveBulk } from '../controllers/readingController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { readingBulkSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('owner'));
router.get('/', getSheet);
router.post('/bulk', validateBody(readingBulkSchema), saveBulk);

export default router;
