/**
 * RAIDD item card — displays a single RAIDD register entry with type, priority, owner.
 * @module RAIDDItem
 */
import type { RAIDDItem as RAIDDItemType } from '../../data/mockData';

interface RAIDDItemProps {
  item: RAIDDItemType;
  onEdit?: (item: RAIDDItemType) => void;
}

const TYPE_COLOURS: Record<string, string> = {
  Risk:       'bg-red-100 text-red-800 border-red-300',
  Assumption: 'bg-blue-100 text-blue-800 border-blue-300',
  Issue:      'bg-orange-100 text-orange-800 border-orange-300',
  Dependency: 'bg-purple-100 text-purple-800 border-purple-300',
  Decision:   'bg-teal-100 text-teal-800 border-teal-300',
};

const PRIORITY_COLOURS: Record<string, string> = {
  Critical: 'text-red-700 font-bold',
  High:     'text-orange-600 font-semibold',
  Medium:   'text-amber-600',
  Low:      'text-gray-500',
};

const STATUS_COLOURS: Record<string, string> = {
  New:        'bg-gray-100 text-gray-700',
  Triage:     'bg-yellow-100 text-yellow-700',
  Active:     'bg-blue-100 text-blue-700',
  Monitoring: 'bg-purple-100 text-purple-700',
  Resolved:   'bg-green-100 text-green-700',
  Accepted:   'bg-teal-100 text-teal-700',
};

export default function RAIDDItem({ item, onEdit }: RAIDDItemProps) {
  return (
    <div className="def-card hover:shadow-md transition-shadow">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${TYPE_COLOURS[item.type] ?? ''}`}>
            {item.type}
          </span>
          <span className={`text-xs ${PRIORITY_COLOURS[item.priority] ?? ''}`}>
            {item.priority} Priority
          </span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLOURS[item.status] ?? ''}`}>
            {item.status}
          </span>
        </div>
        {onEdit && (
          <button
            onClick={() => onEdit(item)}
            className="text-xs text-[#E63946] hover:underline shrink-0"
          >
            Edit
          </button>
        )}
      </div>

      {/* Title */}
      <h4 className="text-def-sm font-semibold text-[#1A1A2E] mb-1 leading-snug">
        {item.title}
      </h4>

      {/* Description */}
      <p className="text-def-xs text-gray-600 mb-2 line-clamp-2">
        {item.description}
      </p>

      {/* Severity (Risks only) */}
      {item.type === 'Risk' && item.severity !== undefined && (
        <div className="flex items-center gap-3 text-def-xs text-gray-600 mb-2">
          <span>Impact: <strong>{item.impactScore}</strong></span>
          <span>Likelihood: <strong>{item.likelihoodScore}</strong></span>
          <span>Severity: <strong className={item.severity >= 16 ? 'text-red-700' : item.severity >= 9 ? 'text-amber-600' : ''}>{item.severity}</strong></span>
        </div>
      )}

      {/* AI suggestion */}
      {item.aiSuggestion && (
        <div className="bg-purple-50 border border-purple-200 rounded p-2 mb-2">
          <p className="text-def-xs text-purple-800">
            <span className="font-semibold">AI suggestion:</span> {item.aiSuggestion}
          </p>
        </div>
      )}

      {/* Footer: owner + dates */}
      <div className="flex items-center justify-between text-def-xs text-gray-500 border-t border-gray-100 pt-2 mt-2">
        <span>Owner: <strong className="text-gray-700">{item.owner}</strong></span>
        <span>Review: {item.nextReviewDate}</span>
      </div>
    </div>
  );
}
