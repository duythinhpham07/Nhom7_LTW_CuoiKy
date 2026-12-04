import { Router } from 'express';
import { getListing, listingStats, listListings } from '../controllers/listingController.js';

const router = Router();

router.get('/', listListings);
router.get('/stats', listingStats);
router.get('/:id', getListing);

export default router;
