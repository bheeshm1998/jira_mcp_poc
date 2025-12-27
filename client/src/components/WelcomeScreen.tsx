import { useAuth } from '../contexts/AuthContext';

const EXAMPLE_QUERIES = [
  'Show me my open bugs',
  'What high priority issues are in project ABC?',
  'Find issues assigned to me due this week',
  'Tell me about PROJ-123',
  'Search for documentation about API setup',
  'What projects are available?',
];

export function WelcomeScreen() {
  const { connectToJira, loading } = useAuth();

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="text-center max-w-2xl">
        <div className="flex justify-center mb-6">
          <svg
            className="w-20 h-20"
            viewBox="0 0 24 24"
            fill="#0052CC"
          >
            <path d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.005 1.005 0 0 0 23.013 0z" />
          </svg>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          JIRA AI Chat
        </h1>

        <p className="text-lg text-gray-600 mb-8">
          Query your JIRA and Confluence data using natural language.
          Get intelligent insights about your projects, issues, and documentation.
        </p>

        <button
          onClick={connectToJira}
          disabled={loading}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 mx-auto"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.005 1.005 0 0 0 23.013 0z" />
              </svg>
              <span>Connect to JIRA</span>
            </>
          )}
        </button>

        <div className="mt-12">
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">
            Example queries you can try
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {EXAMPLE_QUERIES.map((query, index) => (
              <div
                key={index}
                className="px-4 py-3 bg-gray-100 rounded-lg text-sm text-gray-700 text-left"
              >
                "{query}"
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
