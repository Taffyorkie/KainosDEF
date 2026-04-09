/**
 * Single project dashboard — overview of all 9 DEF pillars with RAG scores.
 * @module ProjectDetail
 */
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProject } from '../data/mockData';
import StatusBadge from '../components/ui/StatusBadge';
import PillarCard from '../components/ui/PillarCard';
import AIPanel from '../components/ui/AIPanel';
import RAIDDItem from '../components/ui/RAIDDItem';

export default function ProjectDetail() {
  const { projectId }         = useParams<{ projectId: string }>();
  const navigate              = useNavigate();
  const [showAI, setShowAI]   = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'raidd' | 'audit'>('overview');
  const project               = projectId ? getProject(projectId) : undefined;

  // useMemo must be called unconditionally — before any early return
  const recentOpenRaidds = useMemo(
    () => project?.raiddItems.filter((r) => r.status !== 'Resolved' && r.status !== 'Accepted').slice(0, 3) ?? [],
    [project]
  );

  if (!project) {
    return (
      <div className="def-card text-center py-12">
        <p className="text-gray-500">Project not found.</p>
        <button onClick={() => navigate('/projects')} className="def-button mt-4">
          Back to Portfolio
        </button>
      </div>
    );
  }

  const openRaidds = project.raiddItems.filter((r) => r.status !== 'Resolved' && r.status !== 'Accepted').length;
  const critRaidds = project.raiddItems.filter((r) => r.priority === 'Critical' && r.status !== 'Resolved' && r.status !== 'Accepted').length;

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-def-xs text-gray-500 mb-4">
        <button onClick={() => navigate('/projects')} className="hover:text-[#E63946]">
          Portfolio
        </button>
        <span>›</span>
        <span className="text-[#1A1A2E] font-medium">{project.name}</span>
      </div>

      {/* Project header */}
      <div className="def-card mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-xl font-bold text-[#1A1A2E]">{project.name}</h1>
              <StatusBadge status={project.ragStatus} size="md" />
            </div>
            <p className="text-gray-500 text-sm mb-2">{project.description}</p>
            <div className="flex flex-wrap gap-4 text-def-xs text-gray-600">
              <span><strong>Client:</strong> {project.client}</span>
              <span><strong>Sector:</strong> {project.sector}</span>
              <span><strong>DM:</strong> {project.deliveryManager}</span>
              <span><strong>AM:</strong> {project.accountManager}</span>
              <span><strong>Contract ends:</strong> {project.contractEndDate}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/projects/${projectId}/raidd`)}
              className="def-button--ghost def-button text-sm"
            >
              RAIDD ({openRaidds})
              {critRaidds > 0 && (
                <span className="ml-1 bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5">
                  {critRaidds}
                </span>
              )}
            </button>
            <button
              onClick={() => navigate(`/projects/${projectId}/audit`)}
              className="def-button def-button--secondary text-sm"
            >
              Self-Audit
            </button>
            <button
              onClick={() => setShowAI(!showAI)}
              className="def-button text-sm"
            >
              🤖 AI
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="flex items-center gap-2">
          {['overview', 'raidd', 'audit'].map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t as typeof activeTab)}
              className={[
                'px-3 py-1 rounded text-sm font-medium transition-colors',
                activeTab === t ? 'bg-[#E63946] text-white' : 'bg-white border border-gray-200 text-gray-700',
              ].join(' ')}
            >
              {t === 'overview' ? 'Overview' : t === 'raidd' ? 'RAIDD' : 'Audit History'}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-6 ${showAI ? 'lg:grid-cols-[1fr,380px]' : ''}`}>
        <div>
          {activeTab === 'overview' && (
            <>
              {/* Overall score */}
              <div className="def-card mb-6 flex items-center gap-4">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[#1A1A2E] text-white font-black text-2xl shrink-0">
                  {project.overallScore}
                </div>
                <div>
                  <p className="text-sm text-gray-500">Overall DEF Score</p>
                  <p className="text-lg font-bold text-[#1A1A2E]">{project.overallScore}/5</p>
                  <p className="text-xs text-gray-400">Average across {project.pillarScores.length} pillars</p>
                </div>
              </div>

              {/* Pillar grid */}
              <h2 className="text-lg font-bold text-[#1A1A2E] mb-3">Pillar Scores</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {project.pillarScores.map((ps) => (
                  <PillarCard
                    key={ps.pillarId}
                    pillarScore={ps}
                    onClick={() => navigate(`/projects/${projectId}/pillars/${ps.pillarId}`)}
                  />
                ))}
              </div>

              {/* Recent audits and RAIDD */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {project.auditHistory.length > 0 && (
                  <div className="def-card">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-base font-bold text-[#1A1A2E]">Latest Audit — {project.auditHistory[0].month}</h2>
                      <button onClick={() => navigate(`/projects/${projectId}/audit`)} className="text-xs text-[#E63946] hover:underline">View all →</button>
                    </div>
                    <p className="text-def-sm text-gray-600 mb-2">Completed by {project.auditHistory[0].completedBy}</p>
                    <p className="text-def-sm text-gray-700 italic">"{project.auditHistory[0].overallNotes}"</p>
                  </div>
                )}

                <div className="def-card">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-bold text-[#1A1A2E]">Recent RAIDD items</h2>
                    <button onClick={() => navigate(`/projects/${projectId}/raidd`)} className="text-xs text-[#E63946] hover:underline">Manage RAIDD →</button>
                  </div>
                  <div className="space-y-2">
                    {recentOpenRaidds.map((r) => (
                      <div key={r.id} className="border-b border-gray-100 pb-2">
                        <p className="text-sm font-semibold text-[#1A1A2E]">{r.title}</p>
                        <p className="text-def-xs text-gray-600">{r.type} · {r.priority} · Owner: {r.owner}</p>
                      </div>
                    ))}
                    {recentOpenRaidds.length === 0 && <p className="text-def-xs text-gray-500">No open RAIDD items.</p>}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'raidd' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">RAIDD Register</h2>
                <button onClick={() => navigate(`/projects/${projectId}/raidd`)} className="def-button text-sm">Open full register</button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {project.raiddItems.map((item) => (
                  <RAIDDItem key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div>
              <h2 className="text-xl font-bold mb-3">Audit History</h2>
              <div className="space-y-3">
                {project.auditHistory.map((a) => (
                  <div key={a.month} className="def-card">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-semibold text-[#1A1A2E]">{a.month} — Completed by {a.completedBy}</p>
                        <p className="text-def-xs text-gray-500">{new Date(a.completedAt).toLocaleString()}</p>
                      </div>
                      <div className="text-def-xs text-gray-600">Questions answered: {a.questions.length}</div>
                    </div>
                    <p className="text-def-sm text-gray-700 italic">"{a.overallNotes}"</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* AI Panel */}
        {showAI && (
          <div className="h-[600px]">
            <AIPanel projectContextId={projectId} onClose={() => setShowAI(false)} />
          </div>
        )}
      </div>
    </div>
  );
}
