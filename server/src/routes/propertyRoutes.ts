import { Router } from 'express';
import {
  createProperty,
  deleteProperty,
  getProperty,
  listProperties,
  updateProperty,
} from '../controllers/propertyController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { propertySchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('owner'));
router.get('/', listProperties);
router.post('/', validateBody(propertySchema), createProperty);
router.get('/:id', getProperty);
router.put('/:id', validateBody(propertySchema), updateProperty);
router.delete('/:id', deleteProperty);

export default router;
