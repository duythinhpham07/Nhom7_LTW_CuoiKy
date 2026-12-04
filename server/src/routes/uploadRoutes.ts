import { Router } from 'express';
import { uploadFiles } from '../controllers/uploadController.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';

const router = Router();

router.post('/', requireAuth, uploadImages.array('images', 6), uploadFiles);

export default router;
