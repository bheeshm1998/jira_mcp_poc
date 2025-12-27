import { IssueCard } from './IssueCard';
import type { JiraIssue, JiraSearchResult } from '../types';

interface IssueGridProps {
  data: JiraSearchResult | JiraIssue | JiraIssue[];
}

function isSearchResult(data: unknown): data is JiraSearchResult {
  return !!data && typeof data === 'object' && 'issues' in data && Array.isArray((data as JiraSearchResult).issues);
}

function isSingleIssue(data: unknown): data is JiraIssue {
  return !!data && typeof data === 'object' && 'key' in data && 'fields' in data;
}

export function IssueGrid({ data }: IssueGridProps) {
  let issues: JiraIssue[] = [];

  if (isSearchResult(data)) {
    issues = data.issues;
  } else if (Array.isArray(data)) {
    issues = data;
  } else if (isSingleIssue(data)) {
    issues = [data];
  }

  if (issues.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No issues found
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isSearchResult(data) && (
        <div className="text-sm text-gray-600 mb-4">
          Showing {issues.length} of {data.total} issues
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {issues.map((issue) => (
          <IssueCard key={issue.id} issue={issue} />
        ))}
      </div>
    </div>
  );
}
