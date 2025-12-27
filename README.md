# JIRA AI Chat

A full-stack application that allows users to query their JIRA and Confluence data using natural language. The app authenticates with Atlassian via OAuth 2.0, uses MCP (Model Context Protocol) to interact with JIRA/Confluence, and leverages OpenAI GPT-4 to understand queries and generate intelligent responses.

## Features

- **Natural Language Queries**: Ask questions about your JIRA issues and Confluence documentation in plain English
- **OAuth 2.0 Authentication**: Secure authentication with Atlassian
- **AI-Powered Responses**: GPT-4 understands your intent and fetches relevant data
- **Split View Interface**: Chat on the left, JIRA data visualization on the right
- **Session Management**: Persistent chat history with session management
- **Real-time Results**: View issues in a grid or raw JSON format

## Technology Stack

- **Frontend**: React 18, Vite, TailwindCSS, TypeScript
- **Backend**: Node.js, Express.js, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **LLM**: OpenAI API (GPT-4)
- **MCP**: Atlassian MCP Server for JIRA/Confluence integration
- **Authentication**: Atlassian OAuth 2.0

## Prerequisites

- Node.js 18+
- Docker and Docker Compose
- Atlassian Cloud account with admin access to create OAuth apps
- OpenAI API key

## Setup Instructions

### 1. Clone the Repository

```bash
cd jira-ai-chat
```

### 2. Create Atlassian OAuth App

1. Go to [Atlassian Developer Console](https://developer.atlassian.com/console/myapps/)
2. Click "Create" > "OAuth 2.0 integration"
3. Give your app a name (e.g., "JIRA AI Chat")
4. Under "Permissions", add these scopes:
   - Jira API: `read:jira-work`, `read:jira-user`, `search:jira`
   - Confluence API: `read:confluence-content.all`, `read:confluence-space.summary`
5. Under "Authorization", add callback URL: `http://localhost:3001/api/auth/callback`
6. Copy your Client ID and Client Secret

### 3. Set Up Environment Variables

**Server (.env)**:
```bash
cd server
cp .env.example .env
```

Edit `server/.env` with your values:
```env
NODE_ENV=development
PORT=3001
CLIENT_URL=http://localhost:5173

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/jira_ai_chat

# Atlassian OAuth 2.0
ATLASSIAN_CLIENT_ID=your_client_id_here
ATLASSIAN_CLIENT_SECRET=your_client_secret_here
ATLASSIAN_REDIRECT_URI=http://localhost:3001/api/auth/callback
ATLASSIAN_SCOPES=read:jira-work read:jira-user search:jira offline_access read:confluence-content.all read:confluence-space.summary

# OpenAI
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4-turbo-preview

# Security (generate random 32-character strings)
SESSION_SECRET=your_random_32_char_session_secret
ENCRYPTION_KEY=your_random_32_char_encryption_key
```

**Client (.env)**:
```bash
cd ../client
cp .env.example .env
```

The default values should work:
```env
VITE_API_URL=http://localhost:3001/api
```

### 4. Start PostgreSQL Database

```bash
cd ..
docker-compose up -d
```

### 5. Install Dependencies

```bash
npm install
```

### 6. Run Database Migrations

```bash
npm run db:generate
npm run db:migrate
```

### 7. Start the Application

**Development mode (both frontend and backend):**
```bash
npm run dev
```

Or start them separately:

**Backend only:**
```bash
npm run dev:server
```

**Frontend only:**
```bash
npm run dev:client
```

### 8. Access the Application

Open http://localhost:5173 in your browser.

## Usage

1. Click "Connect to JIRA" to authenticate with your Atlassian account
2. Grant the requested permissions
3. Start asking questions about your JIRA projects!

### Example Queries

- "Show me my open bugs"
- "What high priority issues are in project ABC?"
- "Find issues assigned to me due this week"
- "Tell me about PROJ-123"
- "Search for documentation about API setup"
- "What projects are available?"

## Project Structure

```
jira-ai-chat/
├── client/                 # React frontend
│   ├── src/
│   │   ├── api/           # API client functions
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts (Auth)
│   │   ├── hooks/         # Custom hooks (useChat)
│   │   └── types/         # TypeScript types
│   └── ...
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── config/        # Configuration
│   │   ├── middleware/    # Express middleware
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── types/         # TypeScript types
│   │   └── utils/         # Utilities
│   └── prisma/            # Database schema
├── docker-compose.yml     # PostgreSQL setup
└── package.json           # Root package.json
```

## API Endpoints

### Authentication
- `GET /api/auth/connect` - Initiate OAuth flow
- `GET /api/auth/callback` - OAuth callback handler
- `POST /api/auth/logout` - Logout
- `GET /api/auth/status` - Get auth status

### Chat
- `POST /api/chat/query` - Send a chat message
- `GET /api/chat/sessions` - List chat sessions
- `GET /api/chat/sessions/:id` - Get session details
- `DELETE /api/chat/sessions/:id` - Delete a session

### Health
- `GET /api/health` - Health check

## Environment Variables Reference

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | Environment (development/production) | No |
| `PORT` | Server port | No (default: 3001) |
| `CLIENT_URL` | Frontend URL for CORS | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `ATLASSIAN_CLIENT_ID` | Atlassian OAuth client ID | Yes |
| `ATLASSIAN_CLIENT_SECRET` | Atlassian OAuth client secret | Yes |
| `ATLASSIAN_REDIRECT_URI` | OAuth callback URL | Yes |
| `ATLASSIAN_SCOPES` | Required OAuth scopes | Yes |
| `OPENAI_API_KEY` | OpenAI API key | Yes |
| `OPENAI_MODEL` | OpenAI model to use | No (default: gpt-4-turbo-preview) |
| `SESSION_SECRET` | Express session secret (32 chars) | Yes |
| `ENCRYPTION_KEY` | Token encryption key (32 chars) | Yes |

## Security Features

- **Token Encryption**: Access and refresh tokens are encrypted with AES-256-GCM before storage
- **Session Management**: Server-side sessions with PostgreSQL store
- **CSRF Protection**: OAuth state parameter validation
- **Rate Limiting**: API and chat endpoints are rate-limited
- **Secure Cookies**: HttpOnly, SameSite cookies in production

## Troubleshooting

### "No accessible resources found" error
- Ensure your Atlassian account has access to at least one Jira Cloud instance
- Check that your OAuth app has the correct permissions

### Database connection errors
- Verify Docker is running: `docker ps`
- Check the PostgreSQL container logs: `docker-compose logs postgres`

### MCP connection issues
- The Atlassian MCP server is spawned as needed
- Check that you have network access to Atlassian APIs

### OpenAI errors
- Verify your API key is valid
- Check your OpenAI account has sufficient credits

## License

MIT
