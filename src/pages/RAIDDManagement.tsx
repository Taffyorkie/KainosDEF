/**
 * RAIDD register for a project — list, filter and manage RAIDD items.
 * @module RAIDDManagement
 */
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProject } from '../data/mockData';
import type { RaiddType, RaiddStatus } from '../data/mockData';
import RAIDDItem from '../components/ui/RAIDDItem';

export default function RAIDDManagement() {
  const { projectId }               = useParams<{ projectId: string }>();
  const navigate                    = useNavigate();
  const project                     = projectId ? getProject(projectId) : undefined;
  const [typeFilter, setTypeFilter] = useState<RaiddType | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<RaiddStatus | 'All'>('All');

  if (!project) {
    return (
      <div className="def-card text-center py-12">
        <p className="text-gray-500">Project not found.</p>
        <button onClick={() => navigate('/projects')} className="def-button mt-4">Back to Portfolio</button>
      </div>
    );
  }

  const filtered = project.raiddItems.filter((item) => {
    const matchType   = typeFilter === 'All'   || item.type === typeFilter;
    const matchStatus = statusFilter === 'All' || item.status === statusFilter;
    return matchType && matchStatus;
  });

  const counts = {
    Critical: project.raiddItems.filter((r) => r.priority === 'Critical' && r.status !== 'Resolved').length,
    High:     project.raiddItems.filter((r) => r.priority === 'High'     && r.status !== 'Resolved').length,
    open:     project.raiddItems.filter((r) => r.status !== 'Resolved'   && r.status !== 'Accepted').length,
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-def-xs text-gray-500 mb-4">
        <button onClick={() => navigate('/projects')} className="hover:text-[#E63946]">Portfolio</button>
        <span>›</span>
        <button onClick={() => navigate(`/projects/${projectId}`)} className="hover:text-[#E63946]">{project.name}</button>
        <span>›</span>
        <span className="text-[#1A1A2E] font-medium">RAIDD Register</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A2E]">RAIDD Register</h1>
          <p className="text-gray-500 text-sm">{project.name} · {counts.open} open items</p>
        </div>
        <button className="def-button">+ Add RAIDD Item</button>
      </div>

      {/* Stats */}
      {(counts.Critical > 0 || counts.High > 0) && (
        <div className="flex gap-3 mb-4 flex-wrap">
          {counts.Critical > 0 && (
            <div className="bg-red-50 border border-red-300 rounded-lg px-4 py-2 flex items-center gap-2">
              <span className="text-red-600 font-bold text-sm">⚠️ {counts.Critical} Critical</span>
              <span className="text-red-700 text-xs">require immediate action</span>
            </div>
          )}
          {counts.High > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-2">
              <span className="text-amber-700 font-semibold text-sm">⚡ {counts.High} High priority</span>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div>
          <label className="def-label">Type</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as RaiddType | 'All')}
            className="def-select text-sm"
          >
            <option value="All">All Types</option>
            {(['Risk', 'Assumption', 'Issue', 'Dependency', 'Decision'] as RaiddType[]).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="def-label">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as RaiddStatus | 'All')}
            className="def-select text-sm"
          >
            <option value="All">All Statuses</option>
            {(['New', 'Triage', 'Active', 'Monitoring', 'Resolved', 'Accepted'] as RaiddStatus[]).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* RAIDD items grid */}
      {filtered.length === 0 ? (
        <div className="def-card text-center py-12 border-2 border-dashed border-gray-200">
          <p className="text-gray-400">No RAIDD items match the selected filters.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <RAIDDItem key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
