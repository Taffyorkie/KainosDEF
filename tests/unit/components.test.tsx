/**
 * Unit tests for DEF UI components: StatusBadge, TrendIndicator, PillarCard.
 * Uses @testing-library/react in a jsdom environment (configured in vitest.config.ts).
 * No context providers are needed — these components are pure presentational.
 * @module components.test
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import StatusBadge from '../../src/components/ui/StatusBadge';
import TrendIndicator from '../../src/components/ui/TrendIndicator';
import PillarCard from '../../src/components/ui/PillarCard';
import type { PillarScore } from '../../src/data/mockData';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

/** A minimal green pillar score that maps to a known DEF_PILLARS entry */
const greenPillarScore: PillarScore = {
  pillarId:      'compliance',
  pillarName:    'Compliance',
  score:         4,
  previousScore: 3.5,
  ragStatus:     'green',
  confidence:    'High',
  lastUpdated:   '2026-04-01',
};

const amberPillarScore: PillarScore = {
  pillarId:      'delivery-to-plan',
  pillarName:    'Delivery to Plan',
  score:         3,
  previousScore: 3.5,
  ragStatus:     'amber',
  confidence:    'Medium',
  lastUpdated:   '2026-04-01',
};

const redPillarScore: PillarScore = {
  pillarId:      'commercial',
  pillarName:    'Commercial',
  score:         2,
  previousScore: 2.5,
  ragStatus:     'red',
  confidence:    'Low',
  lastUpdated:   '2026-04-01',
};

// ─── StatusBadge ──────────────────────────────────────────────────────────────

describe('StatusBadge', () => {
  it('renders the "Green" label for status=green', () => {
    render(<StatusBadge status="green" />);
    expect(screen.getByText('Green')).toBeInTheDocument();
  });

  it('renders the "Amber" label for status=amber', () => {
    render(<StatusBadge status="amber" />);
    expect(screen.getByText('Amber')).toBeInTheDocument();
  });

  it('renders the "Red" label for status=red', () => {
    render(<StatusBadge status="red" />);
    expect(screen.getByText('Red')).toBeInTheDocument();
  });

  it('applies green styling classes for status=green', () => {
    const { container } = render(<StatusBadge status="green" />);
    const span = container.querySelector('span');
    expect(span?.className).toContain('bg-green-100');
    expect(span?.className).toContain('text-green-800');
  });

  it('applies amber styling classes for status=amber', () => {
    const { container } = render(<StatusBadge status="amber" />);
    const span = container.querySelector('span');
    expect(span?.className).toContain('bg-amber-100');
    expect(span?.className).toContain('text-amber-800');
  });

  it('applies red styling classes for status=red', () => {
    const { container } = render(<StatusBadge status="red" />);
    const span = container.querySelector('span');
    expect(span?.className).toContain('bg-red-100');
    expect(span?.className).toContain('text-red-800');
  });

  it('renders a custom label override when label prop is provided', () => {
    render(<StatusBadge status="green" label="On Track" />);
    expect(screen.getByText('On Track')).toBeInTheDocument();
    // The default 'Green' label is replaced
    expect(screen.queryByText('Green')).not.toBeInTheDocument();
  });

  it('applies sm size class when size=sm', () => {
    const { container } = render(<StatusBadge status="green" size="sm" />);
    const span = container.querySelector('span');
    expect(span?.className).toContain('text-xs');
  });

  it('applies lg size class when size=lg', () => {
    const { container } = render(<StatusBadge status="red" size="lg" />);
    const span = container.querySelector('span');
    expect(span?.className).toContain('text-base');
    expect(span?.className).toContain('font-bold');
  });

  it('renders a bullet dot indicator inside the badge', () => {
    const { container } = render(<StatusBadge status="green" />);
    // The aria-hidden dot span is always rendered
    const hiddenSpan = container.querySelector('[aria-hidden="true"]');
    expect(hiddenSpan).toBeInTheDocument();
    expect(hiddenSpan?.textContent).toBe('●');
  });
});

// ─── TrendIndicator ───────────────────────────────────────────────────────────

describe('TrendIndicator', () => {
  it('renders an up arrow (↑) when current > previous by ≥ 0.05', () => {
    render(<TrendIndicator current={4.5} previous={3.5} />);
    const arrowSpan = document.querySelector('[aria-hidden="true"]');
    expect(arrowSpan?.textContent).toBe('↑');
  });

  it('renders the positive delta value when trending up', () => {
    render(<TrendIndicator current={4.5} previous={3.5} />);
    expect(screen.getByText('+1.0')).toBeInTheDocument();
  });

  it('renders a down arrow (↓) when current < previous by ≥ 0.05', () => {
    render(<TrendIndicator current={2.5} previous={4.0} />);
    const arrowSpan = document.querySelector('[aria-hidden="true"]');
    expect(arrowSpan?.textContent).toBe('↓');
  });

  it('renders the negative delta value when trending down', () => {
    render(<TrendIndicator current={3.0} previous={4.0} />);
    // The component renders '−1.0' (using unicode minus, not hyphen)
    expect(screen.getByText('−1.0')).toBeInTheDocument();
  });

  it('renders a neutral arrow (→) when change is less than 0.05', () => {
    render(<TrendIndicator current={3.02} previous={3.00} />);
    const arrowSpan = document.querySelector('[aria-hidden="true"]');
    expect(arrowSpan?.textContent).toBe('→');
  });

  it('renders "No change" text for negligible movement', () => {
    render(<TrendIndicator current={3.0} previous={3.03} />);
    expect(screen.getByText('No change')).toBeInTheDocument();
  });

  it('renders "No change" when current === previous (diff is exactly 0)', () => {
    render(<TrendIndicator current={4} previous={4} />);
    expect(screen.getByText('No change')).toBeInTheDocument();
  });

  it('applies green styling for an upward trend', () => {
    const { container } = render(<TrendIndicator current={5} previous={3} />);
    const outer = container.querySelector('span');
    expect(outer?.className).toContain('text-green-700');
  });

  it('applies red styling for a downward trend', () => {
    const { container } = render(<TrendIndicator current={2} previous={4} />);
    const outer = container.querySelector('span');
    expect(outer?.className).toContain('text-red-700');
  });

  it('applies gray styling for no change', () => {
    const { container } = render(<TrendIndicator current={3} previous={3} />);
    const outer = container.querySelector('span');
    expect(outer?.className).toContain('text-gray-500');
  });

  it('appends the unit string to the delta when unit prop is provided', () => {
    render(<TrendIndicator current={4} previous={3} unit="%" />);
    expect(screen.getByText('+1.0%')).toBeInTheDocument();
  });
});

// ─── PillarCard ───────────────────────────────────────────────────────────────

describe('PillarCard', () => {
  it('renders the pillar name', () => {
    render(<PillarCard pillarScore={greenPillarScore} />);
    expect(screen.getByText('Compliance')).toBeInTheDocument();
  });

  it('renders the numeric score value', () => {
    render(<PillarCard pillarScore={greenPillarScore} />);
    // Score is shown inside the score-badge span
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('renders a StatusBadge showing the RAG label (green → "Green")', () => {
    render(<PillarCard pillarScore={greenPillarScore} />);
    expect(screen.getByText('Green')).toBeInTheDocument();
  });

  it('renders "Amber" RAG badge for an amber pillar score', () => {
    render(<PillarCard pillarScore={amberPillarScore} />);
    expect(screen.getByText('Amber')).toBeInTheDocument();
  });

  it('renders "Red" RAG badge for a red pillar score', () => {
    render(<PillarCard pillarScore={redPillarScore} />);
    expect(screen.getByText('Red')).toBeInTheDocument();
  });

  it('renders a <button> element (the card is always clickable)', () => {
    const { container } = render(<PillarCard pillarScore={greenPillarScore} />);
    const button = container.querySelector('button');
    expect(button).toBeInTheDocument();
  });

  it('calls onClick when the card button is clicked', () => {
    const handleClick = vi.fn();
    render(<PillarCard pillarScore={greenPillarScore} onClick={handleClick} />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('sets aria-pressed=false when isSelected is false', () => {
    render(<PillarCard pillarScore={greenPillarScore} isSelected={false} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('sets aria-pressed=true when isSelected is true', () => {
    render(<PillarCard pillarScore={greenPillarScore} isSelected={true} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders the confidence level text', () => {
    render(<PillarCard pillarScore={greenPillarScore} />);
    expect(screen.getByText(/Confidence: High/)).toBeInTheDocument();
  });

  it('renders the score-out-of-5 text', () => {
    render(<PillarCard pillarScore={greenPillarScore} />);
    expect(screen.getByText('/ 5')).toBeInTheDocument();
  });

  it('applies a green border class for green RAG status', () => {
    const { container } = render(<PillarCard pillarScore={greenPillarScore} />);
    const button = container.querySelector('button');
    expect(button?.className).toContain('border-green-500');
  });

  it('applies an amber border class for amber RAG status', () => {
    const { container } = render(<PillarCard pillarScore={amberPillarScore} />);
    const button = container.querySelector('button');
    expect(button?.className).toContain('border-amber-500');
  });

  it('applies a red border class for red RAG status', () => {
    const { container } = render(<PillarCard pillarScore={redPillarScore} />);
    const button = container.querySelector('button');
    expect(button?.className).toContain('border-red-500');
  });

  it('applies a ring highlight class when isSelected is true', () => {
    const { container } = render(
      <PillarCard pillarScore={greenPillarScore} isSelected={true} />
    );
    const button = container.querySelector('button');
    expect(button?.className).toContain('ring-2');
  });

  it('does not apply ring highlight when isSelected is false', () => {
    const { container } = render(
      <PillarCard pillarScore={greenPillarScore} isSelected={false} />
    );
    const button = container.querySelector('button');
    expect(button?.className).not.toContain('ring-2');
  });
});
