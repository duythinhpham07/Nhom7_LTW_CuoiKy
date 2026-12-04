import { Router } from 'express';
import { createTenant, listTenants, lookupTenant } from '../controllers/tenantController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { tenantCreateSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('owner'));
router.get('/', listTenants);
router.get('/lookup', lookupTenant);
router.post('/', validateBody(tenantCreateSchema), createTenant);

export default router;
