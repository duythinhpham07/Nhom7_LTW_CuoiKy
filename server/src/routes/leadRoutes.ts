import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createLead, deleteLead, listLeads, updateLead } from '../controllers/leadController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { leadCreateSchema, leadStatusSchema } from '../validators/schemas.js';

const router = Router();

const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: { message: 'Bạn đã gửi quá nhiều lần, vui lòng thử lại sau' },
});

router.post('/', leadLimiter, validateBody(leadCreateSchema), createLead);
router.get('/', requireAuth, requireRole('owner'), listLeads);
router.patch('/:id', requireAuth, requireRole('owner'), validateBody(leadStatusSchema), updateLead);
router.delete('/:id', requireAuth, requireRole('owner'), deleteLead);

export default router;
