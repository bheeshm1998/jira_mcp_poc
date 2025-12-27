import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  database: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/jira_ai_chat',
  },

  atlassian: {
    clientId: process.env.ATLASSIAN_CLIENT_ID || '',
    clientSecret: process.env.ATLASSIAN_CLIENT_SECRET || '',
    redirectUri: process.env.ATLASSIAN_REDIRECT_URI || 'http://localhost:3001/api/auth/callback',
    scopes: process.env.ATLASSIAN_SCOPES || 'read:me read:jira-work read:jira-user search:jira offline_access read:confluence-content.all read:confluence-space.summary',
    authUrl: 'https://auth.atlassian.com/authorize',
    tokenUrl: 'https://auth.atlassian.com/oauth/token',
    resourcesUrl: 'https://api.atlassian.com/oauth/token/accessible-resources',
    meUrl: 'https://api.atlassian.com/me',
  },

  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
  },

  security: {
    sessionSecret: process.env.SESSION_SECRET || 'dev-session-secret-change-in-production',
    encryptionKey: process.env.ENCRYPTION_KEY || '12345678901234567890123456789012', // 32 bytes
  },
};

export function validateConfig(): void {
  const required = [
    { key: 'ATLASSIAN_CLIENT_ID', value: config.atlassian.clientId },
    { key: 'ATLASSIAN_CLIENT_SECRET', value: config.atlassian.clientSecret },
    { key: 'OPENAI_API_KEY', value: config.openai.apiKey },
  ];

  const missing = required.filter(({ value }) => !value);

  if (missing.length > 0 && config.nodeEnv === 'production') {
    throw new Error(`Missing required environment variables: ${missing.map(m => m.key).join(', ')}`);
  }

  if (missing.length > 0) {
    console.warn(`Warning: Missing environment variables: ${missing.map(m => m.key).join(', ')}`);
  }
}
