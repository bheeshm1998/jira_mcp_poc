import { User } from '@prisma/client';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    oauthState?: string;
  }
}

export interface AuthenticatedRequest {
  user?: User;
  session: Express.Session & {
    userId?: string;
    oauthState?: string;
  };
}

export interface AtlassianTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

export interface AtlassianResource {
  id: string;
  url: string;
  name: string;
  scopes: string[];
  avatarUrl: string;
}

export interface AtlassianUserProfile {
  account_id: string;
  email: string;
  name: string;
  picture: string;
}

export interface JiraIssue {
  key: string;
  id: string;
  self: string;
  fields: {
    summary: string;
    description?: string | null;
    status: {
      name: string;
      statusCategory: {
        key: string;
        name: string;
      };
    };
    priority?: {
      name: string;
      iconUrl: string;
    };
    assignee?: {
      displayName: string;
      avatarUrls: { '48x48': string };
    } | null;
    reporter?: {
      displayName: string;
      avatarUrls: { '48x48': string };
    };
    created: string;
    updated: string;
    issuetype: {
      name: string;
      iconUrl: string;
    };
    project: {
      key: string;
      name: string;
    };
    [key: string]: unknown;
  };
}

export interface JiraSearchResult {
  issues: JiraIssue[];
  total: number;
  maxResults: number;
  startAt: number;
}

export interface JiraProject {
  id: string;
  key: string;
  name: string;
  projectTypeKey: string;
  avatarUrls: { '48x48': string };
}

export interface ConfluencePage {
  id: string;
  title: string;
  type: string;
  status: string;
  spaceKey?: string;
  body?: {
    storage?: {
      value: string;
    };
    view?: {
      value: string;
    };
  };
  _links: {
    webui: string;
    self: string;
  };
}

export interface ConfluenceSearchResult {
  results: ConfluencePage[];
  totalSize: number;
  size: number;
  start: number;
}

export interface ChatQueryRequest {
  message: string;
  sessionId?: string;
}

export interface ChatResponse {
  message: string;
  sessionId: string;
  metadata?: {
    jiraData?: JiraSearchResult | JiraIssue | JiraProject[] | null;
    confluenceData?: ConfluenceSearchResult | ConfluencePage | null;
    functionCalls?: Array<{
      name: string;
      arguments: Record<string, unknown>;
    }>;
  };
}

export interface ApiError {
  message: string;
  code?: string;
  status: number;
}
