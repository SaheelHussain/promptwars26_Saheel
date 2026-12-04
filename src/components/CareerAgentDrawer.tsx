import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Bot, Send, X } from 'lucide-react';
import type { AgentChatMessage } from '../lib/agentChatHistory';
import type {
  AgentConversationMessage,
  AgentProposedAction,
  AgentResponse,
} from '../lib/types';

interface CareerAgentDrawerProps {
  open: boolean;
  onClose: () => void;
  history: AgentChatMessage[];
  onAppendHistory: (message: AgentChatMessage) => void;
  onAskAgent: (
    message: string,
    conversationHistory: AgentConversationMessage[]
  ) => Promise<AgentResponse>;
  onApplyAction: (action: AgentProposedAction) => Promise<void>;
}

const QUICK_PROMPTS = [
  'Connect my experiment results with my best next step',
  'I only have 3 hours this week—adjust my plan honestly',
  'Should I switch to Product Manager or UX Designer?',
  'Which opportunity fits my current verified skills?',
];

export const CareerAgentDrawer: React.FC<CareerAgentDrawerProps> = ({
  open,
  onClose,
  history,
  onAppendHistory,
  onAskAgent,
  onApplyAction,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const submitMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError(null);
    setInput('');
    onAppendHistory({ role: 'user', text: trimmed });
    setLoading(true);
    try {
      const conversationHistory = history.slice(-8).map(({ role, text }) => ({ role, text }));
      const res = await onAskAgent(trimmed, conversationHistory);
      onAppendHistory({
        role: 'agent',
        text: res.reply,
        insight: res.crossModuleInsight,
        action: res.proposedAction ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Career Agent failed to respond.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (action: AgentProposedAction) => {
    setApplying(true);
    try {
      await onApplyAction(action);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply recommended action.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="FORK AI Career Agent"
    >
      <div className="w-full max-w-lg bg-[#0B0B0B] border-l border-white/15 h-full flex flex-col">
        <div className="p-5 border-b border-white/15 flex items-center justify-between gap-4 bg-[#141414]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#A0F532] text-[#0B0B0B] flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">AI Career Agent</h2>
              <p className="text-xs text-zinc-400">
                Connected across Discover, Experiments, Roadmap, Showcase &amp; Opportunities
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Career Agent"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {history.length === 0 ? (
            <div className="space-y-4">
              <div className="bg-[#141414] border border-white/15 rounded-2xl p-4 space-y-2">
                <p className="text-xs font-semibold text-[#A0F532]">
                  Make everything connected
                </p>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  Ask me to connect your experiment scores with enjoyment signals, adapt your weekly hours, or jump directly to the next skill gap or opportunity.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-400">Try asking:</p>
                <div className="space-y-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void submitMessage(q)}
                      className="w-full text-left px-3.5 py-2.5 text-xs font-medium text-zinc-200 bg-[#141414] hover:bg-[#1E1E1E] border border-white/15 rounded-xl transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            history.map((item, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-4 space-y-2.5 ${
                  item.role === 'user'
                    ? 'bg-[#1F1F1F] border border-white/15 ml-8'
                    : 'bg-[#141414] border border-white/15 mr-4'
                }`}
              >
                <p className="text-[11px] font-semibold text-zinc-400">
                  {item.role === 'user' ? 'You' : 'Career Agent'}
                </p>
                <p className="text-sm text-white leading-relaxed">{item.text}</p>
                {item.insight && (
                  <p className="text-xs text-[#E9FFCF] bg-[#1A260D] border border-[#A0F532]/30 rounded-xl p-3">
                    <span className="font-semibold text-[#A0F532]">Cross-module insight:</span>{' '}
                    {item.insight}
                  </p>
                )}
                {item.action && (
                  <button
                    type="button"
                    disabled={applying}
                    onClick={() => void handleApply(item.action!)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>{applying ? 'Applying...' : item.action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="bg-[#141414] border border-white/15 rounded-2xl p-4 text-xs text-zinc-400 animate-pulse">
              Reading your workspace state and connecting insights...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 text-xs text-red-200 bg-red-950/60 border border-red-400/40 rounded-xl"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitMessage(input);
          }}
          className="p-4 border-t border-white/15 bg-[#141414] flex gap-2"
        >
          <label htmlFor="career-agent-input" className="sr-only">
            Ask your AI Career Agent
          </label>
          <input
            id="career-agent-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about pivots, hours, showcase, or readiness..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-[#0B0B0B] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message to Career Agent"
            className="inline-flex items-center justify-center px-4 py-2.5 bg-[#A0F532] text-[#0B0B0B] rounded-xl font-bold hover:bg-[#b1f952] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
