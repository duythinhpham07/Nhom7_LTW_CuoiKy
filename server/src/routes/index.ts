import { Router } from 'express';
import authRoutes from './authRoutes.js';
import listingRoutes from './listingRoutes.js';
import propertyRoutes from './propertyRoutes.js';
import roomRoutes from './roomRoutes.js';
import tenantRoutes from './tenantRoutes.js';
import contractRoutes from './contractRoutes.js';
import readingRoutes from './readingRoutes.js';
import invoiceRoutes from './invoiceRoutes.js';
import requestRoutes from './requestRoutes.js';
import leadRoutes from './leadRoutes.js';
import statsRoutes from './statsRoutes.js';
import uploadRoutes from './uploadRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/listings', listingRoutes);
router.use('/properties', propertyRoutes);
router.use('/rooms', roomRoutes);
router.use('/tenants', tenantRoutes);
router.use('/contracts', contractRoutes);
router.use('/readings', readingRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/requests', requestRoutes);
router.use('/leads', leadRoutes);
router.use('/stats', statsRoutes);
router.use('/uploads', uploadRoutes);

export default router;
