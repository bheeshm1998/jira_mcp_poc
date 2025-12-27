import { useState, useCallback } from 'react';
import { chatApi } from '../api';
import type { ChatMessage, ChatSession, ChatMetadata } from '../types';

interface UseChatReturn {
  messages: ChatMessage[];
  sessions: ChatSession[];
  currentSessionId: string | null;
  loading: boolean;
  error: string | null;
  lastMetadata: ChatMetadata | null;
  sendMessage: (message: string) => Promise<void>;
  loadSessions: () => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  startNewChat: () => void;
  deleteSession: (sessionId: string) => Promise<void>;
  clearError: () => void;
}

export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastMetadata, setLastMetadata] = useState<ChatMetadata | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      const response = await chatApi.getSessions();
      setSessions(response.sessions);
    } catch (err) {
      console.error('Failed to load sessions:', err);
    }
  }, []);

  const loadSession = useCallback(async (sessionId: string) => {
    try {
      setLoading(true);
      const response = await chatApi.getSession(sessionId);
      setMessages(response.session.messages || []);
      setCurrentSessionId(sessionId);

      // Find the last assistant message with metadata
      const lastAssistantMsg = [...(response.session.messages || [])]
        .reverse()
        .find(m => m.role === 'assistant' && m.metadata);

      if (lastAssistantMsg?.metadata) {
        setLastMetadata(lastAssistantMsg.metadata);
      } else {
        setLastMetadata(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session');
    } finally {
      setLoading(false);
    }
  }, []);

  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim()) return;

    const userMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      sessionId: currentSessionId || '',
      role: 'user',
      content: message,
      createdAt: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);
    setError(null);

    try {
      const response = await chatApi.sendMessage(message, currentSessionId || undefined);

      // Update session ID if it's a new session
      if (!currentSessionId) {
        setCurrentSessionId(response.sessionId);
      }

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        sessionId: response.sessionId,
        role: 'assistant',
        content: response.message,
        metadata: response.metadata,
        createdAt: new Date().toISOString(),
      };

      setMessages(prev => [
        ...prev.filter(m => m.id !== userMessage.id),
        { ...userMessage, sessionId: response.sessionId },
        assistantMessage,
      ]);

      if (response.metadata) {
        setLastMetadata(response.metadata);
      }

      // Refresh sessions list
      loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
      // Remove the temporary user message on error
      setMessages(prev => prev.filter(m => m.id !== userMessage.id));
    } finally {
      setLoading(false);
    }
  }, [currentSessionId, loadSessions]);

  const startNewChat = useCallback(() => {
    setMessages([]);
    setCurrentSessionId(null);
    setLastMetadata(null);
    setError(null);
  }, []);

  const deleteSession = useCallback(async (sessionId: string) => {
    try {
      await chatApi.deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));

      if (currentSessionId === sessionId) {
        startNewChat();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete session');
    }
  }, [currentSessionId, startNewChat]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    messages,
    sessions,
    currentSessionId,
    loading,
    error,
    lastMetadata,
    sendMessage,
    loadSessions,
    loadSession,
    startNewChat,
    deleteSession,
    clearError,
  };
}
