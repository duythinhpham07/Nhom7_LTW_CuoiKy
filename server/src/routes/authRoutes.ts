import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { changePassword, login, me, register, updateMe } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { loginSchema, passwordSchema, profileSchema, registerSchema } from '../validators/schemas.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Bạn thử quá nhiều lần, vui lòng đợi 15 phút' },
});

router.post('/register', authLimiter, validateBody(registerSchema), register);
router.post('/login', authLimiter, validateBody(loginSchema), login);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, validateBody(profileSchema), updateMe);
router.patch('/me/password', requireAuth, validateBody(passwordSchema), changePassword);

export default router;
