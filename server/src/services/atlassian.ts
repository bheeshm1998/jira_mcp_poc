import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { encrypt, decrypt } from '../utils/encryption.js';
import { prisma } from './database.js';
import type {
  AtlassianTokenResponse,
  AtlassianResource,
  AtlassianUserProfile,
} from '../types/index.js';

const TOKEN_REFRESH_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

export function buildAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    audience: 'api.atlassian.com',
    client_id: config.atlassian.clientId,
    scope: config.atlassian.scopes,
    redirect_uri: config.atlassian.redirectUri,
    state,
    response_type: 'code',
    prompt: 'consent',
  });

  return `${config.atlassian.authUrl}?${params.toString()}`;
}

export async function exchangeCodeForTokens(code: string): Promise<AtlassianTokenResponse> {
  const response = await fetch(config.atlassian.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: config.atlassian.clientId,
      client_secret: config.atlassian.clientSecret,
      code,
      redirect_uri: config.atlassian.redirectUri,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error('Failed to exchange code for tokens', { error, status: response.status });
    throw new Error(`Token exchange failed: ${error}`);
  }

  return response.json();
}

export async function refreshAccessToken(refreshToken: string): Promise<AtlassianTokenResponse> {
  const response = await fetch(config.atlassian.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'refresh_token',
      client_id: config.atlassian.clientId,
      client_secret: config.atlassian.clientSecret,
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error('Failed to refresh token', { error, status: response.status });
    throw new Error(`Token refresh failed: ${error}`);
  }

  return response.json();
}

export async function getAccessibleResources(accessToken: string): Promise<AtlassianResource[]> {
  const response = await fetch(config.atlassian.resourcesUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error('Failed to get accessible resources', { error, status: response.status });
    throw new Error(`Failed to get accessible resources: ${error}`);
  }

  return response.json();
}

export async function getUserProfile(accessToken: string): Promise<AtlassianUserProfile> {
  const response = await fetch(config.atlassian.meUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error('Failed to get user profile', { error, status: response.status });
    throw new Error(`Failed to get user profile: ${error}`);
  }

  return response.json();
}

export async function getValidAccessToken(userId: string): Promise<{ accessToken: string; cloudId: string }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new Error('User not found');
  }

  const now = new Date();
  const expiresAt = new Date(user.tokenExpiresAt);
  const needsRefresh = expiresAt.getTime() - now.getTime() < TOKEN_REFRESH_THRESHOLD_MS;

  if (needsRefresh) {
    logger.info('Refreshing access token', { userId });

    const decryptedRefreshToken = decrypt(user.refreshToken);
    const tokens = await refreshAccessToken(decryptedRefreshToken);

    const tokenExpiresAt = new Date(Date.now() + tokens.expires_in * 1000);

    await prisma.user.update({
      where: { id: userId },
      data: {
        accessToken: encrypt(tokens.access_token),
        refreshToken: encrypt(tokens.refresh_token),
        tokenExpiresAt,
      },
    });

    return { accessToken: tokens.access_token, cloudId: user.cloudId };
  }

  return { accessToken: decrypt(user.accessToken), cloudId: user.cloudId };
}

export async function createOrUpdateUser(
  tokenResponse: AtlassianTokenResponse,
  profile: AtlassianUserProfile,
  cloudId: string
): Promise<string> {
  const tokenExpiresAt = new Date(Date.now() + tokenResponse.expires_in * 1000);
  const scopes = tokenResponse.scope.split(' ');

  const user = await prisma.user.upsert({
    where: { atlassianId: profile.account_id },
    update: {
      email: profile.email,
      displayName: profile.name,
      avatarUrl: profile.picture,
      cloudId,
      accessToken: encrypt(tokenResponse.access_token),
      refreshToken: encrypt(tokenResponse.refresh_token),
      tokenExpiresAt,
      scopes,
    },
    create: {
      atlassianId: profile.account_id,
      email: profile.email,
      displayName: profile.name,
      avatarUrl: profile.picture,
      cloudId,
      accessToken: encrypt(tokenResponse.access_token),
      refreshToken: encrypt(tokenResponse.refresh_token),
      tokenExpiresAt,
      scopes,
    },
  });

  return user.id;
}
