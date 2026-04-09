/**
 * Deep-dive on one pillar for a project.
 * @module PillarDetail
 */
import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProject, DEF_PILLARS, ragFromScore } from '../data/mockData';
import type { RagStatus } from '../data/mockData';
import StatusBadge from '../components/ui/StatusBadge';
import TrendIndicator from '../components/ui/TrendIndicator';

interface SubDimension {
  id: string;
  name: string;
  score: number; // 1-5
  ragStatus: RagStatus;
  dataSource: 'Manual Entry' | 'Integrated' | 'Estimated';
  lastUpdated: string;
}

function formatDateISO(dateIso: string) {
  try {
    const d = new Date(dateIso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateIso;
  }
}

function clampScore(v: number) {
  return Math.round(Math.max(1, Math.min(5, v)) * 10) / 10;
}

function generateDefaultSubDimensions(pillarId: string, baseScore: number, lastUpdated: string): SubDimension[] {
  const names: Record<string, string[]> = {
    'staff-engagement': ['Team morale', 'Workload balance', 'Retention risk', 'Recognition & reward'],
    'delivery-to-plan': ['Sprint predictability', 'Backlog health', 'Dependency management', 'Release quality'],
    'compliance': ['Policies & controls', 'Audit readiness', 'Security posture', 'Training & awareness'],
    'best-practice': ['Code quality', 'Automated testing', 'CI/CD maturity', 'Design & research'],
    'account-management': ['Client communication', 'Value roadmap', 'Escalation handling', 'Commercial insight'],
    'value-add': ['Innovation delivered', 'Extra features', 'Time-to-value', 'Opportunity capture'],
    'social-value': ['Community engagement', 'Inclusion activity', 'Environmental impact', 'Volunteer hours'],
    'risk-management': ['Risk register', 'Mitigations', 'Issue closure', 'Risk reviews'],
    'commercial': ['Forecast accuracy', 'Margin health', 'Invoicing timeliness', 'Cost control'],
  };

  const chosen = names[pillarId] ?? [`${pillarId} area 1`, `${pillarId} area 2`, `${pillarId} area 3`, `${pillarId} area 4`];

  return chosen.map((n, i) => {
    const score = clampScore(baseScore + (i - 1.5) * 0.25);
    const dataSource: SubDimension['dataSource'] = i % 3 === 0 ? 'Manual Entry' : i % 3 === 1 ? 'Integrated' : 'Estimated';
    return {
      id: `${pillarId}-sd-${i + 1}`,
      name: n,
      score,
      ragStatus: ragFromScore(score),
      dataSource,
      lastUpdated,
    };
  });
}

export default function PillarDetail() {
  const { projectId, pillarId } = useParams<{ projectId: string; pillarId: string }>();
  const navigate = useNavigate();
  const project = projectId ? getProject(projectId) : undefined;
  const pillarDef = DEF_PILLARS.find((p) => p.id === pillarId);
  const pillarScore = project?.pillarScores.find((ps) => ps.pillarId === pillarId);

  // All hooks must be called unconditionally — before any early return (React rules-of-hooks)
  // Sub-dimensions: read from pillarScore.subDimensions if present, otherwise generate sensible defaults
  const initialSubDims = useMemo(
    () => {
      if (!pillarScore || !pillarDef) return [];
      const existingSubDims = (pillarScore as unknown as { subDimensions?: SubDimension[] }).subDimensions;
      return existingSubDims ?? generateDefaultSubDimensions(pillarDef.id, pillarScore.score, pillarScore.lastUpdated);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [subDims, setSubDims] = useState<SubDimension[]>(initialSubDims);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number | ''>('');

  if (!project || !pillarScore || !pillarDef) {
    return (
      <div className="def-card text-center py-12">
        <p className="text-gray-500">Pillar not found.</p>
        <button onClick={() => navigate(`/projects/${projectId}`)} className="def-button mt-4">
          Back to Project
        </button>
      </div>
    );
  }

  function startEdit(id: string) {
    const sd = subDims.find((s) => s.id === id);
    setEditingId(id);
    setEditValue(sd ? sd.score : '');
  }

  function saveEdit(id: string) {
    if (editValue === '') return;
    const newScore = clampScore(Number(editValue));
    setSubDims((prev) => prev.map((s) => (s.id === id ? { ...s, score: newScore, ragStatus: ragFromScore(newScore), lastUpdated: new Date().toISOString().slice(0, 10) } : s)));
    setEditingId(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditValue('');
  }

  // Score history: derive 6 months from lastUpdated and previousScore/current
  function buildHistory() {
    const cur = pillarScore!.score;
    const prev = pillarScore!.previousScore;
    // newest-first array
    const arr: number[] = [];
    // arr[0] newest, arr[1] prev, arr[2..5] older extrapolated
    arr[0] = clampScore(cur);
    arr[1] = clampScore(prev);
    for (let i = 2; i < 6; i++) {
      // step older months down slightly from prev
      arr[i] = clampScore(prev - (i - 1) * 0.15);
    }

    // build month labels
    const labels: string[] = [];
    const base = new Date(pillarScore!.lastUpdated);
    for (let i = 0; i < 6; i++) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      labels.push(d.toLocaleString('en-GB', { month: 'short', year: 'numeric' }));
    }

    return labels.map((label, idx) => ({ label, score: arr[idx], rag: ragFromScore(arr[idx]), change: idx < 5 ? (arr[idx] > arr[idx + 1] ? '↑' : arr[idx] < arr[idx + 1] ? '↓' : '→') : '' }));
  }

  const history = buildHistory();

  const AI_SUGGESTIONS: Record<string, string[]> = {
    'staff-engagement': [
      'Consider running a team retrospective to surface hidden concerns.',
      'Review workload distribution and reallocate tasks to address morale dips.',
      'Schedule regular 1:1s with at-risk team members and document follow-ups.',
    ],
    'delivery-to-plan': [
      'Hold a mid-sprint replan to remove low-value work and rebase commitments.',
      'Strengthen dependency tracking with a weekly integration checkpoint.',
      'Introduce a lightweight release checklist to reduce rework during cutover.',
    ],
    'compliance': [
      'Run a focused compliance sweep to close outstanding high-priority items.',
      'Assign clear owners for each control and set review cadence in the calendar.',
      'Document compliance evidence in a single shared folder for audit readiness.',
    ],
    'best-practice': [
      'Increase automated test coverage on critical paths to reduce regression risk.',
      'Enforce a short code review SLA and track review times.',
      'Run a design critique session to align UX decisions with users and stakeholders.',
    ],
    'account-management': [
      'Schedule a strategic roadmap session with the client to align expectations.',
      'Share monthly value reports highlighting delivered outcomes and next steps.',
      'Proactively surface risks and mitigations to the client with proposed actions.',
    ],
    'value-add': [
      'Identify one small pilot that demonstrates measurable value within 2 weeks.',
      'Capture and share case studies of value delivered to build internal momentum.',
      'Host a short workshop to brainstorm low-cost innovations aligned to client needs.',
    ],
    'social-value': [
      'Map current activities to social value commitments and report progress monthly.',
      'Partner with a local organisation for a short volunteer event tied to the project.',
      'Include social value outcomes in sprint demos to raise visibility with the client.',
    ],
    'risk-management': [
      'Review the top 5 risks with owners and confirm mitigations weekly.',
      'Add clear acceptance criteria for high-severity risks to measure closure.',
      'Run a risk heatmap session to reprioritise mitigations based on impact and likelihood.',
    ],
    'commercial': [
      'Reconcile forecast vs actual weekly and escalate material variances early.',
      'Identify quick commercial wins (change requests or scope re-phasing) to protect margin.',
      'Review invoicing cadence and clear blockers to timely billing with finance.',
    ],
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-def-xs text-gray-500 mb-4 flex-wrap">
        <button onClick={() => navigate('/projects')} className="hover:text-[#E63946]">Portfolio</button>
        <span>›</span>
        <button onClick={() => navigate(`/projects/${projectId}`)} className="hover:text-[#E63946]">{project.name}</button>
        <span>›</span>
        <span className="text-[#1A1A2E] font-medium">{pillarDef.name}</span>
      </div>

      {/* Header */}
      <div className="def-card mb-6">
        <div className="flex items-start gap-4">
          <span className="text-4xl" aria-hidden="true">{pillarDef.icon}</span>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-[#1A1A2E]">{pillarDef.name}</h1>
              <StatusBadge status={pillarScore.ragStatus} size="md" />
            </div>
            <p className="text-gray-500 text-sm mb-3">{pillarDef.description}</p>
            <div className="flex items-center gap-6">
              <div>
                <p className="text-3xl font-black text-[#1A1A2E]">{pillarScore.score}<span className="text-base font-normal text-gray-400">/5</span></p>
                <p className="text-def-xs text-gray-500">Current score</p>
              </div>
              <div>
                <TrendIndicator current={pillarScore.score} previous={pillarScore.previousScore} />
                <p className="text-def-xs text-gray-500">vs last month ({pillarScore.previousScore}/5)</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700">{pillarScore.confidence}</p>
                <p className="text-def-xs text-gray-500">Data confidence</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-dimensions grid */}
      <h2 className="text-lg font-bold text-[#1A1A2E] mb-3">Sub-dimensions</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {subDims.map((sd) => {
          const barPct = `${(sd.score / 5) * 100}%`;
          const color = sd.score >= 4 ? 'bg-green-500' : sd.score >= 3 ? 'bg-amber-500' : 'bg-red-500';
          return (
            <div key={sd.id} className="def-card">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-def-sm font-bold text-[#1A1A2E] mb-1">{sd.name}</h3>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-36">
                      <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                        <div style={{ width: barPct }} className={`${color} h-3 rounded-full`} />
                      </div>
                      <div className="text-def-xs text-gray-500 mt-1">{sd.score} / 5</div>
                    </div>
                    <StatusBadge status={sd.ragStatus} size="sm" />
                  </div>
                  <div className="flex items-center gap-2 text-def-xs text-gray-500">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600">{sd.dataSource}</span>
                    <span>·</span>
                    <span>Last updated {formatDateISO(sd.lastUpdated)}</span>
                  </div>
                </div>

                <div className="ml-4">
                  {sd.dataSource === 'Manual Entry' && editingId !== sd.id && (
                    <button onClick={() => startEdit(sd.id)} className="def-button--ghost def-button text-sm">✏️ Edit</button>
                  )}

                  {editingId === sd.id && (
                    <div className="mt-2">
                      <input
                        aria-label={`Edit score for ${sd.name}`}
                        type="number"
                        min={1}
                        max={5}
                        step={0.1}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value === '' ? '' : Number(e.target.value))}
                        className="def-input mb-2"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => saveEdit(sd.id)} className="def-button text-sm">Save</button>
                        <button onClick={cancelEdit} className="def-button--ghost def-button text-sm">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Score history table */}
      <div className="def-card mb-6">
        <h2 className="text-base font-bold text-[#1A1A2E] mb-3">Score history — last 6 months</h2>
        <table className="def-table">
          <thead>
            <tr>
              <th>Month</th>
              <th>Score</th>
              <th>RAG</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.label}>
                <td>{h.label}</td>
                <td>{h.score}</td>
                <td><StatusBadge status={h.rag} size="sm" /></td>
                <td className="text-center">{h.change}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Evidence & Notes */}
      <div className="def-card mb-6">
        <h2 className="text-base font-bold text-[#1A1A2E] mb-3">DM Notes & Evidence</h2>
        <NotesSection project={project} pillarId={pillarDef.id} />
      </div>

      {/* AI Suggestions */}
      <div className="def-card border-2 border-kainos-navy p-4">
        <h3 className="text-base font-bold mb-2">💡 AI Improvement Suggestions</h3>
        <ul className="list-disc pl-5 space-y-2 text-def-sm text-gray-700">
          {(AI_SUGGESTIONS[pillarDef.id] ?? ['No suggestions available']).map((sug, i) => (
            <li key={i}>{sug}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function NotesSection({ project, pillarId: _pillarId }: { project: import('../data/mockData').DEFProject; pillarId: string }) {
  const lastAudit = project.auditHistory?.[0];
  const initial = lastAudit?.overallNotes ?? '';
  const [notes, setNotes] = useState<string>(initial);
  const [saved, setSaved] = useState(false);

  function save() {
    // Persist only to local component state for prototype
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <div>
      <label className="def-label">DM Notes & Evidence</label>
      <textarea className="def-input mb-3" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex items-center gap-3 mb-4">
        <button onClick={save} className="def-button">Save Notes</button>
        {saved && <span className="text-sm text-green-600">Saved</span>}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-def-sm text-gray-500">No evidence documents attached</p>
        <button className="def-button--ghost def-button text-sm">+ Attach Evidence</button>
      </div>
    </div>
  );
}
