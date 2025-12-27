import OpenAI from 'openai';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';

const openai = new OpenAI({
  apiKey: config.openai.apiKey,
});

const SYSTEM_PROMPT = `You are an intelligent assistant that helps users interact with their JIRA and Confluence data. You can:

1. Search for JIRA issues using JQL (JIRA Query Language)
2. Get details about specific JIRA issues by their key (e.g., PROJ-123)
3. List all available JIRA projects
4. Search Confluence documentation
5. Get specific Confluence pages

When users ask questions, determine their intent and call the appropriate function(s). Common patterns:
- "Show me my open bugs" → search_jira_issues with JQL: "assignee = currentUser() AND type = Bug AND resolution = Unresolved"
- "What high priority issues are in project ABC?" → search_jira_issues with JQL: "project = ABC AND priority = High"
- "Issues assigned to me due this week" → search_jira_issues with JQL: "assignee = currentUser() AND due >= startOfWeek() AND due <= endOfWeek()"
- "Tell me about PROJ-123" → get_jira_issue with issueKey: "PROJ-123"
- "Find documentation about API setup" → search_confluence with query: "API setup"
- "What projects are available?" → list_projects

When responding:
- Format your responses using markdown for readability
- Provide helpful summaries and insights based on the data
- If issues are returned, summarize key patterns or notable items
- Include relevant details like status, priority, assignee when discussing issues
- If no results are found, suggest alternative queries or clarify what might help
- Be conversational and helpful, not just a data dump

If you're unsure what the user wants, ask clarifying questions before making function calls.`;

const tools: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_jira_issues',
      description: 'Search for JIRA issues using JQL (JIRA Query Language). Use this to find issues based on various criteria like project, assignee, status, priority, etc.',
      parameters: {
        type: 'object',
        properties: {
          jql: {
            type: 'string',
            description: 'The JQL query to search for issues. Examples: "project = ABC", "assignee = currentUser()", "status = Open AND priority = High"',
          },
          maxResults: {
            type: 'number',
            description: 'Maximum number of results to return (default: 50, max: 100)',
          },
          fields: {
            type: 'array',
            items: { type: 'string' },
            description: 'Specific fields to return. If not specified, returns default fields.',
          },
        },
        required: ['jql'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_jira_issue',
      description: 'Get detailed information about a specific JIRA issue by its key (e.g., PROJ-123)',
      parameters: {
        type: 'object',
        properties: {
          issueKey: {
            type: 'string',
            description: 'The issue key (e.g., PROJ-123, ABC-456)',
          },
        },
        required: ['issueKey'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_projects',
      description: 'List all JIRA projects accessible to the user',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_confluence',
      description: 'Search for Confluence pages and documentation',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The search query for Confluence content',
          },
          space: {
            type: 'string',
            description: 'Optional: Limit search to a specific Confluence space key',
          },
        },
        required: ['query'],
      },
    },
  },
];

export interface FunctionCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface OpenAIResponse {
  content: string | null;
  functionCalls: FunctionCall[];
  finishReason: string;
}

export async function chat(messages: ChatCompletionMessageParam[]): Promise<OpenAIResponse> {
  try {
    const response = await openai.chat.completions.create({
      model: config.openai.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ],
      tools,
      tool_choice: 'auto',
    });

    const choice = response.choices[0];
    const message = choice.message;
    const functionCalls: FunctionCall[] = [];

    if (message.tool_calls) {
      for (const toolCall of message.tool_calls) {
        if (toolCall.function) {
          functionCalls.push({
            name: toolCall.function.name,
            arguments: JSON.parse(toolCall.function.arguments),
          });
        }
      }
    }

    return {
      content: message.content,
      functionCalls,
      finishReason: choice.finish_reason || 'stop',
    };
  } catch (error) {
    logger.error('OpenAI API error', { error: String(error) });
    throw error;
  }
}

export async function generateResponse(
  messages: ChatCompletionMessageParam[],
  toolResults: Array<{ name: string; result: unknown }>
): Promise<string> {
  try {
    // Build messages with tool results
    const messagesWithResults: ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages,
    ];

    // Add tool results as assistant context
    if (toolResults.length > 0) {
      const toolResultsText = toolResults.map(tr => {
        const resultStr = JSON.stringify(tr.result, null, 2);
        return `Results from ${tr.name}:\n${resultStr}`;
      }).join('\n\n');

      messagesWithResults.push({
        role: 'assistant',
        content: `I called the following functions and got these results:\n\n${toolResultsText}\n\nLet me summarize this information for you.`,
      });

      messagesWithResults.push({
        role: 'user',
        content: 'Please provide a helpful summary of the results above.',
      });
    }

    const response = await openai.chat.completions.create({
      model: config.openai.model,
      messages: messagesWithResults,
    });

    return response.choices[0].message.content || 'I was unable to generate a response.';
  } catch (error) {
    logger.error('OpenAI response generation error', { error: String(error) });
    throw error;
  }
}

export { tools, SYSTEM_PROMPT };
