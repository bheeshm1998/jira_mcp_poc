import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { prisma } from '../services/database.js';
import { getValidAccessToken } from '../services/atlassian.js';
import { createMCPClient, MCPClient } from '../services/mcp.js';
import { chat, generateResponse, FunctionCall } from '../services/openai.js';
import { logger } from '../utils/logger.js';
import { AppError } from '../middleware/errorHandler.js';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { ChatQueryRequest, ChatResponse } from '../types/index.js';

const router = Router();

// Apply auth middleware to all chat routes
router.use(requireAuth);

// POST /api/chat/query - Main chat endpoint
router.post('/query', async (req: AuthenticatedRequest, res: Response) => {
  const { message, sessionId } = req.body as ChatQueryRequest;
  const userId = req.userId!;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    throw new AppError('Message is required', 400, 'INVALID_REQUEST');
  }

  let mcpClient: MCPClient | null = null;

  try {
    // Get or create session
    let session;
    if (sessionId) {
      session = await prisma.chatSession.findFirst({
        where: { id: sessionId, userId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });

      if (!session) {
        throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');
      }
    } else {
      // Create new session
      session = await prisma.chatSession.create({
        data: {
          userId,
          title: message.substring(0, 100),
        },
        include: { messages: [] },
      });
    }

    // Save user message
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'user',
        content: message.trim(),
      },
    });

    // Build conversation history for OpenAI
    const conversationHistory: ChatCompletionMessageParam[] = session.messages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));
    conversationHistory.push({ role: 'user', content: message.trim() });

    // Get initial AI response to determine if function calls are needed
    const aiResponse = await chat(conversationHistory);

    let finalResponse: string;
    let metadata: ChatResponse['metadata'] = {};

    if (aiResponse.functionCalls.length > 0) {
      // Get valid access token and create MCP client
      const { accessToken, cloudId } = await getValidAccessToken(userId);
      mcpClient = await createMCPClient(accessToken, cloudId);

      // Execute function calls
      const toolResults: Array<{ name: string; result: unknown }> = [];

      for (const funcCall of aiResponse.functionCalls) {
        const result = await executeFunctionCall(mcpClient, funcCall);
        toolResults.push({ name: funcCall.name, result });

        // Store data in metadata based on function type
        if (funcCall.name === 'search_jira_issues') {
          metadata.jiraData = result as ChatResponse['metadata']['jiraData'];
        } else if (funcCall.name === 'get_jira_issue') {
          metadata.jiraData = result as ChatResponse['metadata']['jiraData'];
        } else if (funcCall.name === 'list_projects') {
          metadata.jiraData = result as ChatResponse['metadata']['jiraData'];
        } else if (funcCall.name === 'search_confluence') {
          metadata.confluenceData = result as ChatResponse['metadata']['confluenceData'];
        }
      }

      metadata.functionCalls = aiResponse.functionCalls;

      // Generate final response with tool results
      finalResponse = await generateResponse(conversationHistory, toolResults);
    } else {
      // No function calls needed, use direct response
      finalResponse = aiResponse.content || 'I apologize, but I was unable to generate a response.';
    }

    // Save assistant response
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'assistant',
        content: finalResponse,
        metadata: metadata as object,
      },
    });

    const response: ChatResponse = {
      message: finalResponse,
      sessionId: session.id,
      metadata,
    };

    res.json(response);
  } catch (error) {
    logger.error('Chat query error', { error: String(error), userId });
    throw error;
  } finally {
    if (mcpClient) {
      await mcpClient.disconnect();
    }
  }
});

// GET /api/chat/sessions - List user's chat sessions
router.get('/sessions', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;

  const sessions = await prisma.chatSession.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
    },
  });

  res.json({ sessions });
});

// GET /api/chat/sessions/:id - Get full chat history for a session
router.get('/sessions/:id', async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.userId!;

  const session = await prisma.chatSession.findFirst({
    where: { id, userId },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!session) {
    throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');
  }

  res.json({ session });
});

// DELETE /api/chat/sessions/:id - Delete a chat session
router.delete('/sessions/:id', async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.userId!;

  const session = await prisma.chatSession.findFirst({
    where: { id, userId },
  });

  if (!session) {
    throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');
  }

  await prisma.chatSession.delete({ where: { id } });

  res.json({ success: true, message: 'Session deleted' });
});

async function executeFunctionCall(
  mcpClient: MCPClient,
  funcCall: FunctionCall
): Promise<unknown> {
  logger.info('Executing function call', { name: funcCall.name, args: funcCall.arguments });

  switch (funcCall.name) {
    case 'search_jira_issues': {
      const { jql, maxResults, fields } = funcCall.arguments as {
        jql: string;
        maxResults?: number;
        fields?: string[];
      };
      return mcpClient.searchIssues(jql, maxResults, fields);
    }

    case 'get_jira_issue': {
      const { issueKey } = funcCall.arguments as { issueKey: string };
      return mcpClient.getIssue(issueKey);
    }

    case 'list_projects': {
      return mcpClient.listProjects();
    }

    case 'search_confluence': {
      const { query, space } = funcCall.arguments as { query: string; space?: string };
      return mcpClient.searchConfluence(query, space);
    }

    default:
      logger.warn('Unknown function call', { name: funcCall.name });
      throw new AppError(`Unknown function: ${funcCall.name}`, 400, 'UNKNOWN_FUNCTION');
  }
}

export default router;
