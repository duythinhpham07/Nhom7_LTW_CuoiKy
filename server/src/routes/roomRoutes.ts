import { Router } from 'express';
import { createRoom, deleteRoom, getRoom, listRooms, updateRoom, updateRoomStatus } from '../controllers/roomController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { roomSchema, roomStatusSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('owner'));
router.get('/', listRooms);
router.post('/', validateBody(roomSchema), createRoom);
router.get('/:id', getRoom);
router.put('/:id', validateBody(roomSchema), updateRoom);
router.patch('/:id/status', validateBody(roomStatusSchema), updateRoomStatus);
router.delete('/:id', deleteRoom);

export default router;
