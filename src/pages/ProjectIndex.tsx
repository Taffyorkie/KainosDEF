/**
 * Portfolio view — all projects with RAG status, overall score, and key metrics.
 * @module ProjectIndex
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MOCK_PROJECTS, getPortfolioSummary } from '../data/mockData';
import StatusBadge from '../components/ui/StatusBadge';
import TrendIndicator from '../components/ui/TrendIndicator';

export default function ProjectIndex() {
  const navigate          = useNavigate();
  const [statusFilter, setStatusFilter] = useState<'all' | 'red' | 'amber' | 'green'>('all');
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState<string>('All');
  const [dm, setDm] = useState<string>('All');
  const summary           = getPortfolioSummary();

  const sectors = useMemo(() => ['All', ...Array.from(new Set(MOCK_PROJECTS.map((p) => p.sector))).sort()], []);
  const dms     = useMemo(() => ['All', ...Array.from(new Set(MOCK_PROJECTS.map((p) => p.deliveryManager))).sort()], []);

  const filtered = useMemo(() => {
    return MOCK_PROJECTS.slice()
      .sort((a, b) => a.overallScore - b.overallScore) // worst first
      .filter((p) => {
        if (statusFilter !== 'all' && p.ragStatus !== statusFilter) return false;
        if (sector !== 'All' && p.sector !== sector) return false;
        if (dm !== 'All' && p.deliveryManager !== dm) return false;
        if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      });
  }, [statusFilter, search, sector, dm]);

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1A1A2E]">Portfolio Overview</h1>
        <p className="text-gray-500 text-sm mt-1">
          {summary.total} active projects · Avg score {summary.avgOverall}/5
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Projects', value: summary.total, colour: 'bg-[#1A1A2E] text-white' },
          { label: 'Red', value: summary.red, colour: 'bg-red-100 text-red-800' },
          { label: 'Amber', value: summary.amber, colour: 'bg-amber-100 text-amber-800' },
          { label: 'Green', value: summary.green, colour: 'bg-green-100 text-green-800' },
        ].map((stat) => (
          <div key={stat.label} className={`def-card text-center ${stat.colour}`}>
            <p className="text-3xl font-black">{stat.value}</p>
            <p className="text-xs font-semibold mt-1">{stat.label}</p>
            {stat.label !== 'Total Projects' && (
              <p className="text-def-xs text-gray-600 mt-1">{Math.round((stat.value / Math.max(1, summary.total)) * 100)}%</p>
            )}
          </div>
        ))}
      </div>

      {/* Critical RAIDDs banner */}
      {summary.criticalRaidds > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-lg p-3 mb-6 flex items-center gap-2">
          <span className="text-red-600 font-bold text-sm">⚠️</span>
          <p className="text-red-700 text-sm">
            <strong>{summary.criticalRaidds} Critical RAIDD item{summary.criticalRaidds !== 1 ? 's' : ''}</strong> require immediate attention across the portfolio.
          </p>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        <input
          placeholder="Search projects…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="def-input max-w-md"
        />
        <select value={sector} onChange={(e) => setSector(e.target.value)} className="def-select max-w-xs">
          {sectors.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <select value={dm} onChange={(e) => setDm(e.target.value)} className="def-select max-w-xs">
          {dms.map((d) => (<option key={d} value={d}>{d}</option>))}
        </select>
        <div className="ml-auto flex gap-2">
          {(['all', 'red', 'amber', 'green'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={[
                'px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize',
                statusFilter === s ? 'bg-[#1A1A2E] text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50',
              ].join(' ')}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Project table */}
      <div className="def-card overflow-hidden p-0">
        <table className="def-table">
          <thead>
            <tr>
              <th>Project</th>
              <th>Client</th>
              <th>Sector</th>
              <th>Delivery Manager</th>
              <th>RAG</th>
              <th>Overall</th>
              <th>Pillars</th>
              <th>Trend</th>
              <th>Last updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((project) => {
              const prevAvg = Math.round((project.pillarScores.reduce((s, ps) => s + ps.previousScore, 0) / project.pillarScores.length) * 10) / 10;
              const lastUpdated = project.pillarScores.map((ps) => ps.lastUpdated).sort().reverse()[0] ?? '';

              return (
                <tr
                  key={project.id}
                  className={[
                    'cursor-pointer',
                    project.ragStatus === 'red' ? 'border-l-4 border-red-500' : '',
                  ].join(' ')}
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  <td>
                    <p className="font-semibold text-[#1A1A2E] text-sm">{project.name}</p>
                    <p className="text-def-xs text-gray-500">{project.accountManager}</p>
                  </td>
                  <td className="text-sm text-gray-700">{project.client}</td>
                  <td className="text-sm text-gray-500">{project.sector}</td>
                  <td className="text-sm text-gray-700">{project.deliveryManager}</td>
                  <td><StatusBadge status={project.ragStatus} size="sm" /></td>
                  <td>
                    <div className="w-28">
                      <div className="bg-gray-100 h-2 rounded overflow-hidden">
                        <div style={{ width: `${(project.overallScore / 5) * 100}%` }} className="h-2 bg-[#E63946]" />
                      </div>
                      <div className="text-def-xs text-gray-600 mt-1"><strong>{project.overallScore}</strong>/5</div>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-1 flex-wrap">
                      {project.pillarScores.map((ps) => (
                        <span
                          key={ps.pillarId}
                          title={`${ps.pillarName} — ${ps.ragStatus}`}
                          className={`inline-block w-2 h-2 rounded-full ${ps.ragStatus === 'green' ? 'bg-green-500' : ps.ragStatus === 'amber' ? 'bg-amber-500' : 'bg-red-500'}`} 
                        />
                      ))}
                    </div>
                  </td>
                  <td><TrendIndicator current={project.overallScore} previous={prevAvg} /></td>
                  <td className="text-def-xs text-gray-500">{lastUpdated}</td>
                  <td>
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project.id}`); }}
                      className="text-[#E63946] text-xs hover:underline"
                    >
                      View →
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-8 text-gray-400">No projects match the selected filter.</div>
        )}
      </div>
    </div>
  );
}
