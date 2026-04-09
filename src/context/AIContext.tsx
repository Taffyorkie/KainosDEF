/**
 * AI assistant context — manages model selection, API keys, chat history,
 * and message routing to OpenAI / Anthropic / Demo (Simulated).
 *
 * PROTOTYPE NOTE: API keys stored in localStorage only — never committed.
 * In production, route all AI calls via an authenticated Lambda proxy (def-ai-proxy).
 * @module AIContext
 */
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { MOCK_PROJECTS, getPortfolioSummary } from '../data/mockData';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AIModelId = 'demo-simulated' | 'openai-gpt4o' | 'anthropic-claude';

export interface AIModel {
  id: AIModelId;
  label: string;
  provider: 'demo' | 'openai' | 'anthropic';
  requiresApiKey: boolean;
  description: string;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AI_MODELS: AIModel[] = [
  {
    id: 'demo-simulated',
    label: 'Demo (Simulated)',
    provider: 'demo',
    requiresApiKey: false,
    description: 'Context-aware responses generated from DEF project data — no external API required.',
  },
  {
    id: 'openai-gpt4o',
    label: 'OpenAI GPT-4o',
    provider: 'openai',
    requiresApiKey: true,
    description: 'Calls OpenAI API with your key. Fastest and broadest reasoning capability.',
  },
  {
    id: 'anthropic-claude',
    label: 'Anthropic Claude 3.5 Sonnet',
    provider: 'anthropic',
    requiresApiKey: true,
    description: 'Calls Anthropic API with your key. Strong reasoning for delivery risk analysis.',
  },
];

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  projectContextId?: string;
}

export interface AIGuardrails {
  onlyUseAppData:     boolean;
  includeRaidds:      boolean;
  includePillarScores: boolean;
  includeAuditData:   boolean;
  maxContextItems:    number;
}

export interface AIConfig {
  selectedModel:   AIModelId;
  openaiApiKey:    string;
  anthropicApiKey: string;
  guardrails:      AIGuardrails;
}

interface AIContextValue {
  config:          AIConfig;
  messages:        ChatMessage[];
  isLoading:       boolean;
  setModel:        (id: AIModelId) => void;
  setApiKey:       (provider: 'openai' | 'anthropic', key: string) => void;
  updateGuardrails:(updates: Partial<AIGuardrails>) => void;
  sendMessage:     (content: string, projectContextId?: string) => Promise<void>;
  clearHistory:    () => void;
}

const AIContext = createContext<AIContextValue | null>(null);

// ─── localStorage persistence (keys only — not messages) ─────────────────────
const STORAGE_KEY = 'def-ai-config-v1';
function loadStored(): { openai: string; anthropic: string; model: AIModelId } {
  const defaults = { openai: '', anthropic: '', model: 'demo-simulated' as AIModelId };
  try {
    const r = localStorage.getItem(STORAGE_KEY);
    return r ? { ...defaults, ...JSON.parse(r) } : defaults;
  } catch {
    return defaults;
  }
}
function persist(openai: string, anthropic: string, model: AIModelId) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ openai, anthropic, model }));
  } catch { /* quota exceeded or private browsing */ }
}

// ─── System prompt builder ────────────────────────────────────────────────────
function buildSystemPrompt(projectContextId?: string): string {
  const summary = getPortfolioSummary();
  const projectLines = MOCK_PROJECTS.slice(0, 6).map(
    (p) => `  - ${p.name} (${p.client}): RAG=${p.ragStatus.toUpperCase()}, Score=${p.overallScore}/5`
  ).join('\n');

  let projectContext = '';
  if (projectContextId) {
    const project = MOCK_PROJECTS.find((p) => p.id === projectContextId);
    if (project) {
      const criticalRaidds = project.raiddItems
        .filter((r) => r.priority === 'Critical' || r.priority === 'High')
        .map((r) => `    [${r.type}] ${r.title} — ${r.status}`)
        .join('\n');
      projectContext = `\n\nActive project context: ${project.name} (${project.client})
  Overall Score: ${project.overallScore}/5 | RAG: ${project.ragStatus.toUpperCase()}
  Open High/Critical RAIDD items:\n${criticalRaidds || '    None'}`;
    }
  }

  return `You are an AI assistant for the Kainos Delivery Excellence Framework (DEF).
You help Delivery Managers and Sector Leaders assess delivery health, manage RAIDD items, and improve project outcomes.

Portfolio summary (${summary.total} active projects):
  Red: ${summary.red} | Amber: ${summary.amber} | Green: ${summary.green}
  Average Score: ${summary.avgOverall}/5
  Critical RAIDD items open: ${summary.criticalRaidds}

Sample projects:
${projectLines}
${projectContext}

You should:
- Provide concise, actionable advice for delivery risks and issues
- Suggest mitigations for RAIDD items when asked
- Help draft executive summaries and Sector Leadership Report content
- Answer questions about DEF pillars, scoring methodology, and best practices
- Be direct and practical — Delivery Managers need actionable guidance, not lengthy disclaimers

Keep responses concise (under 300 words unless asked for a report). Use bullet points where helpful.`;
}

// ─── Demo response generator ──────────────────────────────────────────────────
function generateDemoResponse(userMessage: string, projectContextId?: string): string {
  const msg = userMessage.toLowerCase();

  if (msg.includes('raidd') || msg.includes('risk') || msg.includes('issue')) {
    const project = projectContextId ? MOCK_PROJECTS.find((p) => p.id === projectContextId) : undefined;
    const critCount = project
      ? project.raiddItems.filter((r) => r.priority === 'Critical').length
      : MOCK_PROJECTS.flatMap((p) => p.raiddItems).filter((r) => r.priority === 'Critical').length;
    return `Based on the current RAIDD register, there ${critCount === 1 ? 'is' : 'are'} **${critCount} Critical** item${critCount !== 1 ? 's' : ''} requiring immediate attention.

Key actions I'd recommend:
• **Assign owners immediately** for any unowned Critical items — unowned risks escalate fast
• **Schedule triage calls** within 48 hours for Critical/High items in Active status
• **Update mitigation plans** — vague mitigations reduce team confidence and audit score

Would you like me to draft a mitigation plan for a specific RAIDD item?`;
  }

  if (msg.includes('report') || msg.includes('sector') || msg.includes('leadership')) {
    const summary = getPortfolioSummary();
    return `Here's a draft executive summary for this month's Sector Leadership Report:

---
**Portfolio Health — April 2026**

The DEF portfolio currently tracks **${summary.red} Red**, **${summary.amber} Amber**, and **${summary.green} Green** projects out of ${summary.total} active engagements. Portfolio average score: **${summary.avgOverall}/5**.

**Key concerns:**
• MOJ Case Management is tracking Red with a 6-week schedule slippage and low stakeholder engagement
• Ofgem EMS has a commercial margin concern — 8% below target
• ${summary.criticalRaidds} Critical RAIDD items require Sector Leader attention this week

**Positive signals:**
• NHS Digital Workforce and Companies House are both tracking Green with strong client relationships
• DWP Universal Credit Digital maintained 100% sprint predictability for 3rd consecutive month

**Recommended actions:**
1. Initiate formal change request on MOJ CMS (revised milestone dates)
2. Commercial review for Ofgem EMS by 15 April
3. Close-out 3 overdue Resolved RAIDD items to reduce register noise

---
Would you like me to expand any section or add trend analysis?`;
  }

  if (msg.includes('score') || msg.includes('pillar') || msg.includes('audit')) {
    return `DEF pillar scores range from 1 (Critical) to 5 (Exemplary), with RAG thresholds:
• **Green:** 4–5 (on track, no concerns)
• **Amber:** 3 (attention needed)
• **Red:** 1–2 (critical action required)

To improve pillar scores:
1. **Complete monthly self-audits** on time — incomplete audits reduce score confidence
2. **Link RAIDD items** to specific pillars so scores reflect actual risk exposure
3. **Update evidence** in the audit form — structured evidence improves confidence ratings

Which pillar would you like to focus on?`;
  }

  return `I'm your DEF AI assistant. I can help you with:

• **RAIDD analysis** — reviewing risks, suggesting mitigations, identifying duplicates
• **Sector Leadership Reports** — drafting executive summaries and trend analysis
• **Pillar scoring** — explaining methodology, improving scores, audit guidance
• **Project health** — comparing projects, identifying portfolio-level patterns
• **Action tracking** — prioritising overdue actions and escalation decisions

What would you like help with today?`;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AIProvider({ children }: { children: ReactNode }) {
  const stored = loadStored();
  const [config, setConfig] = useState<AIConfig>({
    selectedModel:   stored.model,
    openaiApiKey:    stored.openai,
    anthropicApiKey: stored.anthropic,
    guardrails: {
      onlyUseAppData:      true,
      includeRaidds:       true,
      includePillarScores: true,
      includeAuditData:    true,
      maxContextItems:     20,
    },
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const setModel = useCallback((id: AIModelId) => {
    setConfig((c) => {
      persist(c.openaiApiKey, c.anthropicApiKey, id);
      return { ...c, selectedModel: id };
    });
  }, []);

  const setApiKey = useCallback((provider: 'openai' | 'anthropic', key: string) => {
    setConfig((c) => {
      if (provider === 'openai') {
        persist(key, c.anthropicApiKey, c.selectedModel);
        return { ...c, openaiApiKey: key };
      }
      persist(c.openaiApiKey, key, c.selectedModel);
      return { ...c, anthropicApiKey: key };
    });
  }, []);

  const updateGuardrails = useCallback((updates: Partial<AIGuardrails>) => {
    setConfig((c) => ({ ...c, guardrails: { ...c.guardrails, ...updates } }));
  }, []);

  const sendMessage = useCallback(
    async (content: string, projectContextId?: string) => {
      const userMsg: ChatMessage = {
        id:               `msg-${Date.now()}-user`,
        role:             'user',
        content,
        timestamp:        new Date().toISOString(),
        projectContextId,
      };
      setMessages((m) => [...m, userMsg]);
      setIsLoading(true);

      try {
        let response = '';

        if (config.selectedModel === 'demo-simulated') {
          await new Promise((r) => setTimeout(r, 800)); // simulate latency
          response = generateDemoResponse(content, projectContextId);
        } else if (config.selectedModel === 'openai-gpt4o' && config.openaiApiKey) {
          const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type':  'application/json',
              'Authorization': `Bearer ${config.openaiApiKey}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o',
              messages: [
                { role: 'system', content: buildSystemPrompt(projectContextId) },
                ...messages.map((m) => ({ role: m.role, content: m.content })),
                { role: 'user', content },
              ],
              max_tokens: 600,
              temperature: 0.4,
            }),
          });
          const data = await res.json() as { choices: Array<{ message: { content: string } }> };
          response = data.choices?.[0]?.message?.content ?? 'No response from OpenAI.';
        } else if (config.selectedModel === 'anthropic-claude' && config.anthropicApiKey) {
          const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'Content-Type':      'application/json',
              'x-api-key':         config.anthropicApiKey,
              'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
              model: 'claude-3-5-sonnet-20241022',
              system: buildSystemPrompt(projectContextId),
              messages: [
                ...messages.map((m) => ({ role: m.role, content: m.content })),
                { role: 'user', content },
              ],
              max_tokens: 600,
            }),
          });
          const data = await res.json() as { content: Array<{ text: string }> };
          response = data.content?.[0]?.text ?? 'No response from Anthropic.';
        } else {
          response = config.openaiApiKey || config.anthropicApiKey
            ? 'API key set but model selection mismatch. Please check your AI settings.'
            : 'Please add an API key in AI settings, or switch to "Demo (Simulated)" mode.';
        }

        const assistantMsg: ChatMessage = {
          id:               `msg-${Date.now()}-assistant`,
          role:             'assistant',
          content:          response,
          timestamp:        new Date().toISOString(),
          projectContextId,
        };
        setMessages((m) => [...m, assistantMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [config, messages],
  );

  const clearHistory = useCallback(() => setMessages([]), []);

  return (
    <AIContext.Provider value={{ config, messages, isLoading, setModel, setApiKey, updateGuardrails, sendMessage, clearHistory }}>
      {children}
    </AIContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAI(): AIContextValue {
  const ctx = useContext(AIContext);
  if (!ctx) throw new Error('useAI must be used within an AIProvider');
  return ctx;
}
