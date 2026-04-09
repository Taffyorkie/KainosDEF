/**
 * DEF pillar summary card: score (1–5), RAG badge, trend indicator.
 * Used in the ProjectDetail pillar grid.
 * @module PillarCard
 */
import type { PillarScore } from '../../data/mockData';
import { DEF_PILLARS } from '../../data/mockData';
import StatusBadge from './StatusBadge';
import TrendIndicator from './TrendIndicator';

interface PillarCardProps {
  pillarScore: PillarScore;
  isSelected?: boolean;
  onClick?: () => void;
}

const RAG_BORDER: Record<string, string> = {
  green: 'border-t-4 border-green-500',
  amber: 'border-t-4 border-amber-500',
  red:   'border-t-4 border-red-500',
};

const SCORE_BG: Record<number, string> = {
  1: 'bg-red-600',
  2: 'bg-red-400',
  3: 'bg-amber-500',
  4: 'bg-green-500',
  5: 'bg-green-700',
};

export default function PillarCard({ pillarScore, isSelected, onClick }: PillarCardProps) {
  const pillar = DEF_PILLARS.find((p) => p.id === pillarScore.pillarId);
  const scoreBg = SCORE_BG[Math.round(pillarScore.score)] ?? 'bg-gray-400';

  return (
    <button
      onClick={onClick}
      aria-pressed={isSelected}
      className={[
        'def-card w-full text-left transition-all cursor-pointer',
        RAG_BORDER[pillarScore.ragStatus],
        isSelected
          ? 'ring-2 ring-[#E63946] shadow-md'
          : 'hover:shadow-md',
      ].join(' ')}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="text-xl" aria-hidden="true">{pillar?.icon ?? '📊'}</span>
        <StatusBadge status={pillarScore.ragStatus} size="sm" />
      </div>

      <h3 className="text-def-sm font-bold text-[#1A1A2E] mb-2 leading-snug">
        {pillarScore.pillarName}
      </h3>

      <div className="flex items-center gap-2 mb-2">
        <span className={`score-badge ${scoreBg}`}>
          {pillarScore.score}
        </span>
        <span className="text-def-xs text-gray-500">/ 5</span>
        <TrendIndicator current={pillarScore.score} previous={pillarScore.previousScore} />
      </div>

      <p className="text-def-xs text-gray-500">
        Confidence: {pillarScore.confidence}
      </p>
    </button>
  );
}
