/**
 * Monthly self-audit form — structured questionnaire for Delivery Managers.
 * @module AuditCapture
 */
import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProject } from '../data/mockData';
import type { DEFProject } from '../data/mockData';

type QuestionType = 'rating' | 'boolean' | 'number' | 'text';

interface AuditQuestionDef {
  pillarId: string;
  pillarName: string;
  icon: string;
  questions: Array<{
    id: string;
    text: string;
    type: QuestionType;
    unit?: string;
  }>;
}

const AUDIT_QUESTIONS: AuditQuestionDef[] = [
  {
    pillarId: 'staff-engagement',
    pillarName: 'Staff Engagement & Morale',
    icon: '👥',
    questions: [
      { id: 'se-1', text: 'How would you rate overall team morale this month?', type: 'rating' },
      { id: 'se-2', text: 'Have any team members raised concerns about workload or wellbeing?', type: 'boolean' },
      { id: 'se-3', text: "What is your team's current attrition risk?", type: 'boolean' },
      { id: 'se-4', text: 'Describe any morale initiatives or team building activities this month.', type: 'text' },
    ],
  },
  {
    pillarId: 'delivery-to-plan',
    pillarName: 'Delivery to Plan',
    icon: '📊',
    questions: [
      { id: 'dp-1', text: 'How would you rate delivery progress against the plan this month?', type: 'rating' },
      { id: 'dp-2', text: 'Are there any unresolved schedule variances?', type: 'boolean' },
      { id: 'dp-3', text: 'What is the current schedule variance (+ = ahead, - = behind, in days)?', type: 'number', unit: 'days' },
      { id: 'dp-4', text: 'Are there any cost overruns or budget concerns?', type: 'boolean' },
    ],
  },
  {
    pillarId: 'compliance',
    pillarName: 'Compliance',
    icon: '✅',
    questions: [
      { id: 'co-1', text: 'Are all applicable compliance requirements tracked and documented?', type: 'boolean' },
      { id: 'co-2', text: 'Are there any outstanding compliance gaps or exceptions?', type: 'boolean' },
      { id: 'co-3', text: "How would you rate the team's compliance awareness and adherence?", type: 'rating' },
      { id: 'co-4', text: 'Describe any compliance activities completed this month (audits, reviews, training).', type: 'text' },
    ],
  },
  {
    pillarId: 'best-practice',
    pillarName: 'Best Practice',
    icon: '⭐',
    questions: [
      { id: 'bp-1', text: 'How consistently is the agreed delivery methodology being applied?', type: 'rating' },
      { id: 'bp-2', text: 'Are code reviews, automated testing and CI/CD pipelines in regular use?', type: 'boolean' },
      { id: 'bp-3', text: 'Is user research and design being conducted iteratively?', type: 'boolean' },
      { id: 'bp-4', text: 'Describe any process improvements or retrospective actions taken this month.', type: 'text' },
    ],
  },
  {
    pillarId: 'account-management',
    pillarName: 'Account Management',
    icon: '🤝',
    questions: [
      { id: 'am-1', text: 'How would you rate the quality of the client relationship this month?', type: 'rating' },
      { id: 'am-2', text: 'Have you had strategic conversations about future needs or opportunities?', type: 'boolean' },
      { id: 'am-3', text: 'Are there any identified pipeline opportunities from this engagement?', type: 'boolean' },
      { id: 'am-4', text: 'Describe any account management activities or escalations this month.', type: 'text' },
    ],
  },
  {
    pillarId: 'value-add',
    pillarName: 'Value Add',
    icon: '💎',
    questions: [
      { id: 'va-1', text: 'Have we delivered any value above and beyond the contracted scope this month?', type: 'boolean' },
      { id: 'va-2', text: 'How would you rate the overall value being delivered to the client?', type: 'rating' },
      { id: 'va-3', text: 'Describe specific examples of added value delivered this month.', type: 'text' },
    ],
  },
  {
    pillarId: 'social-value',
    pillarName: 'Social Value',
    icon: '🌱',
    questions: [
      { id: 'sv-1', text: 'Are there active social value commitments on this engagement?', type: 'boolean' },
      { id: 'sv-2', text: 'How on-track are we to meeting our social value commitments?', type: 'rating' },
      { id: 'sv-3', text: 'What social value activities have been completed or are in progress?', type: 'text' },
    ],
  },
  {
    pillarId: 'risk-management',
    pillarName: 'Risk Management',
    icon: '⚠️',
    questions: [
      { id: 'rm-1', text: 'How actively is the risk register being maintained and reviewed?', type: 'rating' },
      { id: 'rm-2', text: 'Are all high/critical risks being actively mitigated?', type: 'boolean' },
      { id: 'rm-3', text: 'What is the current count of open risks at High or Critical severity?', type: 'number', unit: 'risks' },
      { id: 'rm-4', text: 'Describe any new risks identified or risks closed this month.', type: 'text' },
    ],
  },
  {
    pillarId: 'commercial',
    pillarName: 'Commercial',
    icon: '💰',
    questions: [
      { id: 'cm-1', text: 'How would you rate the commercial health of this engagement?', type: 'rating' },
      { id: 'cm-2', text: 'Are we tracking to the agreed revenue forecast?', type: 'boolean' },
      { id: 'cm-3', text: 'What is the current projected margin (as a %)?', type: 'number', unit: '%' },
      { id: 'cm-4', text: 'Describe any commercial changes, scope variations or forecast revisions this month.', type: 'text' },
    ],
  },
];

type AnswerValue = string | number;

export default function AuditCapture() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const project: DEFProject | undefined = projectId ? getProject(projectId) : undefined;

  const totalSteps = AUDIT_QUESTIONS.length;

  // helper: build month key (YYYY-MM)
  const monthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  function loadDraftFromLocal(): { currentStep: number; answers: Record<string, AnswerValue> } | null {
    if (!projectId) return null;
    try {
      const raw = localStorage.getItem(`audit-draft-${projectId}`);
      if (!raw) return null;
      return JSON.parse(raw) as { currentStep: number; answers: Record<string, AnswerValue> };
    } catch {
      return null;
    }
  }

  function prefillFromMock(): Record<string, AnswerValue> {
    const result: Record<string, AnswerValue> = {};
    if (!project || !project.auditHistory || project.auditHistory.length === 0) return result;

    // prefer an audit from the current month, otherwise fall back to the most recent
    const existing = project.auditHistory.find((a) => a.month === monthKey) ?? project.auditHistory[0];
    if (!existing) return result;

    // Map answers by pillarId: take answers for each pillar and map into our question ids in order
    for (const pillarDef of AUDIT_QUESTIONS) {
      const candidate = existing.questions.filter((q) => q.pillarId === pillarDef.pillarId);
      pillarDef.questions.forEach((qDef, idx) => {
        const src = candidate[idx];
        if (src && src.answer !== undefined) {
          // store as string or number
          const a = src.answer as unknown;
          if (typeof a === 'number') result[qDef.id] = a;
          else if (typeof a === 'boolean') result[qDef.id] = a ? 'yes' : 'no';
          else result[qDef.id] = String(a);
        }
      });
    }

    return result;
  }

  const initialDraft = loadDraftFromLocal();

  const [currentStep, setCurrentStep] = useState<number>(initialDraft?.currentStep ?? 0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(() => initialDraft?.answers ?? prefillFromMock());
  const [draftSaved, setDraftSaved] = useState(false);
  const [, setSubmitted] = useState(false);

  useEffect(() => {
    // clear saved indicator after a short delay
    if (!draftSaved) return;
    const t = setTimeout(() => setDraftSaved(false), 1500);
    return () => clearTimeout(t);
  }, [draftSaved]);

  if (!project) {
    return (
      <div className="def-card text-center py-12">
        <p className="text-gray-500">Project not found.</p>
        <button onClick={() => navigate('/projects')} className="def-button mt-4">Back to Portfolio</button>
      </div>
    );
  }

  function saveDraft() {
    if (!projectId) return;
    try {
      localStorage.setItem(`audit-draft-${projectId}`, JSON.stringify({ currentStep, answers }));
      setDraftSaved(true);
    } catch {
      // ignore
    }
  }

  function handleAnswerChange(id: string, value: AnswerValue) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function renderQuestion(q: AuditQuestionDef['questions'][number]) {
    const val = answers[q.id];
    if (q.type === 'rating') {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name={q.id}
                  value={n}
                  checked={val === n}
                  onChange={() => handleAnswerChange(q.id, n)}
                />
                <span className="text-sm">{n}</span>
              </label>
            ))}
          </div>
          <div className="text-def-xs text-gray-500">1 = Very Poor · 3 = Acceptable · 5 = Excellent</div>
        </div>
      );
    }

    if (q.type === 'boolean') {
      return (
        <div className="flex items-center gap-4">
          {[
            { v: 'yes', label: 'Yes' },
            { v: 'partial', label: 'Partial' },
            { v: 'no', label: 'No' },
          ].map((opt) => (
            <label key={opt.v} className="inline-flex items-center gap-2">
              <input
                type="radio"
                name={q.id}
                value={opt.v}
                checked={val === opt.v}
                onChange={() => handleAnswerChange(q.id, opt.v)}
              />
              <span className="text-sm">{opt.label}</span>
            </label>
          ))}
        </div>
      );
    }

    if (q.type === 'number') {
      return (
        <div className="flex items-center gap-2">
          <input
            type="number"
            className="def-input w-40"
            value={val ?? ''}
            onChange={(e) => handleAnswerChange(q.id, e.target.value === '' ? '' : Number(e.target.value))}
          />
          {q.unit && <span className="text-def-sm text-gray-600">{q.unit}</span>}
        </div>
      );
    }

    // text
    return (
      <textarea
        className="def-input"
        rows={4}
        value={(val as string) ?? ''}
        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
      />
    );
  }

  function goNext() {
    if (currentStep < totalSteps - 1) setCurrentStep((s) => s + 1);
    else setCurrentStep(totalSteps); // review
  }

  function goPrev() {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  }

  function submitAudit() {
    setSubmitted(true);
    // For prototype: show success and navigate back to project
    alert('Audit submitted successfully!');
    navigate(`/projects/${projectId}`);
  }

  // Review helper
  function reviewRows() {
    return AUDIT_QUESTIONS.map((p) => {
      const answered = p.questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== '').length;
      const ratingAnswers = p.questions
        .filter((q) => q.type === 'rating')
        .map((q) => answers[q.id])
        .filter((v): v is number => typeof v === 'number');
      const rating = ratingAnswers.length ? (Math.round((ratingAnswers.reduce((s, v) => s + v, 0) / ratingAnswers.length) * 10) / 10) : null;
      return { pillar: p.pillarName, answered, rating };
    });
  }

  const progressPct = Math.round(((Math.min(currentStep + 1, totalSteps) / totalSteps) * 100));

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-def-xs text-gray-500 mb-4">
        <button onClick={() => navigate('/projects')} className="hover:text-[#E63946]">Portfolio</button>
        <span>›</span>
        <button onClick={() => navigate(`/projects/${projectId}`)} className="hover:text-[#E63946]">{project.name}</button>
        <span>›</span>
        <span className="text-[#1A1A2E] font-medium">Monthly Self-Audit</span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A2E]">Monthly Self-Audit</h1>
          <p className="text-gray-500 text-sm">{project.name} · {new Date().toLocaleString('en-GB', { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {/* Audit history */}
      {project.auditHistory.length > 0 && (
        <div className="def-card mb-6">
          <h2 className="text-base font-bold text-[#1A1A2E] mb-3">Previous Audits</h2>
          <div className="space-y-2">
            {project.auditHistory.map((audit) => (
              <div key={audit.month} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-[#1A1A2E]">{audit.month}</p>
                  <p className="text-def-xs text-gray-500">Completed by {audit.completedBy}</p>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                  Complete
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Form / Stepper */}
      <div className="def-card">
        {currentStep < totalSteps ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-def-sm text-gray-600">Step {currentStep + 1} of {totalSteps} — {AUDIT_QUESTIONS[currentStep].pillarName}</p>
                <div className="w-full bg-gray-100 h-2 rounded mt-2 overflow-hidden">
                  <div style={{ width: `${progressPct}%` }} className="bg-[#E63946] h-2" />
                </div>
              </div>
              <div>
                <button onClick={saveDraft} className="def-button--ghost def-button mr-2">Save Draft</button>
                {draftSaved && <span className="text-sm text-green-600">Draft saved</span>}
              </div>
            </div>

            <div className="mb-4">
              <h2 className="text-lg font-bold">{AUDIT_QUESTIONS[currentStep].icon} {AUDIT_QUESTIONS[currentStep].pillarName}</h2>
              <p className="text-def-sm text-gray-600 mt-1">Answer the following questions for this pillar.</p>
            </div>

            <div className="space-y-4">
              {AUDIT_QUESTIONS[currentStep].questions.map((q) => (
                <div key={q.id}>
                  <label className="def-label">{q.text}</label>
                  {renderQuestion(q)}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-6">
              <button onClick={goPrev} disabled={currentStep === 0} className="def-button--ghost def-button">← Previous</button>
              <div className="flex items-center gap-2">
                <button onClick={saveDraft} className="def-button--ghost def-button">Save Draft</button>
                <button onClick={goNext} className="def-button">Next →</button>
              </div>
            </div>
          </div>
        ) : (
          // Review & Submit
          <div>
            <h2 className="text-lg font-bold mb-3">Review & Submit</h2>
            <p className="text-def-sm text-gray-600 mb-4">Check your answers before submitting the audit.</p>

            <table className="def-table mb-4">
              <thead>
                <tr>
                  <th>Pillar</th>
                  <th>Questions answered</th>
                  <th>Rating given</th>
                </tr>
              </thead>
              <tbody>
                {reviewRows().map((r) => (
                  <tr key={r.pillar}>
                    <td>{r.pillar}</td>
                    <td>{r.answered}</td>
                    <td>{r.rating ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between">
              <button onClick={() => setCurrentStep(totalSteps - 1)} className="def-button--ghost def-button">← Back to Edit</button>
              <div>
                <button onClick={submitAudit} className="def-button">Submit Audit</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
