import { useState } from 'react';
import { IssueGrid } from './IssueGrid';
import type { ChatMetadata, JiraProject } from '../types';

interface ResultsDisplayProps {
  metadata: ChatMetadata;
}

type ViewMode = 'grid' | 'json';

export function ResultsDisplay({ metadata }: ResultsDisplayProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const { jiraData, confluenceData, functionCalls } = metadata;
  const hasJiraIssues = jiraData && ('issues' in jiraData || 'key' in jiraData);
  const hasProjects = jiraData && Array.isArray(jiraData) && jiraData.length > 0 && 'projectTypeKey' in (jiraData[0] as JiraProject);

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Results</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 text-sm rounded-md ${
              viewMode === 'grid'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode('json')}
            className={`px-3 py-1.5 text-sm rounded-md ${
              viewMode === 'json'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            JSON
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {viewMode === 'grid' ? (
          <div className="space-y-6">
            {/* Function Calls Info */}
            {functionCalls && functionCalls.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="text-xs font-medium text-blue-700 mb-1">
                  Functions Called:
                </div>
                <div className="flex flex-wrap gap-2">
                  {functionCalls.map((fc, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-mono"
                    >
                      {fc.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* JIRA Issues */}
            {hasJiraIssues && jiraData && (
              <IssueGrid data={jiraData as Parameters<typeof IssueGrid>[0]['data']} />
            )}

            {/* JIRA Projects */}
            {hasProjects && (
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Projects</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(jiraData as JiraProject[]).map((project) => (
                    <div
                      key={project.id}
                      className="bg-white border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex items-center space-x-3">
                        {project.avatarUrls?.['48x48'] && (
                          <img
                            src={project.avatarUrls['48x48']}
                            alt=""
                            className="w-10 h-10 rounded"
                          />
                        )}
                        <div>
                          <div className="font-medium text-gray-900">
                            {project.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {project.key} • {project.projectTypeKey}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Confluence Results */}
            {confluenceData && (
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Confluence Pages</h3>
                {'results' in confluenceData ? (
                  <div className="space-y-3">
                    {confluenceData.results.map((page) => (
                      <div
                        key={page.id}
                        className="bg-white border border-gray-200 rounded-lg p-4"
                      >
                        <a
                          href={page._links.webui}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-blue-600 hover:text-blue-800"
                        >
                          {page.title}
                        </a>
                        <div className="text-sm text-gray-500 mt-1">
                          {page.type} • {page.status}
                          {page.spaceKey && ` • ${page.spaceKey}`}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <a
                      href={confluenceData._links.webui}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-blue-600 hover:text-blue-800"
                    >
                      {confluenceData.title}
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <pre className="bg-white border border-gray-200 rounded-lg p-4 overflow-x-auto text-sm font-mono">
            {JSON.stringify(metadata, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
