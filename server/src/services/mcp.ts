import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { logger } from '../utils/logger.js';
import type {
  JiraSearchResult,
  JiraIssue,
  JiraProject,
  ConfluenceSearchResult,
  ConfluencePage,
} from '../types/index.js';

interface MCPToolResult {
  content: Array<{
    type: string;
    text?: string;
  }>;
}

export class MCPClient {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;
  private accessToken: string;
  private cloudId: string;

  constructor(accessToken: string, cloudId: string) {
    this.accessToken = accessToken;
    this.cloudId = cloudId;
  }

  async connect(): Promise<void> {
    try {
      this.transport = new StdioClientTransport({
        command: 'npx',
        args: ['-y', '@anthropic/mcp-server-atlassian'],
        env: {
          ...process.env,
          ATLASSIAN_OAUTH_ACCESS_TOKEN: this.accessToken,
          ATLASSIAN_CLOUD_ID: this.cloudId,
        },
      });

      this.client = new Client(
        {
          name: 'jira-ai-chat',
          version: '1.0.0',
        },
        {
          capabilities: {
            tools: {},
          },
        }
      );

      await this.client.connect(this.transport);
      logger.info('MCP client connected successfully');
    } catch (error) {
      logger.error('Failed to connect MCP client', { error: String(error) });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.transport = null;
      logger.info('MCP client disconnected');
    }
  }

  private async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    if (!this.client) {
      throw new Error('MCP client not connected');
    }

    try {
      const result = await this.client.callTool({ name, arguments: args }) as MCPToolResult;

      if (result.content && result.content.length > 0) {
        const textContent = result.content.find(c => c.type === 'text');
        if (textContent && textContent.text) {
          return JSON.parse(textContent.text);
        }
      }

      return result;
    } catch (error) {
      logger.error(`MCP tool call failed: ${name}`, { error: String(error), args });
      throw error;
    }
  }

  async searchIssues(jql: string, maxResults: number = 50, fields?: string[]): Promise<JiraSearchResult> {
    const args: Record<string, unknown> = {
      jql,
      maxResults,
    };

    if (fields && fields.length > 0) {
      args.fields = fields;
    }

    const result = await this.callTool('jira_search_issues', args);
    return result as JiraSearchResult;
  }

  async getIssue(issueKey: string): Promise<JiraIssue> {
    const result = await this.callTool('jira_get_issue', { issueIdOrKey: issueKey });
    return result as JiraIssue;
  }

  async listProjects(): Promise<JiraProject[]> {
    const result = await this.callTool('jira_list_projects', {});
    return result as JiraProject[];
  }

  async searchConfluence(query: string, space?: string, limit: number = 25): Promise<ConfluenceSearchResult> {
    const args: Record<string, unknown> = {
      query,
      limit,
    };

    if (space) {
      args.spaceKey = space;
    }

    const result = await this.callTool('confluence_search', args);
    return result as ConfluenceSearchResult;
  }

  async getConfluencePage(pageId: string): Promise<ConfluencePage> {
    const result = await this.callTool('confluence_get_page', { pageId });
    return result as ConfluencePage;
  }

  async listTools(): Promise<string[]> {
    if (!this.client) {
      throw new Error('MCP client not connected');
    }

    const tools = await this.client.listTools();
    return tools.tools.map(t => t.name);
  }
}

export async function createMCPClient(accessToken: string, cloudId: string): Promise<MCPClient> {
  const client = new MCPClient(accessToken, cloudId);
  await client.connect();
  return client;
}
