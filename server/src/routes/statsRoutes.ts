import { Router } from 'express';
import { debtors, occupancyByProperty, overview, revenue } from '../controllers/statsController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('owner'));
router.get('/overview', overview);
router.get('/revenue', revenue);
router.get('/debtors', debtors);
router.get('/occupancy', occupancyByProperty);

export default router;
