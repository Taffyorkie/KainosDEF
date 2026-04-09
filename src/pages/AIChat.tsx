/**
 * Full-page AI chat assistant for DEF.
 * @module AIChat
 */
import AIPanel from '../components/ui/AIPanel';

export default function AIChat() {
  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-[#1A1A2E]">AI Assistant</h1>
        <p className="text-gray-500 text-sm">
          Ask about RAIDD items, pillar scores, leadership report drafts, and delivery best practices.
        </p>
      </div>
      <div className="h-[calc(100vh-220px)] min-h-[500px]">
        <AIPanel />
      </div>
    </div>
  );
}
