import { Router, Request, Response } from 'express';
import {
  buildAuthorizationUrl,
  exchangeCodeForTokens,
  getAccessibleResources,
  getUserProfile,
  createOrUpdateUser,
} from '../services/atlassian.js';
import { generateRandomState } from '../utils/encryption.js';
import { prisma } from '../services/database.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// GET /api/auth/connect - Initiate OAuth flow
router.get('/connect', (req: Request, res: Response) => {
  const state = generateRandomState();
  req.session.oauthState = state;

  const authUrl = buildAuthorizationUrl(state);
  logger.info('Initiating OAuth flow', { state, sessionId: req.sessionID });

  // Explicitly save session before redirect to ensure state is persisted
  req.session.save((err) => {
    if (err) {
      logger.error('Failed to save session', { error: String(err) });
      return res.redirect(`${config.clientUrl}?error=session_error`);
    }
    res.redirect(authUrl);
  });
});

// GET /api/auth/callback - Handle OAuth callback
router.get('/callback', async (req: Request, res: Response) => {
  try {
    const { code, state, error, error_description } = req.query;

    logger.info('OAuth callback received', {
      sessionId: req.sessionID,
      hasSession: !!req.session,
      storedState: req.session?.oauthState,
      receivedState: state,
      hasCode: !!code,
      error: error || 'none'
    });

    if (error) {
      logger.error('OAuth error', { error, error_description });
      return res.redirect(`${config.clientUrl}?error=${encodeURIComponent(error as string)}`);
    }

    if (!code || typeof code !== 'string') {
      logger.error('No authorization code received');
      return res.redirect(`${config.clientUrl}?error=no_code`);
    }

    // Verify state for CSRF protection
    if (state !== req.session.oauthState) {
      logger.error('State mismatch', {
        expected: req.session.oauthState,
        received: state,
        sessionId: req.sessionID,
        sessionKeys: Object.keys(req.session || {})
      });
      return res.redirect(`${config.clientUrl}?error=state_mismatch`);
    }

    // Clear the state from session
    delete req.session.oauthState;

    // Exchange code for tokens
    const tokenResponse = await exchangeCodeForTokens(code);
    logger.info('Token exchange successful');

    // Get accessible resources (cloud ID)
    const resources = await getAccessibleResources(tokenResponse.access_token);
    if (resources.length === 0) {
      logger.error('No accessible resources found');
      return res.redirect(`${config.clientUrl}?error=no_resources`);
    }

    // Use the first cloud instance
    const cloudId = resources[0].id;
    logger.info('Using cloud instance', { cloudId, siteName: resources[0].name });

    // Get user profile
    const profile = await getUserProfile(tokenResponse.access_token);
    logger.info('User profile retrieved', { email: profile.email });

    // Create or update user
    const userId = await createOrUpdateUser(tokenResponse, profile, cloudId);
    logger.info('User created/updated', { userId });

    // Set session
    req.session.userId = userId;

    // Redirect to client
    res.redirect(`${config.clientUrl}?auth=success`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    logger.error('OAuth callback error', {
      error: errorMessage,
      stack: errorStack,
      code: req.query.code ? 'received' : 'missing',
      state: req.query.state ? 'received' : 'missing'
    });
    console.error('FULL OAuth Error:', error);
    res.redirect(`${config.clientUrl}?error=auth_failed&message=${encodeURIComponent(errorMessage)}`);
  }
});

// POST /api/auth/logout - Clear session
router.post('/logout', (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      logger.error('Logout error', { error: String(err) });
      throw new AppError('Failed to logout', 500);
    }

    res.clearCookie('connect.sid');
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

// GET /api/auth/status - Get current auth status
router.get('/status', async (req: Request, res: Response) => {
  const userId = req.session?.userId;

  if (!userId) {
    return res.json({
      authenticated: false,
      user: null,
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        cloudId: true,
        scopes: true,
        createdAt: true,
      },
    });

    if (!user) {
      req.session.destroy(() => {});
      return res.json({
        authenticated: false,
        user: null,
      });
    }

    res.json({
      authenticated: true,
      user,
    });
  } catch (error) {
    logger.error('Auth status error', { error: String(error) });
    res.json({
      authenticated: false,
      user: null,
    });
  }
});

export default router;
