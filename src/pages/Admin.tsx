/**
 * Admin panel — system configuration, user management, pillar settings.
 * Admin role only.
 * @module Admin
 */
import { useEffect, useMemo, useState } from 'react';
import PageLayout from '../components/layout/PageLayout';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS, type DemoUser } from '../data/demoUsers';
import {
  MOCK_PROJECTS,
  DEF_PILLARS,
  type DEFProject,
} from '../data/mockData';

type UserRole = DemoUser['role'];

type ManagedUser = DemoUser & { status: 'Active' | 'Inactive' };

type ManagedProject = DEFProject & { archived?: boolean };

type QuestionType = 'rating' | 'boolean' | 'number' | 'text';
interface AdminQuestion {
  id: string;
  text: string;
  type: QuestionType;
  unit?: string;
  active: boolean;
}

interface AuditGroup {
  pillarId: string;
  pillarName: string;
  icon: string;
  questions: AdminQuestion[];
}

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  'delivery-manager': 'bg-blue-600 text-white',
  'sector-leader':     'bg-[#002F6C] text-white',
  'account-manager':   'bg-teal-600 text-white',
  pmo:                 'bg-gray-500 text-white',
  admin:               'bg-purple-600 text-white',
};

function formatDate(d?: string) {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return d;
  }
}

function daysUntil(d?: string) {
  if (!d) return Infinity;
  const diff = new Date(d).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function Admin() {
  const { user, isAdmin } = useAuth();

  // Local mutable state (prototype — session-only)
  const [users, setUsers] = useState<ManagedUser[]>(() =>
    DEMO_USERS.map(u => ({ ...u, status: 'Active' }))
  );

  const [projects, setProjects] = useState<ManagedProject[]>(() =>
    MOCK_PROJECTS.map(p => ({ ...p, archived: p.status === 'closed' || p.status === 'paused' }))
  );

  // Tabs
  const TABS = ['users', 'projects', 'configuration', 'audit'] as const;
  type TabId = (typeof TABS)[number];
  const [activeTab, setActiveTab] = useState<TabId>('users');

  // Users tab state
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);

  // Projects tab state
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ManagedProject | null>(null);

  // Configuration state
  const initialWeights: Record<string, number> = useMemo(() => ({
    'staff-engagement': 10,
    'delivery-to-plan': 15,
    'compliance': 12,
    'best-practice': 12,
    'account-management': 10,
    'value-add': 8,
    'social-value': 8,
    'risk-management': 13,
    'commercial': 12,
  }), []);

  const [pillarWeights, setPillarWeights] = useState<Record<string, number>>(initialWeights);
  const [weightsSavedToast, setWeightsSavedToast] = useState(false);

  const [amberThreshold, setAmberThreshold] = useState<number>(3.5);
  const [redThreshold, setRedThreshold] = useState<number>(2.5);
  const [thresholdSaved, setThresholdSaved] = useState(false);

  const [auditFrequency, setAuditFrequency] = useState<'Monthly' | 'Quarterly' | 'Bi-annually'>('Monthly');
  const [auditReminderDay, setAuditReminderDay] = useState<number>(1);
  const [auditSettingsSaved, setAuditSettingsSaved] = useState(false);

  // Audit questions
  const ADMIN_AUDIT_QUESTIONS: AuditGroup[] = useMemo(() => [
    {
      pillarId: 'staff-engagement', pillarName: 'Staff Engagement & Morale', icon: '👥', questions: [
        { id: 'se-1', text: 'How would you rate overall team morale this month?', type: 'rating', active: true },
        { id: 'se-2', text: 'Have any team members raised concerns about workload or wellbeing?', type: 'boolean', active: true },
        { id: 'se-3', text: "What is your team's current attrition risk?", type: 'boolean', active: true },
        { id: 'se-4', text: 'Describe any morale initiatives or team building activities this month.', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'delivery-to-plan', pillarName: 'Delivery to Plan', icon: '📊', questions: [
        { id: 'dp-1', text: 'How would you rate delivery progress against the plan this month?', type: 'rating', active: true },
        { id: 'dp-2', text: 'Are there any unresolved schedule variances?', type: 'boolean', active: true },
        { id: 'dp-3', text: 'What is the current schedule variance (+ = ahead, - = behind, in days)?', type: 'number', unit: 'days', active: true },
        { id: 'dp-4', text: 'Are there any cost overruns or budget concerns?', type: 'boolean', active: true },
      ]
    },
    {
      pillarId: 'compliance', pillarName: 'Compliance', icon: '✅', questions: [
        { id: 'co-1', text: 'Are all applicable compliance requirements tracked and documented?', type: 'boolean', active: true },
        { id: 'co-2', text: 'Are there any outstanding compliance gaps or exceptions?', type: 'boolean', active: true },
        { id: 'co-3', text: "How would you rate the team's compliance awareness and adherence?", type: 'rating', active: true },
        { id: 'co-4', text: 'Describe any compliance activities completed this month (audits, reviews, training).', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'best-practice', pillarName: 'Best Practice', icon: '⭐', questions: [
        { id: 'bp-1', text: 'How consistently is the agreed delivery methodology being applied?', type: 'rating', active: true },
        { id: 'bp-2', text: 'Are code reviews, automated testing and CI/CD pipelines in regular use?', type: 'boolean', active: true },
        { id: 'bp-3', text: 'Is user research and design being conducted iteratively?', type: 'boolean', active: true },
        { id: 'bp-4', text: 'Describe any process improvements or retrospective actions taken this month.', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'account-management', pillarName: 'Account Management', icon: '🤝', questions: [
        { id: 'am-1', text: 'How would you rate the quality of the client relationship this month?', type: 'rating', active: true },
        { id: 'am-2', text: 'Have you had strategic conversations about future needs or opportunities?', type: 'boolean', active: true },
        { id: 'am-3', text: 'Are there any identified pipeline opportunities from this engagement?', type: 'boolean', active: true },
        { id: 'am-4', text: 'Describe any account management activities or escalations this month.', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'value-add', pillarName: 'Value Add', icon: '💎', questions: [
        { id: 'va-1', text: 'Have we delivered any value above and beyond the contracted scope this month?', type: 'boolean', active: true },
        { id: 'va-2', text: 'How would you rate the overall value being delivered to the client?', type: 'rating', active: true },
        { id: 'va-3', text: 'Describe specific examples of added value delivered this month.', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'social-value', pillarName: 'Social Value', icon: '🌱', questions: [
        { id: 'sv-1', text: 'Are there active social value commitments on this engagement?', type: 'boolean', active: true },
        { id: 'sv-2', text: 'How on-track are we to meeting our social value commitments?', type: 'rating', active: true },
        { id: 'sv-3', text: 'What social value activities have been completed or are in progress?', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'risk-management', pillarName: 'Risk Management', icon: '⚠️', questions: [
        { id: 'rm-1', text: 'How actively is the risk register being maintained and reviewed?', type: 'rating', active: true },
        { id: 'rm-2', text: 'Are all high/critical risks being actively mitigated?', type: 'boolean', active: true },
        { id: 'rm-3', text: 'What is the current count of open risks at High or Critical severity?', type: 'number', unit: 'risks', active: true },
        { id: 'rm-4', text: 'Describe any new risks identified or risks closed this month.', type: 'text', active: true },
      ]
    },
    {
      pillarId: 'commercial', pillarName: 'Commercial', icon: '💰', questions: [
        { id: 'cm-1', text: 'How would you rate the commercial health of this engagement?', type: 'rating', active: true },
        { id: 'cm-2', text: 'Are we tracking to the agreed revenue forecast?', type: 'boolean', active: true },
        { id: 'cm-3', text: 'What is the current projected margin (as a %)?', type: 'number', unit: '%', active: true },
        { id: 'cm-4', text: 'Describe any commercial changes, scope variations or forecast revisions this month.', type: 'text', active: true },
      ]
    },
  ], []);

  const [auditGroups, setAuditGroups] = useState<AuditGroup[]>(ADMIN_AUDIT_QUESTIONS);
  const [expandedPillars, setExpandedPillars] = useState<Set<string>>(new Set());
  const [editingQuestion, setEditingQuestion] = useState<{ pillarId: string; question: AdminQuestion } | null>(null);
  const [addingQuestionFor, setAddingQuestionFor] = useState<string | null>(null);

  useEffect(() => {
    // clear save toasts after 2s
    if (weightsSavedToast) setTimeout(() => setWeightsSavedToast(false), 2000);
    if (thresholdSaved) setTimeout(() => setThresholdSaved(false), 2000);
    if (auditSettingsSaved) setTimeout(() => setAuditSettingsSaved(false), 2000);
  }, [weightsSavedToast, thresholdSaved, auditSettingsSaved]);

  if (!isAdmin) {
    return (
      <PageLayout>
        <div className="def-card text-center py-12">
          <p className="text-4xl mb-3" aria-hidden="true">🔒</p>
          <h2 className="text-lg font-bold text-[#1A1A2E] mb-2">Access Restricted</h2>
          <p className="text-gray-500 text-sm">
            This page is only accessible to Kainos Admins.
            {user && ` You are signed in as ${user.name} (${user.role}).`}
          </p>
        </div>
      </PageLayout>
    );
  }

  // ── Users tab helpers ─────────────────────────────────────────────────────
  function toggleUserStatus(id: string) {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' } : u));
  }

  function saveNewUser(payload: { firstName: string; lastName: string; email: string; role: UserRole; assignedProjectIds: string[]; status: 'Active' | 'Inactive' }) {
    const id = `u-${Date.now()}`;
    const name = `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim() || payload.email.split('@')[0];
    const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const allowedProjectIds: string[] | 'all' = payload.assignedProjectIds.length === 0 ? [] : payload.assignedProjectIds;
    const newUser: ManagedUser = { id, name, email: payload.email, role: payload.role, jobTitle: '', initials, allowedProjectIds, defaultProjectId: payload.assignedProjectIds[0] ?? MOCK_PROJECTS[0].id, status: payload.status } as ManagedUser;
    setUsers(prev => [...prev, newUser]);
    setShowAddUserModal(false);
  }

  function saveEditedUser(u: ManagedUser) {
    setUsers(prev => prev.map(x => x.id === u.id ? u : x));
    setEditingUser(null);
  }

  // ── Projects tab helpers ──────────────────────────────────────────────────
  function archiveToggle(projectId: string) {
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, archived: !p.archived } : p));
  }

  function addProject(payload: Partial<ManagedProject>) {
    const id = payload.name ? payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + `-${Date.now()}` : `p-${Date.now()}`;
    const dm = payload.deliveryManager ?? '';
    const am = payload.accountManager ?? '';
    const p: ManagedProject = {
      id,
      name: payload.name ?? 'New Project',
      client: payload.client ?? '',
      sector: payload.sector ?? '',
      accountManager: am,
      deliveryManager: dm,
      status: 'active',
      ragStatus: 'green',
      overallScore: payload.overallScore ?? 3,
      startDate: payload.startDate ?? new Date().toISOString().slice(0, 10),
      contractEndDate: payload.contractEndDate ?? new Date().toISOString().slice(0, 10),
      description: payload.description ?? '',
      pillarScores: [],
      raiddItems: [],
      auditHistory: [],
      archived: false,
    };
    setProjects(prev => [p, ...prev]);
    setShowAddProjectModal(false);
  }

  function saveEditedProject(p: ManagedProject) {
    setProjects(prev => prev.map(x => x.id === p.id ? p : x));
    setEditingProject(null);
  }

  // ── Configuration helpers ────────────────────────────────────────────────
  const weightsTotal = Object.values(pillarWeights).reduce((s, v) => s + Number(v || 0), 0);

  function saveWeights() {
    if (weightsTotal !== 100) return;
    setWeightsSavedToast(true);
  }

  function saveThresholds() {
    setThresholdSaved(true);
  }

  function saveAuditSettings() {
    setAuditSettingsSaved(true);
  }

  // ── Audit Questions helpers ──────────────────────────────────────────────
  function togglePillarExpanded(id: string) {
    setExpandedPillars(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  function toggleQuestionActive(pillarId: string, qid: string) {
    setAuditGroups(prev => prev.map(g => g.pillarId === pillarId ? ({ ...g, questions: g.questions.map(q => q.id === qid ? { ...q, active: !q.active } : q) }) : g));
  }

  function saveQuestionEdit(pillarId: string, updated: AdminQuestion) {
    setAuditGroups(prev => prev.map(g => g.pillarId === pillarId ? ({ ...g, questions: g.questions.map(q => q.id === updated.id ? updated : q) }) : g));
    setEditingQuestion(null);
  }

  function addQuestion(payload: { pillarId: string; text: string; type: QuestionType; unit?: string }) {
    setAuditGroups(prev => prev.map(g => {
      if (g.pillarId !== payload.pillarId) return g;
      // derive prefix (e.g. staff-engagement -> se)
      const prefix = g.pillarId.split(/[-\s]+/).map(p => p[0]).slice(0, 2).join('');
      const existing = g.questions.map(q => q.id).filter(id => id.startsWith(prefix));
      const max = existing.map(id => { const m = id.match(/-(\d+)$/); return m ? Number(m[1]) : 0; }).reduce((a, b) => Math.max(a, b), 0);
      const id = `${prefix}-${max + 1}`;
      const q: AdminQuestion = { id, text: payload.text, type: payload.type, unit: payload.unit, active: true };
      return { ...g, questions: [...g.questions, q] };
    }));
    setAddingQuestionFor(null);
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1A1A2E]">Administration</h1>
        <p className="text-gray-500 text-sm">System configuration and user management</p>
      </div>

      {/* Tab bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2 border-b">
          {TABS.map(t => (
            <button key={t} onClick={() => setActiveTab(t)} role="tab"
              className={[
                'px-4 py-2 text-sm -mb-px',
                activeTab === t ? 'border-b-2 border-[#E63946] text-[#E63946] font-semibold' : 'text-gray-600',
              ].join(' ')}
            >{t.charAt(0).toUpperCase() + t.slice(1)}</button>
          ))}
        </div>
        {activeTab === 'users' && <button onClick={() => setShowAddUserModal(true)} className="def-button">+ Add User</button>}
        {activeTab === 'projects' && <button onClick={() => setShowAddProjectModal(true)} className="def-button">+ Add Project</button>}
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div>
          <div className="def-card mb-4">
            <h2 className="text-base font-bold mb-2">Platform Users</h2>
            <p className="text-sm text-gray-600">Manage users, roles and project access (session-only prototype).</p>
          </div>

          <div className="def-card">
            <div className="overflow-x-auto">
              <table className="def-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Role</th><th>Assigned Projects</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className={u.status === 'Inactive' ? 'opacity-60' : ''}>
                      <td>
                        <div className="font-bold">{u.name}</div>
                      </td>
                      <td className="font-mono text-sm text-gray-600">{u.email}</td>
                      <td>
                        <span className={[ 'px-2 py-0.5 rounded text-xs font-semibold', ROLE_BADGE_CLASS[u.role] ?? 'bg-gray-200 text-gray-700' ].join(' ')}>{u.role}</span>
                      </td>
                      <td>
                        {u.allowedProjectIds === 'all' ? 'All' : (Array.isArray(u.allowedProjectIds) ? u.allowedProjectIds.map(pid => MOCK_PROJECTS.find(p => p.id === pid)?.name ?? pid).join(', ') : '—')}
                      </td>
                      <td>
                        <span className={u.status === 'Active' ? 'px-2 py-0.5 rounded text-xs bg-green-100 text-green-800 font-bold' : 'px-2 py-0.5 rounded text-xs bg-red-100 text-red-800 font-bold'}>{u.status}</span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingUser(u)} className="px-2 py-1 bg-[#005EB8] text-white rounded text-xs">Edit</button>
                          <button onClick={() => toggleUserStatus(u.id)} className={`px-2 py-1 rounded text-xs text-white ${u.status === 'Active' ? 'bg-red-600' : 'bg-green-600'}`}>{u.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Projects Tab */}
      {activeTab === 'projects' && (
        <div>
          <div className="def-card mb-4">
            <h2 className="text-base font-bold mb-2">Project Registry</h2>
            <p className="text-sm text-gray-600">Add and manage projects.</p>
          </div>

          <div className="def-card">
            <div className="overflow-x-auto">
              <table className="def-table">
                <thead>
                  <tr>
                    <th>Project</th><th>Client</th><th>Sector</th><th>Delivery Manager</th><th>Account Manager</th><th>Status</th><th>Start</th><th>Contract End</th><th>Score</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map(p => (
                    <tr key={p.id} className={p.archived ? 'opacity-60' : ''}>
                      <td className="font-bold">{p.name}</td>
                      <td>{p.client}</td>
                      <td><span className="px-2 py-0.5 rounded text-xs bg-[#E8EDEE] text-[#425563]">{p.sector}</span></td>
                      <td>{p.deliveryManager}</td>
                      <td>{p.accountManager}</td>
                      <td>{p.archived ? <span className="px-2 py-0.5 rounded text-xs bg-gray-200 text-gray-700">Archived</span> : <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-800">Active</span>}</td>
                      <td>{formatDate(p.startDate)}</td>
                      <td className={daysUntil(p.contractEndDate) <= 60 ? 'text-red-600 font-bold' : ''}>{formatDate(p.contractEndDate)}</td>
                      <td>
                        <span className={`score-badge score-${Math.max(1, Math.min(5, Math.round(p.overallScore)))}`}>{Math.round(p.overallScore)}</span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingProject(p)} className="px-2 py-1 bg-[#005EB8] text-white rounded text-xs">Edit</button>
                          <button onClick={() => archiveToggle(p.id)} className={`px-2 py-1 rounded text-xs text-white ${p.archived ? 'bg-green-600' : 'bg-gray-600'}`}>{p.archived ? 'Restore' : 'Archive'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Configuration Tab */}
      {activeTab === 'configuration' && (
        <div className="space-y-4">
          <div className="def-card">
            <h3 className="font-bold mb-2">Pillar Weights</h3>
            <p className="text-sm text-gray-600 mb-3">Adjust pillar weighting. Total must equal 100%.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEF_PILLARS.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-40">{p.name}</div>
                  <input type="number" className="def-input w-24" value={pillarWeights[p.id] ?? 0} min={0} max={100}
                    onChange={e => setPillarWeights(prev => ({ ...prev, [p.id]: Math.max(0, Math.min(100, Number(e.target.value || 0))) }))} />
                  <div className="text-sm text-gray-600">%</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <div className={`text-sm font-bold ${weightsTotal !== 100 ? 'text-amber-600' : 'text-green-700'}`}>Total: {weightsTotal}%</div>
                {weightsTotal !== 100 && <div className="text-sm text-amber-600">Total must equal 100%</div>}
              </div>
              <div>
                <button onClick={saveWeights} className="def-button" disabled={weightsTotal !== 100}>Save Weights</button>
                {weightsSavedToast && <span className="ml-3 text-green-700 font-bold">Saved!</span>}
              </div>
            </div>
          </div>

          <div className="def-card">
            <h3 className="font-bold mb-2">RAG Thresholds</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="def-label">Amber threshold</label>
                <input type="number" className="def-input" step={0.1} value={amberThreshold} onChange={e => setAmberThreshold(Number(e.target.value))} />
                <div className="text-sm text-gray-600 mt-1">Scores below {amberThreshold} are Amber</div>
              </div>
              <div>
                <label className="def-label">Red threshold</label>
                <input type="number" className="def-input" step={0.1} value={redThreshold} onChange={e => setRedThreshold(Number(e.target.value))} />
                <div className="text-sm text-gray-600 mt-1">Scores below {redThreshold} are Red</div>
              </div>
              <div>
                <button onClick={saveThresholds} className="def-button">Save Thresholds</button>
                {thresholdSaved && <span className="ml-3 text-green-700 font-bold">Saved!</span>}
              </div>
            </div>
          </div>

          <div className="def-card">
            <h3 className="font-bold mb-2">Audit Settings</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="def-label">Audit frequency</label>
                <div className="flex gap-3">
                  {(['Monthly','Quarterly','Bi-annually'] as const).map(f => (
                    <label key={f} className="inline-flex items-center gap-2"><input type="radio" name="freq" checked={auditFrequency === f} onChange={() => setAuditFrequency(f)} /> <span className="text-sm">{f}</span></label>
                  ))}
                </div>
              </div>
              <div>
                <label className="def-label">Audit reminder day</label>
                <input type="number" className="def-input" min={1} max={28} value={auditReminderDay} onChange={e => setAuditReminderDay(Number(e.target.value))} />
                <div className="text-sm text-gray-600 mt-1">Send reminder on day {auditReminderDay} of each month</div>
              </div>
              <div>
                <button onClick={saveAuditSettings} className="def-button">Save Settings</button>
                {auditSettingsSaved && <span className="ml-3 text-green-700 font-bold">Saved!</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit Questions Tab */}
      {activeTab === 'audit' && (
        <div className="space-y-3">
          {auditGroups.map(group => (
            <div key={group.pillarId} className="def-card">
              <div className="flex items-center justify-between cursor-pointer" onClick={() => togglePillarExpanded(group.pillarId)}>
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{group.icon}</div>
                  <div>
                    <div className="font-bold">{group.pillarName}</div>
                    <div className="text-sm text-gray-600">{group.questions.length} questions</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={(e) => { e.stopPropagation(); setAddingQuestionFor(group.pillarId); }} className="px-3 py-1 bg-[#E63946] text-white rounded text-sm">+ Add Question</button>
                  <div className="text-sm text-gray-500">{expandedPillars.has(group.pillarId) ? '▲' : '▼'}</div>
                </div>
              </div>

              {expandedPillars.has(group.pillarId) && (
                <div className="mt-3">
                  <table className="def-table">
                    <thead><tr><th>ID</th><th>Question</th><th>Type</th><th>Active</th><th>Actions</th></tr></thead>
                    <tbody>
                      {group.questions.map(q => (
                        <tr key={q.id}>
                          <td className="font-mono text-sm text-gray-600">{q.id}</td>
                          <td>{q.text}</td>
                          <td><span className="px-2 py-0.5 rounded text-xs bg-[#E8EDEE] text-[#425563]">{q.type}</span></td>
                          <td>
                            <button onClick={() => toggleQuestionActive(group.pillarId, q.id)} className={`px-2 py-0.5 rounded text-xs ${q.active ? 'bg-green-600 text-white' : 'bg-gray-300 text-gray-700'}`}>{q.active ? 'Active' : 'Inactive'}</button>
                          </td>
                          <td>
                            <button onClick={() => setEditingQuestion({ pillarId: group.pillarId, question: q })} className="px-2 py-1 bg-[#005EB8] text-white rounded text-xs">Edit</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAddUserModal(false)} />
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-xl z-10">
            <h3 className="font-bold mb-3">Add User</h3>
            <AddUserForm onCancel={() => setShowAddUserModal(false)} onSubmit={saveNewUser} projects={MOCK_PROJECTS} />
          </div>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditingUser(null)} />
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-xl z-10">
            <h3 className="font-bold mb-3">Edit User</h3>
            <EditUserForm user={editingUser} projects={MOCK_PROJECTS} onCancel={() => setEditingUser(null)} onSave={saveEditedUser} />
          </div>
        </div>
      )}

      {showAddProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAddProjectModal(false)} />
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-2xl z-10">
            <h3 className="font-bold mb-3">Add Project</h3>
            <AddProjectForm onCancel={() => setShowAddProjectModal(false)} onSubmit={addProject} users={users} projects={projects} />
          </div>
        </div>
      )}

      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditingProject(null)} />
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-2xl z-10">
            <h3 className="font-bold mb-3">Edit Project</h3>
            <EditProjectForm project={editingProject} onCancel={() => setEditingProject(null)} onSave={saveEditedProject} users={users} />
          </div>
        </div>
      )}

      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditingQuestion(null)} />
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-xl z-10">
            <h3 className="font-bold mb-3">Edit Question</h3>
            <EditQuestionForm initial={editingQuestion.question} onCancel={() => setEditingQuestion(null)} onSave={(q) => saveQuestionEdit(editingQuestion.pillarId, q)} />
          </div>
        </div>
      )}

      {addingQuestionFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAddingQuestionFor(null)} />
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-xl z-10">
            <h3 className="font-bold mb-3">Add Question</h3>
            <AddQuestionForm pillarId={addingQuestionFor} pillars={auditGroups} onCancel={() => setAddingQuestionFor(null)} onSubmit={addQuestion} />
          </div>
        </div>
      )}
    </PageLayout>
  );
}

// ── Forms (small presentational components) ─────────────────────────────────
function AddUserForm({ onCancel, onSubmit, projects }: { onCancel: () => void; onSubmit: (payload: { firstName: string; lastName: string; email: string; role: UserRole; assignedProjectIds: string[]; status: 'Active' | 'Inactive' }) => void; projects: DEFProject[] }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('delivery-manager');
  const [assigned, setAssigned] = useState<string[]>([]);
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  function toggleProject(id: string) { setAssigned(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]); }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">First name</label><input className="def-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
        <div><label className="def-label">Last name</label><input className="def-input" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
      </div>
      <div><label className="def-label">Email</label><input className="def-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div><label className="def-label">Role</label><select className="def-select" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
        <option value="admin">Admin</option>
        <option value="sector-leader">Sector Leader</option>
        <option value="account-manager">Account Manager</option>
        <option value="delivery-manager">Delivery Manager</option>
        <option value="pmo">PMO</option>
      </select></div>
      <div>
        <label className="def-label">Assigned projects</label>
        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border p-2 rounded">
          {projects.map(p => (
            <label key={p.id} className="flex items-center gap-2"><input type="checkbox" checked={assigned.includes(p.id)} onChange={() => toggleProject(p.id)} className="w-4 h-4" /> <span className="text-sm">{p.name}</span></label>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3"><label className="def-label">Status</label><select className="def-select w-40" value={status} onChange={e => setStatus(e.target.value as 'Active'|'Inactive')}><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="nhsuk-button nhsuk-button--secondary">Cancel</button>
        <button onClick={() => onSubmit({ firstName, lastName, email, role, assignedProjectIds: assigned, status })} disabled={!email || !firstName} className="def-button">Add User</button>
      </div>
    </div>
  );
}

function EditUserForm({ user, onCancel, onSave, projects }: { user: ManagedUser; onCancel: () => void; onSave: (u: ManagedUser) => void; projects: DEFProject[] }) {
  const [form, setForm] = useState<ManagedUser>(user);
  function toggleProject(id: string) { setForm(prev => ({ ...prev, allowedProjectIds: Array.isArray(prev.allowedProjectIds) ? (prev.allowedProjectIds.includes(id) ? prev.allowedProjectIds.filter(x => x !== id) : [...prev.allowedProjectIds, id]) : [id] } as ManagedUser)); }
  return (
    <div className="space-y-3">
      <div><label className="def-label">Full name</label><input className="def-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
      <div><label className="def-label">Email</label><input className="def-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
      <div><label className="def-label">Role</label><select className="def-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserRole })}>
        <option value="admin">Admin</option>
        <option value="sector-leader">Sector Leader</option>
        <option value="account-manager">Account Manager</option>
        <option value="delivery-manager">Delivery Manager</option>
        <option value="pmo">PMO</option>
      </select></div>
      <div>
        <label className="def-label">Assigned projects</label>
        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border p-2 rounded">
          {projects.map(p => (
            <label key={p.id} className="flex items-center gap-2"><input type="checkbox" checked={Array.isArray(form.allowedProjectIds) ? form.allowedProjectIds.includes(p.id) : false} onChange={() => toggleProject(p.id)} className="w-4 h-4" /> <span className="text-sm">{p.name}</span></label>
          ))}
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="nhsuk-button nhsuk-button--secondary">Cancel</button>
        <button onClick={() => onSave(form)} className="def-button">Save</button>
      </div>
    </div>
  );
}

function AddProjectForm({ onCancel, onSubmit, users }: { onCancel: () => void; onSubmit: (p: Partial<ManagedProject>) => void; users: ManagedUser[]; projects: ManagedProject[] }) {
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [sector, setSector] = useState('');
  const [deliveryManager, setDeliveryManager] = useState('');
  const [accountManager, setAccountManager] = useState('');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [contractEndDate, setContractEndDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');

  return (
    <div className="space-y-3">
      <div><label className="def-label">Project name</label><input className="def-input" value={name} onChange={e => setName(e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">Client</label><input className="def-input" value={client} onChange={e => setClient(e.target.value)} /></div>
        <div><label className="def-label">Sector</label><input className="def-input" value={sector} onChange={e => setSector(e.target.value)} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">Delivery Manager</label><select className="def-select" value={deliveryManager} onChange={e => setDeliveryManager(e.target.value)}>
          <option value="">—</option>
          {users.filter(u => u.role === 'delivery-manager').map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
        </select></div>
        <div><label className="def-label">Account Manager</label><select className="def-select" value={accountManager} onChange={e => setAccountManager(e.target.value)}>
          <option value="">—</option>
          {users.filter(u => u.role === 'account-manager').map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
        </select></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">Start date</label><input className="def-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
        <div><label className="def-label">Planned end</label><input className="def-input" type="date" value={contractEndDate} onChange={e => setContractEndDate(e.target.value)} /></div>
      </div>
      <div><label className="def-label">Description</label><textarea className="def-input" rows={3} value={description} onChange={e => setDescription(e.target.value)} /></div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="nhsuk-button nhsuk-button--secondary">Cancel</button>
        <button onClick={() => onSubmit({ name, client, sector, deliveryManager, accountManager, startDate, contractEndDate, description })} disabled={!name} className="def-button">Add Project</button>
      </div>
    </div>
  );
}

function EditProjectForm({ project, onCancel, onSave, users }: { project: ManagedProject; onCancel: () => void; onSave: (p: ManagedProject) => void; users: ManagedUser[] }) {
  const [form, setForm] = useState<ManagedProject>(project);
  return (
    <div className="space-y-3">
      <div><label className="def-label">Project name</label><input className="def-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">Client</label><input className="def-input" value={form.client} onChange={e => setForm({ ...form, client: e.target.value })} /></div>
        <div><label className="def-label">Sector</label><input className="def-input" value={form.sector} onChange={e => setForm({ ...form, sector: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">Delivery Manager</label><select className="def-select" value={form.deliveryManager} onChange={e => setForm({ ...form, deliveryManager: e.target.value })}>
          <option value="">—</option>
          {users.filter(u => u.role === 'delivery-manager').map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
        </select></div>
        <div><label className="def-label">Account Manager</label><select className="def-select" value={form.accountManager} onChange={e => setForm({ ...form, accountManager: e.target.value })}>
          <option value="">—</option>
          {users.filter(u => u.role === 'account-manager').map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
        </select></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="def-label">Start date</label><input className="def-input" type="date" value={form.startDate.slice(0, 10)} onChange={e => setForm({ ...form, startDate: e.target.value })} /></div>
        <div><label className="def-label">Planned end</label><input className="def-input" type="date" value={form.contractEndDate.slice(0, 10)} onChange={e => setForm({ ...form, contractEndDate: e.target.value })} /></div>
      </div>
      <div><label className="def-label">Description</label><textarea className="def-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="nhsuk-button nhsuk-button--secondary">Cancel</button>
        <button onClick={() => onSave(form)} className="def-button">Save</button>
      </div>
    </div>
  );
}

function EditQuestionForm({ initial, onCancel, onSave }: { initial: AdminQuestion; onCancel: () => void; onSave: (q: AdminQuestion) => void }) {
  const [q, setQ] = useState<AdminQuestion>(initial);
  return (
    <div className="space-y-3">
      <div><label className="def-label">Question ID</label><div className="font-mono text-sm text-gray-600">{q.id}</div></div>
      <div><label className="def-label">Text</label><textarea className="def-input" rows={3} value={q.text} onChange={e => setQ({ ...q, text: e.target.value })} /></div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="nhsuk-button nhsuk-button--secondary">Cancel</button>
        <button onClick={() => onSave(q)} className="def-button">Save</button>
      </div>
    </div>
  );
}

function AddQuestionForm({ pillarId, pillars, onCancel, onSubmit }: { pillarId: string; pillars: AuditGroup[]; onCancel: () => void; onSubmit: (payload: { pillarId: string; text: string; type: QuestionType; unit?: string }) => void }) {
  const [text, setText] = useState('');
  const [type, setType] = useState<QuestionType>('rating');
  const [unit, setUnit] = useState('');
  const [pillar, setPillar] = useState(pillarId);
  return (
    <div className="space-y-3">
      <div><label className="def-label">Pillar</label><select className="def-select" value={pillar} onChange={e => setPillar(e.target.value)}>{pillars.map(p => <option key={p.pillarId} value={p.pillarId}>{p.pillarName}</option>)}</select></div>
      <div><label className="def-label">Question text</label><textarea className="def-input" rows={3} value={text} onChange={e => setText(e.target.value)} /></div>
      <div><label className="def-label">Type</label><select className="def-select" value={type} onChange={e => setType(e.target.value as QuestionType)}><option value="rating">Rating</option><option value="boolean">Boolean</option><option value="number">Number</option><option value="text">Text</option></select></div>
      {type === 'number' && <div><label className="def-label">Unit</label><input className="def-input" value={unit} onChange={e => setUnit(e.target.value)} placeholder="e.g. % or days" /></div>}
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="nhsuk-button nhsuk-button--secondary">Cancel</button>
        <button onClick={() => onSubmit({ pillarId: pillar, text, type, unit: unit || undefined })} disabled={!text} className="def-button">Add Question</button>
      </div>
    </div>
  );
}
