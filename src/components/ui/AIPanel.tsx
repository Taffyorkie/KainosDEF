/**
 * AI assistant floating panel — chat interface for DEF AI features.
 * Integrates with AIContext for model selection and message routing.
 * @module AIPanel
 */
import { useState, useRef, useEffect } from 'react';
import { useAI, AI_MODELS } from '../../context/AIContext';

interface AIPanelProps {
  projectContextId?: string;
  onClose?: () => void;
}

export default function AIPanel({ projectContextId, onClose }: AIPanelProps) {
  const { config, messages, isLoading, setModel, setApiKey, sendMessage, clearHistory } = useAI();
  const [input, setInput]           = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [tempKey, setTempKey]       = useState('');
  const messagesEndRef              = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend() {
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim(), projectContextId);
    setInput('');
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const activeModel = AI_MODELS.find((m) => m.id === config.selectedModel);

  return (
    <div className="flex flex-col h-full bg-white rounded-lg border border-gray-200 shadow-lg overflow-hidden">

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1A1A2E] text-white">
        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">🤖</span>
          <div>
            <p className="text-sm font-semibold">DEF AI Assistant</p>
            <p className="text-xs text-white/70">{activeModel?.label ?? 'Demo'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="text-xs text-white/70 hover:text-white"
            title="AI settings"
          >
            ⚙️
          </button>
          {messages.length > 0 && (
            <button onClick={clearHistory} className="text-xs text-white/70 hover:text-white" title="Clear chat">
              🗑️
            </button>
          )}
          {onClose && (
            <button onClick={onClose} className="text-xs text-white/70 hover:text-white" title="Close">
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 text-def-xs space-y-2">
          <div>
            <label className="def-label text-xs">Model</label>
            <select
              value={config.selectedModel}
              onChange={(e) => setModel(e.target.value as typeof config.selectedModel)}
              className="def-select text-xs"
            >
              {AI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
          {activeModel?.requiresApiKey && (
            <div>
              <label className="def-label text-xs">
                {activeModel.provider === 'openai' ? 'OpenAI' : 'Anthropic'} API Key
              </label>
              <div className="flex gap-1">
                <input
                  type="password"
                  value={tempKey}
                  onChange={(e) => setTempKey(e.target.value)}
                  placeholder="sk-..."
                  className="def-input text-xs flex-1"
                />
                <button
                  onClick={() => {
                    setApiKey(activeModel.provider as 'openai' | 'anthropic', tempKey);
                    setTempKey('');
                  }}
                  className="def-button text-xs px-2 py-1"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 text-def-xs mt-8">
            <p className="text-2xl mb-2" aria-hidden="true">🤖</p>
            <p>Ask me about RAIDD items, pillar scores,</p>
            <p>or request a leadership report summary.</p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={[
                'max-w-[85%] rounded-lg px-3 py-2 text-def-sm',
                msg.role === 'user'
                  ? 'bg-[#1A1A2E] text-white'
                  : 'bg-gray-100 text-gray-800',
              ].join(' ')}
              style={{ whiteSpace: 'pre-wrap' }}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-500 rounded-lg px-3 py-2 text-def-sm">
              Thinking…
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-3">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about risks, reports, pillar scores…"
            rows={2}
            className="def-input text-def-sm flex-1 resize-none"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="def-button px-3 py-1 self-end disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
        <p className="text-def-xs text-gray-400 mt-1">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}
