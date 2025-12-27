import type { JiraIssue } from '../types';

interface IssueCardProps {
  issue: JiraIssue;
}

const STATUS_COLORS: Record<string, string> = {
  'to do': 'bg-gray-100 text-gray-800',
  'in progress': 'bg-blue-100 text-blue-800',
  'done': 'bg-green-100 text-green-800',
  'default': 'bg-gray-100 text-gray-800',
};

const PRIORITY_ICONS: Record<string, { color: string; label: string }> = {
  'highest': { color: 'text-red-600', label: 'Highest' },
  'high': { color: 'text-orange-500', label: 'High' },
  'medium': { color: 'text-yellow-500', label: 'Medium' },
  'low': { color: 'text-green-500', label: 'Low' },
  'lowest': { color: 'text-gray-400', label: 'Lowest' },
};

export function IssueCard({ issue }: IssueCardProps) {
  const { fields } = issue;
  const statusKey = fields.status.statusCategory.key.toLowerCase();
  const statusColor = STATUS_COLORS[statusKey] || STATUS_COLORS['default'];
  const priorityKey = fields.priority?.name.toLowerCase() || 'medium';
  const priorityInfo = PRIORITY_ICONS[priorityKey] || PRIORITY_ICONS['medium'];

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const truncateText = (text: string | null | undefined, maxLength: number) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  // Get description text (handle ADF format)
  const getDescriptionText = () => {
    const desc = fields.description;
    if (!desc) return '';
    if (typeof desc === 'string') return desc;
    if (typeof desc === 'object' && 'content' in desc) {
      // ADF format - extract text
      try {
        const extractText = (node: unknown): string => {
          if (!node || typeof node !== 'object') return '';
          const n = node as Record<string, unknown>;
          if (n.type === 'text' && typeof n.text === 'string') return n.text;
          if (Array.isArray(n.content)) {
            return n.content.map(extractText).join(' ');
          }
          return '';
        };
        return extractText(desc);
      } catch {
        return '';
      }
    }
    return '';
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <a
          href={issue.self.replace('/rest/api/3/issue/', '/browse/')}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 font-medium text-sm"
        >
          {issue.key}
        </a>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
          {fields.status.name}
        </span>
      </div>

      <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">
        {fields.summary}
      </h3>

      {getDescriptionText() && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {truncateText(getDescriptionText(), 150)}
        </p>
      )}

      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center space-x-3">
          {fields.priority && (
            <div className="flex items-center space-x-1" title={priorityInfo.label}>
              {fields.priority.iconUrl ? (
                <img src={fields.priority.iconUrl} alt="" className="w-4 h-4" />
              ) : (
                <span className={`${priorityInfo.color}`}>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L6.707 7.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </span>
              )}
              <span className="text-gray-600">{fields.priority.name}</span>
            </div>
          )}

          <div className="flex items-center space-x-1">
            {fields.issuetype.iconUrl && (
              <img src={fields.issuetype.iconUrl} alt="" className="w-4 h-4" />
            )}
            <span className="text-gray-600">{fields.issuetype.name}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center space-x-2">
          {fields.assignee ? (
            <>
              {fields.assignee.avatarUrls?.['48x48'] ? (
                <img
                  src={fields.assignee.avatarUrls['48x48']}
                  alt=""
                  className="w-5 h-5 rounded-full"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-gray-300" />
              )}
              <span>{fields.assignee.displayName}</span>
            </>
          ) : (
            <span className="text-gray-400">Unassigned</span>
          )}
        </div>
        <span>Updated {formatDate(fields.updated)}</span>
      </div>
    </div>
  );
}
