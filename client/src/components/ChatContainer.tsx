import { useEffect, useState } from 'react';
import { useChat } from '../hooks/useChat';
import { SessionList } from './SessionList';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { LoadingIndicator } from './LoadingIndicator';
import { ErrorMessage } from './ErrorMessage';
import { ResultsDisplay } from './ResultsDisplay';
import type { ChatMetadata } from '../types';

export function ChatContainer() {
  const {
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
  } = useChat();

  const [showResults, setShowResults] = useState(false);
  const [selectedMetadata, setSelectedMetadata] = useState<ChatMetadata | null>(null);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (lastMetadata) {
      setSelectedMetadata(lastMetadata);
      setShowResults(true);
    }
  }, [lastMetadata]);

  const handleViewData = (metadata: ChatMetadata) => {
    setSelectedMetadata(metadata);
    setShowResults(true);
  };

  const hasData = !!(selectedMetadata?.jiraData || selectedMetadata?.confluenceData);

  return (
    <div className="flex h-[calc(100vh-73px)]">
      {/* Session List */}
      <SessionList
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={loadSession}
        onDeleteSession={deleteSession}
        onNewChat={startNewChat}
      />

      {/* Main Chat Area */}
      <div className={`flex-1 flex ${hasData && showResults ? 'divide-x divide-gray-200' : ''}`}>
        {/* Chat Panel */}
        <div className={`flex flex-col ${hasData && showResults ? 'w-1/2' : 'w-full'}`}>
          <MessageList messages={messages} onViewData={handleViewData} />

          {loading && <LoadingIndicator />}
          {error && <ErrorMessage message={error} onDismiss={clearError} />}

          <ChatInput onSend={sendMessage} disabled={loading} />
        </div>

        {/* Results Panel */}
        {hasData && showResults && selectedMetadata && (
          <div className="w-1/2 flex flex-col">
            <div className="flex items-center justify-end p-2 bg-white border-b border-gray-200">
              <button
                onClick={() => setShowResults(false)}
                className="p-1 text-gray-400 hover:text-gray-600"
                title="Close results"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <ResultsDisplay metadata={selectedMetadata} />
          </div>
        )}
      </div>
    </div>
  );
}
