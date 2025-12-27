import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/database.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = req.session?.userId;

  if (!userId) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Please connect to JIRA to continue',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  // Verify user exists
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    req.session.destroy(() => {});
    res.status(401).json({
      error: 'Unauthorized',
      message: 'User session invalid. Please reconnect to JIRA.',
      code: 'INVALID_SESSION',
    });
    return;
  }

  req.userId = userId;
  next();
}
