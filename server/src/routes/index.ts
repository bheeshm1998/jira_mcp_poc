import { Router } from 'express';
import authRoutes from './auth.js';
import chatRoutes from './chat.js';
import healthRoutes from './health.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/chat', chatRoutes);
router.use('/health', healthRoutes);

export default router;
