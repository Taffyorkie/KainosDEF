/**
 * Sector Leadership Report — portfolio roll-up for Sector Leaders and PMO.
 * @module SectorReport
 */
import { useNavigate } from 'react-router-dom';
import {
  MOCK_PROJECTS,
  getPortfolioSummary,
  DEF_PILLARS,
  getPillarScore,
  ragFromScore,
} from '../data/mockData';
import StatusBadge from '../components/ui/StatusBadge';

export default function SectorReport() {
  const navigate = useNavigate();
  const summary  = getPortfolioSummary();
  const atRisk   = MOCK_PROJECTS.filter((p) => p.ragStatus === 'red' || p.ragStatus === 'amber')
    .sort((a, b) => a.overallScore - b.overallScore);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A2E]">Sector Leadership Report</h1>
          <p className="text-gray-500 text-sm">April 2026 · Government Digital Delivery Sector</p>
        </div>
        <button className="def-button">Export PDF</button>
      </div>

      {/* Executive summary */}
      <div className="def-card mb-6 border-l-4 border-[#1A1A2E]">
        <h2 className="text-base font-bold text-[#1A1A2E] mb-2">Executive Summary</h2>
        <p className="text-def-sm text-gray-700">
          The DEF portfolio currently tracks <strong>{summary.red} Red</strong>, <strong>{summary.amber} Amber</strong>,
          and <strong>{summary.green} Green</strong> projects out of {summary.total} active engagements.
          Portfolio average score: <strong>{summary.avgOverall}/5</strong>. There are currently{' '}
          <strong>{summary.criticalRaidds} Critical RAIDD items</strong> requiring Sector Leader attention.
          MOJ Case Management requires immediate escalation due to 6-week schedule slippage and team
          wellbeing concerns. Ofgem EMS has a commercial margin concern requiring Commercial Director review.
        </p>
      </div>

      {/* Pillar heatmap */}
      <div className="def-card mb-6">
        <h2 className="text-base font-bold text-[#1A1A2E] mb-3">Portfolio Health Heatmap</h2>
        <div className="overflow-auto border rounded">
          <table className="min-w-full table-fixed">
            <thead>
              <tr className="bg-gray-50">
                <th className="w-56 text-left sticky left-0 bg-white z-10 py-3 px-3">Project</th>
                {DEF_PILLARS.map((pillar) => {
                  const abbrev: Record<string, string> = {
                    'staff-engagement': 'Staff Eng.',
                    'delivery-to-plan': 'Delivery',
                    'compliance': 'Compliance',
                    'best-practice': 'Best Practice',
                    'account-management': 'Account Mgmt',
                    'value-add': 'Value Add',
                    'social-value': 'Social Value',
                    'risk-management': 'Risk Mgmt',
                    'commercial': 'Commercial',
                  };
                  return (
                    <th key={pillar.id} className="w-14 text-center text-xs font-semibold py-3">
                      {abbrev[pillar.id] ?? pillar.name}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {MOCK_PROJECTS.slice()
                .sort((a, b) => a.overallScore - b.overallScore)
                .map((project) => {
                  const hasRed = project.pillarScores.some((s) => s.ragStatus === 'red');
                  return (
                    <tr
                      key={project.id}
                      className={`${hasRed ? 'border-l-4 border-red-500' : ''}`}
                    >
                      <td className="sticky left-0 bg-white z-10 py-2 px-3">
                        <button
                          onClick={() => navigate(`/projects/${project.id}`)}
                          className="font-semibold text-sm text-[#1A1A2E] hover:text-[#E63946]"
                        >
                          {project.name}
                        </button>
                        <div className="text-def-xs text-gray-400">{project.client}</div>
                      </td>
                      {DEF_PILLARS.map((pillar) => {
                        const ps = getPillarScore(project, pillar.id);
                        const score = ps?.score ?? 0;
                        const rag = ps?.ragStatus ?? ragFromScore(score);
                        const colourClass =
                          rag === 'green' ? 'bg-green-500' : rag === 'amber' ? 'bg-amber-400' : 'bg-red-500';
                        const title = `${project.name} — ${pillar.name}: ${score.toFixed(1)}/5 (${rag.toUpperCase()})`;
                        return (
                          <td key={pillar.id} className="p-2 text-center">
                            <div
                              title={title}
                              className={`${colourClass} text-white text-xs w-14 h-10 flex items-center justify-center rounded`}
                            >
                              {score.toFixed(1)}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-100">
                <td className="sticky left-0 bg-gray-100 z-10 font-semibold py-2 px-3">Average</td>
                {DEF_PILLARS.map((pillar) => {
                  const avg =
                    Math.round(
                      (MOCK_PROJECTS.reduce((s, p) => {
                        const sc = getPillarScore(p, pillar.id)?.score ?? 0;
                        return s + sc;
                      }, 0) /
                        MOCK_PROJECTS.length) *
                        10
                    ) / 10;
                  const rag = ragFromScore(avg);
                  const colourClass = rag === 'green' ? 'bg-green-500' : rag === 'amber' ? 'bg-amber-400' : 'bg-red-500';
                  return (
                    <td key={pillar.id} className="p-2 text-center">
                      <div className={`${colourClass} text-white text-xs w-14 h-10 flex items-center justify-center rounded`}>
                        {avg.toFixed(1)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-3 text-sm text-gray-600">
          <span className="inline-flex items-center mr-4">🟢 <span className="ml-1">Green (≥4.0)</span></span>
          <span className="inline-flex items-center mr-4">🟡 <span className="ml-1">Amber (3.0–3.9)</span></span>
          <span className="inline-flex items-center">🔴 <span className="ml-1">Red (&lt;3.0)</span></span>
        </div>
      </div>

      {/* At-risk projects */}
      <h2 className="text-lg font-bold text-[#1A1A2E] mb-3">Projects Requiring Attention</h2>
      <div className="space-y-3 mb-6">
        {atRisk.map((project) => {
          const critRaidds = project.raiddItems.filter(
            (r) => r.priority === 'Critical' && r.status !== 'Resolved'
          ).length;
          return (
            <div key={project.id} className="def-card flex items-start gap-4">
              <StatusBadge status={project.ragStatus} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <button
                    onClick={() => navigate(`/projects/${project.id}`)}
                    className="font-bold text-[#1A1A2E] text-sm hover:text-[#E63946]"
                  >
                    {project.name}
                  </button>
                  <span className="text-def-xs text-gray-400">{project.client}</span>
                </div>
                <p className="text-def-xs text-gray-600">
                  DM: {project.deliveryManager} · Score: {project.overallScore}/5
                  {critRaidds > 0 && (
                    <span className="ml-2 text-red-600 font-semibold">· {critRaidds} Critical RAIDD</span>
                  )}
                </p>
              </div>
              <button
                onClick={() => navigate(`/projects/${project.id}`)}
                className="text-xs text-[#E63946] hover:underline shrink-0"
              >
                View →
              </button>
            </div>
          );
        })}
      </div>

      {/* Green projects */}
      <h2 className="text-lg font-bold text-[#1A1A2E] mb-3">On Track</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {MOCK_PROJECTS.filter((p) => p.ragStatus === 'green').map((project) => (
          <div
            key={project.id}
            className="def-card flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate(`/projects/${project.id}`)}
          >
            <StatusBadge status={project.ragStatus} size="sm" />
            <div>
              <p className="font-semibold text-[#1A1A2E] text-sm">{project.name}</p>
              <p className="text-def-xs text-gray-500">{project.overallScore}/5 · {project.deliveryManager}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
