import { Router } from 'express';
import {
  createContract,
  endContract,
  getContract,
  getMyContract,
  listContracts,
  updateContract,
} from '../controllers/contractController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { contractSchema, contractUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', listContracts);
router.get('/me', requireRole('tenant'), getMyContract);
router.get('/:id', getContract);
router.post('/', requireRole('owner'), validateBody(contractSchema), createContract);
router.put('/:id', requireRole('owner'), validateBody(contractUpdateSchema), updateContract);
router.patch('/:id/end', requireRole('owner'), endContract);

export default router;
