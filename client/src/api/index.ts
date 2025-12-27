import type { AuthState, ChatResponse, ChatSession } from '../types';

const API_URL = import.meta.env.VITE_API_URL || '/api';

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || error.error || 'Request failed');
  }

  return response.json();
}

// Auth API
export const authApi = {
  getStatus: () => fetchApi<AuthState>('/auth/status'),

  logout: () => fetchApi<{ success: boolean }>('/auth/logout', { method: 'POST' }),

  getConnectUrl: () => `${API_URL}/auth/connect`,
};

// Chat API
export const chatApi = {
  sendMessage: (message: string, sessionId?: string) =>
    fetchApi<ChatResponse>('/chat/query', {
      method: 'POST',
      body: JSON.stringify({ message, sessionId }),
    }),

  getSessions: () =>
    fetchApi<{ sessions: ChatSession[] }>('/chat/sessions'),

  getSession: (id: string) =>
    fetchApi<{ session: ChatSession }>(`/chat/sessions/${id}`),

  deleteSession: (id: string) =>
    fetchApi<{ success: boolean }>(`/chat/sessions/${id}`, { method: 'DELETE' }),
};

// Health API
export const healthApi = {
  check: () => fetchApi<{ status: string }>('/health'),
};
