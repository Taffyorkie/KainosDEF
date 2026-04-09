/**
 * Action Tracker — leadership actions from escalations and RAIDD items.
 * @module ActionTracker
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MOCK_PROJECTS } from '../data/mockData';

type Priority = 'P1' | 'P2' | 'P3';
type Status = 'Not Started' | 'In Progress' | 'Open' | 'Closed';

interface Action {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  source: string;
  owner: string;
  dueDate: string; // ISO YYYY-MM-DD
  priority: Priority;
  status: Status;
  description?: string;
  closedDate?: string; // ISO
}

const MOCK_ACTIONS: Action[] = [
  {
    id: 'ACT-001',
    title: 'Arrange emergency morale intervention for MOJ Case Management team',
    projectId: 'moj-cms',
    projectName: 'MOJ Case Management',
    source: 'Sector Leadership Review — March 2025',
    owner: 'Sarah Chen',
    dueDate: '2025-04-15',
    priority: 'P1',
    status: 'In Progress',
    description:
      'Team morale has dropped significantly. DM to arrange team day and 1:1s with at-risk staff.',
  },
  {
    id: 'ACT-002',
    title: 'Escalate HMRC MTD delivery variance to Programme Director',
    projectId: 'hmrc-mtd',
    projectName: 'HMRC MTD Platform',
    source: 'Sector Leadership Review — March 2025',
    owner: 'James Walker',
    dueDate: '2025-03-28',
    priority: 'P1',
    status: 'Open',
    description:
      'Schedule slippage requires PD-level attention. Arrange call with client PD and Kainos PD.',
  },
  {
    id: 'ACT-003',
    title: 'Commission commercial health review for DVLA project',
    projectId: 'dvla-vehicle',
    projectName: 'DVLA Vehicle Services',
    source: 'Sector Leadership Review — March 2025',
    owner: 'Rachel Morrison',
    dueDate: '2025-04-30',
    priority: 'P2',
    status: 'Not Started',
    description:
      'Margin has been declining for 3 months. Finance business partner to review cost structure.',
  },
  {
    id: 'ACT-004',
    title: 'Update social value tracking template for Home Office',
    projectId: 'ho-border',
    projectName: 'Home Office Border Systems',
    source: 'Sector Leadership Review — February 2025',
    owner: 'Tom Bradley',
    dueDate: '2025-03-31',
    priority: 'P2',
    status: 'Closed',
    description: 'Social value commitments need to be transferred to new tracking format.',
  },
  {
    id: 'ACT-005',
    title: 'Conduct account management review with NHS Digital Workforce client',
    projectId: 'nhs-workforce',
    projectName: 'NHS Digital Workforce',
    source: 'Sector Leadership Review — March 2025',
    owner: 'Emma Thompson',
    dueDate: '2025-04-20',
    priority: 'P2',
    status: 'In Progress',
    description:
      'Explore additional opportunities within the NHS account given strong delivery performance.',
  },
  {
    id: 'ACT-006',
    title: 'Review and update risk register for Companies House project',
    projectId: 'ch-digital',
    projectName: 'Companies House Digital Services',
    source: 'Sector Leadership Review — March 2025',
    owner: 'David Park',
    dueDate: '2025-04-10',
    priority: 'P3',
    status: 'Open',
    description:
      'Several risks are marked as mitigated but not formally closed. DM to review and update.',
  },
];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function endOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function parseISODate(dateStr: string) {
  // Accept YYYY-MM-DD
  return new Date(dateStr + 'T00:00:00');
}

function formatDateHuman(dateStr: string) {
  const d = parseISODate(dateStr);
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ActionTracker(): JSX.Element {
  const navigate = useNavigate();
  const [actions, setActions] = useState<Action[]>(MOCK_ACTIONS);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | Priority>('All');
  const [ownerQuery, setOwnerQuery] = useState<string>('');

  const [showNewModal, setShowNewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editing, setEditing] = useState<Action | null>(null);

  const today = startOfDay(new Date());

  const totals = useMemo(() => {
    const totalOpen = actions.filter((a) => a.status !== 'Closed').length;
    const overdue = actions.filter((a) => parseISODate(a.dueDate) < today && a.status !== 'Closed').length;
    const dueThisWeek = actions.filter((a) => {
      const d = parseISODate(a.dueDate);
      const within = d >= today && d <= endOfDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7));
      return within;
    }).length;
    const completedThisMonth = actions.filter((a) => {
      if (a.status !== 'Closed' || !a.closedDate) return false;
      const cd = parseISODate(a.closedDate);
      return cd.getFullYear() === today.getFullYear() && cd.getMonth() === today.getMonth();
    }).length;
    return { totalOpen, overdue, dueThisWeek, completedThisMonth };
  }, [actions, today]);

  const filtered = actions.filter((a) => {
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && a.priority !== priorityFilter) return false;
    if (ownerQuery.trim() !== '' && !a.owner.toLowerCase().includes(ownerQuery.toLowerCase())) return false;
    return true;
  });

  // Helpers for badges
  const priorityBadge = (p: Priority) => {
    const base = 'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold text-white';
    if (p === 'P1') return <span className={`${base} bg-red-500`}>{p}</span>;
    if (p === 'P2') return <span className={`${base} bg-amber-500`}>{p}</span>;
    return <span className={`${base} bg-blue-500`}>{p}</span>;
  };

  const statusLabel = (s: Status) => {
    const base = 'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold';
    if (s === 'Closed') return <span className={`${base} bg-green-100 text-green-800`}>{s}</span>;
    if (s === 'In Progress') return <span className={`${base} bg-blue-100 text-blue-800`}>{s}</span>;
    if (s === 'Not Started') return <span className={`${base} bg-gray-100 text-gray-800`}>{s}</span>;
    return <span className={`${base} bg-yellow-100 text-amber-800`}>{s}</span>;
  };

  // Create action helpers
  function openNewModal() {
    setShowNewModal(true);
  }

  function closeModals() {
    setShowNewModal(false);
    setShowEditModal(false);
    setEditing(null);
  }

  function handleCreateAction(newAction: Omit<Action, 'id' | 'projectName' | 'closedDate'>) {
    const id = `ACT-${String(Date.now())}`;
    const project = MOCK_PROJECTS.find((p) => p.id === newAction.projectId);
    const action: Action = {
      id,
      projectName: project?.name ?? 'Unknown Project',
      closedDate: undefined,
      ...newAction,
    } as Action;
    setActions((s) => [action, ...s]);
    closeModals();
  }

  function handleSaveAction(updated: Action) {
    setActions((s) => s.map((a) => (a.id === updated.id ? updated : a)));
    closeModals();
  }

  function openEdit(action: Action) {
    setEditing(action);
    setShowEditModal(true);
  }

  function handleCloseAction(id: string) {
    const closedAt = new Date();
    const iso = `${closedAt.getFullYear()}-${String(closedAt.getMonth() + 1).padStart(2, '0')}-${String(
      closedAt.getDate()
    ).padStart(2, '0')}`;
    setActions((s) => s.map((a) => (a.id === id ? { ...a, status: 'Closed', closedDate: iso } : a)));
    closeModals();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A2E]">Action Tracker</h1>
          <p className="text-gray-500 text-sm">Leadership actions from escalations and RAIDD items</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={openNewModal} className="def-button">+ New Action</button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
        <div className="def-card">
          <div className="text-sm text-gray-500">Total Open Actions</div>
          <div className="text-2xl font-bold">{totals.totalOpen}</div>
        </div>
        <div className={`def-card ${totals.overdue > 0 ? 'border-l-4 border-red-500' : ''}`}>
          <div className="text-sm text-gray-500">Overdue</div>
          <div className="text-2xl font-bold text-red-600">{totals.overdue}</div>
        </div>
        <div className={`def-card ${totals.dueThisWeek > 0 ? 'border-l-4 border-amber-400' : ''}`}>
          <div className="text-sm text-gray-500">Due This Week</div>
          <div className="text-2xl font-bold text-amber-600">{totals.dueThisWeek}</div>
        </div>
        <div className={`def-card ${totals.completedThisMonth > 0 ? 'border-l-4 border-green-500' : ''}`}>
          <div className="text-sm text-gray-500">Completed This Month</div>
          <div className="text-2xl font-bold text-green-600">{totals.completedThisMonth}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="def-card mb-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-sm font-semibold mr-2">Status:</div>
          {(['All', 'Open', 'Not Started', 'In Progress', 'Closed'] as (string | Status)[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s === 'All' ? 'All' : (s as Status))}
              className={`px-3 py-1 rounded text-sm ${statusFilter === s ? 'bg-[#1A1A2E] text-white' : 'bg-gray-100'}`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-sm font-semibold mr-2">Priority:</div>
          {(['All', 'P1', 'P2', 'P3'] as (string | Priority)[]).map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p === 'All' ? 'All' : (p as Priority))}
              className={`px-3 py-1 rounded text-sm ${priorityFilter === p ? 'bg-[#1A1A2E] text-white' : 'bg-gray-100'}`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="ml-auto w-full sm:w-64">
          <input
            value={ownerQuery}
            onChange={(e) => setOwnerQuery(e.target.value)}
            placeholder="Search owner"
            className="def-input"
          />
        </div>
      </div>

      {/* Actions table */}
      <div className="def-card">
        <table className="def-table">
          <thead>
            <tr>
              <th style={{ width: '80px' }}>Priority</th>
              <th style={{ width: '120px' }}>ID</th>
              <th>Action</th>
              <th style={{ width: '180px' }}>Project</th>
              <th style={{ width: '200px' }}>Source</th>
              <th style={{ width: '140px' }}>Owner</th>
              <th style={{ width: '140px' }}>Due Date</th>
              <th style={{ width: '140px' }}>Status</th>
              <th style={{ width: '80px' }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => {
              const due = parseISODate(a.dueDate);
              const isOverdue = due < today && a.status !== 'Closed';
              const dueSoon = due >= today && due <= endOfDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7));
              return (
                <tr key={a.id} className={isOverdue ? 'bg-red-50' : ''}>
                  <td>{priorityBadge(a.priority)}</td>
                  <td className="text-def-xs text-gray-500 font-mono">{a.id}</td>
                  <td>
                    <div className="font-semibold text-sm">{a.title}</div>
                    <div className="text-def-xs text-gray-500 truncate max-w-xl">{a.description}</div>
                  </td>
                  <td>
                    <button onClick={() => navigate(`/projects/${a.projectId}`)} className="text-sm text-[#1A1A2E] hover:text-[#E63946]">
                      {a.projectName}
                    </button>
                  </td>
                  <td className="text-def-xs italic text-gray-500">{a.source}</td>
                  <td>{a.owner}</td>
                  <td>
                    <div className={`${isOverdue ? 'text-red-600 font-semibold' : dueSoon ? 'text-amber-600 font-semibold' : ''}`}>
                      {formatDateHuman(a.dueDate)}
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      {statusLabel(a.status as Status)}
                      {isOverdue && <span className="text-xs text-red-600 font-bold">OVERDUE</span>}
                    </div>
                  </td>
                  <td>
                    <button onClick={() => openEdit(a)} className="text-sm text-[#1A1A2E] hover:underline">
                      Edit
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* New Action Modal */}
      {showNewModal && (
        <ActionModal
          projects={MOCK_PROJECTS}
          onCancel={closeModals}
          onCreate={(payload) => handleCreateAction(payload)}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && editing && (
        <ActionModal
          projects={MOCK_PROJECTS}
          existing={editing}
          onCancel={closeModals}
          onSave={(payload) => handleSaveAction(payload)}
          onCloseAction={() => handleCloseAction(editing.id)}
        />
      )}
    </div>
  );
}

// Modal component (used for both create and edit)
interface ActionModalProps {
  projects: { id: string; name: string }[];
  existing?: Action | null;
  onCancel: () => void;
  onCreate?: (payload: Omit<Action, 'id' | 'projectName' | 'closedDate'>) => void;
  onSave?: (payload: Action) => void;
  onCloseAction?: () => void;
}

function ActionModal({ projects, existing, onCancel, onCreate, onSave, onCloseAction }: ActionModalProps) {
  const isEdit = Boolean(existing);
  const [title, setTitle] = useState<string>(existing?.title ?? '');
  const [description, setDescription] = useState<string>(existing?.description ?? '');
  const [projectId, setProjectId] = useState<string>(existing?.projectId ?? projects[0]?.id ?? '');
  const [owner, setOwner] = useState<string>(existing?.owner ?? '');
  const [dueDate, setDueDate] = useState<string>(existing?.dueDate ?? '');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'P2');
  const [status, setStatus] = useState<Status>(existing?.status ?? 'Not Started');

  function submitCreate() {
    if (!title || !projectId || !dueDate) return;
    onCreate?.({ title, description, projectId, owner, dueDate, priority, status, source: 'Manual' });
  }

  function submitSave() {
    if (!existing) return;
    const updated: Action = {
      ...existing,
      title,
      description,
      projectId,
      projectName: projects.find((p) => p.id === projectId)?.name ?? existing.projectName,
      owner,
      dueDate,
      priority,
      status,
    };
    onSave?.(updated);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-40" onClick={onCancel} />
      <div className="relative w-full max-w-2xl def-card">
        <h3 className="text-lg font-bold mb-2">{isEdit ? 'Edit Action' : 'New Action'}</h3>
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="def-label">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="def-input" />
          </div>
          <div>
            <label className="def-label">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="def-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="def-label">Project</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="def-select">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="def-label">Owner</label>
              <input value={owner} onChange={(e) => setOwner(e.target.value)} className="def-input" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="def-label">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="def-input" />
            </div>
            <div>
              <label className="def-label">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className="def-select">
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
              </select>
            </div>
            <div>
              <label className="def-label">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className="def-select">
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-2">
            <button onClick={onCancel} className="def-button--ghost px-4 py-2">Cancel</button>
            {isEdit ? (
              <>
                <button onClick={submitSave} className="def-button">Save</button>
                <button
                  onClick={onCloseAction}
                  className="bg-green-600 text-white px-4 py-2 rounded-md font-semibold"
                >
                  Close Action
                </button>
              </>
            ) : (
              <button onClick={submitCreate} className="def-button">Create Action</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
