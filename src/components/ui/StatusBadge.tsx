/**
 * RAG status badge for DEF pillar scores and project status.
 * Supports three sizes: sm (table rows), md (default), lg (dashboard header).
 * @module StatusBadge
 */
import type { RagStatus } from '../../data/mockData';

interface StatusBadgeProps {
  status: RagStatus;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const STATUS_STYLES: Record<RagStatus, string> = {
  green: 'bg-green-100 text-green-800 border border-green-300',
  amber: 'bg-amber-100 text-amber-800 border border-amber-300',
  red:   'bg-red-100   text-red-800   border border-red-300',
};

const STATUS_LABELS: Record<RagStatus, string> = {
  green: 'Green',
  amber: 'Amber',
  red:   'Red',
};

const SIZE_STYLES = {
  sm:  'text-xs px-2 py-0.5',
  md:  'text-sm px-3 py-1',
  lg:  'text-base px-4 py-1.5 font-bold tracking-wide',
};

export default function StatusBadge({ status, size = 'md', label }: StatusBadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded font-semibold uppercase tracking-wider',
        STATUS_STYLES[status],
        SIZE_STYLES[size],
      ].join(' ')}
    >
      <span className="mr-1" aria-hidden="true">
        {status === 'green' ? '●' : status === 'amber' ? '●' : '●'}
      </span>
      {label ?? STATUS_LABELS[status]}
    </span>
  );
}
