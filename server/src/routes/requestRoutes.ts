import { Router } from 'express';
import {
  createRequest,
  deleteRequest,
  getRequest,
  listRequests,
  updateRequestStatus,
} from '../controllers/requestController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { requestCreateSchema, requestStatusSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', listRequests);
router.get('/:id', getRequest);
router.post('/', requireRole('tenant'), validateBody(requestCreateSchema), createRequest);
router.patch('/:id/status', requireRole('owner'), validateBody(requestStatusSchema), updateRequestStatus);
router.delete('/:id', requireRole('tenant'), deleteRequest);

export default router;
