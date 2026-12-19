import { Router } from 'express';
import { getFacade, getListing, listingStats, listListings } from '../controllers/listingController.js';

const router = Router();

router.get('/', listListings);
router.get('/stats', listingStats);
router.get('/facade/:id', getFacade);
router.get('/:id', getListing);

export default router;
