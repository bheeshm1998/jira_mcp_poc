export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  cloudId: string;
  scopes: string[];
  createdAt: string;
}

export interface AuthState {
  authenticated: boolean;
  user: User | null;
  loading: boolean;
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

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata?: ChatMetadata;
  createdAt: string;
}

export interface ChatMetadata {
  jiraData?: JiraSearchResult | JiraIssue | JiraProject[] | null;
  confluenceData?: ConfluenceSearchResult | ConfluencePage | null;
  functionCalls?: Array<{
    name: string;
    arguments: Record<string, unknown>;
  }>;
}

export interface ChatSession {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessage[];
  _count?: { messages: number };
}

export interface ChatResponse {
  message: string;
  sessionId: string;
  metadata?: ChatMetadata;
}
