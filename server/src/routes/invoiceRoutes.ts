import { Router } from 'express';
import {
  deleteInvoice,
  generateInvoices,
  getInvoice,
  invoicePdf,
  listInvoices,
  payInvoice,
  remindAllOverdue,
  remindInvoice,
  unpayInvoice,
} from '../controllers/invoiceController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { generateInvoicesSchema, paySchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', listInvoices);
router.post('/generate', requireRole('owner'), validateBody(generateInvoicesSchema), generateInvoices);
router.post('/reminders', requireRole('owner'), remindAllOverdue);
router.get('/:id', getInvoice);
router.get('/:id/pdf', invoicePdf);
router.patch('/:id/pay', requireRole('owner'), validateBody(paySchema), payInvoice);
router.patch('/:id/unpay', requireRole('owner'), unpayInvoice);
router.post('/:id/reminders', requireRole('owner'), remindInvoice);
router.delete('/:id', requireRole('owner'), deleteInvoice);

export default router;
