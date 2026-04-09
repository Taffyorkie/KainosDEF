/**
 * Trend arrow with delta between current and previous period scores.
 * Renders green ↑ (improvement), red ↓ (decline), or grey → (no change, < 0.05 delta).
 * @module TrendIndicator
 */
interface TrendIndicatorProps {
  current: number;
  previous: number;
  unit?: string;
}

export default function TrendIndicator({ current, previous, unit = '' }: TrendIndicatorProps) {
  const diff    = current - previous;
  const absDiff = Math.abs(diff);

  if (absDiff < 0.05) {
    return (
      <span className="inline-flex items-center gap-1 text-gray-500 text-xs font-medium">
        <span aria-hidden="true">→</span>
        <span>No change</span>
      </span>
    );
  }

  if (diff > 0) {
    return (
      <span className="inline-flex items-center gap-1 text-green-700 text-xs font-bold">
        <span aria-hidden="true">↑</span>
        <span>+{absDiff.toFixed(1)}{unit}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-red-700 text-xs font-bold">
      <span aria-hidden="true">↓</span>
      <span>−{absDiff.toFixed(1)}{unit}</span>
    </span>
  );
}
