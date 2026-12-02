import React, { useState } from 'react';
import { CheckCircle2, XCircle, ArrowRight, FileText } from 'lucide-react';
import { ROLES, SKILL_BY_ID } from '../lib/catalog';
import type { EvidenceLevel, SkillEvidenceRecord } from '../lib/types';

export const EVIDENCE_LEVEL_META: Record<
  EvidenceLevel,
  { label: string; textClass: string; borderClass: string; bgClass: string }
> = {
  assessed_in_task: {
    label: 'Assessed in this task',
    textClass: 'text-[#0B0B0B]',
    borderClass: 'border-[#0B0B0B]',
    bgClass: 'bg-[#A0F532]',
  },
  practised: {
    label: 'Practised',
    textClass: 'text-[#0B0B0B]',
    borderClass: 'border-[#0B0B0B]',
    bgClass: 'bg-[#E9FFCF]',
  },
  self_reported: {
    label: 'Self-reported',
    textClass: 'text-amber-200',
    borderClass: 'border-amber-400/40',
    bgClass: 'bg-amber-950/60',
  },
  not_evidenced: {
    label: 'Not yet evidenced',
    textClass: 'text-zinc-300',
    borderClass: 'border-white/20',
    bgClass: 'bg-[#1F1F1F]',
  },
};

interface SkillEvidenceDetailProps {
  skillId: string;
  record: SkillEvidenceRecord;
  onStartExperiment?: (roleId: 'data_analyst' | 'ux_designer') => void;
  onSelfReport?: (skillId: string, note: string) => Promise<void>;
}

export const SkillEvidenceDetail: React.FC<SkillEvidenceDetailProps> = ({
  skillId,
  record,
  onStartExperiment,
  onSelfReport,
}) => {
  const def = SKILL_BY_ID[skillId];
  const [selfNote, setSelfNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (!def) return null;

  const meta = EVIDENCE_LEVEL_META[record.level];
  const primaryRole = def.roles[0];

  const handleSelfReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSelfReport) return;
    setSaving(true);
    try {
      await onSelfReport(skillId, selfNote);
      setSelfNote('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5 text-white">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-400">
            {def.roles.map((r) => ROLES[r].title).join(' · ')}
            {def.transferableNote ? ' · Transferable skill' : ''}
          </p>
          <h3 className="text-lg font-bold text-white">{def.name}</h3>
          <p className="text-sm text-zinc-300">{def.summary}</p>
        </div>
        <span
          className={`inline-flex items-center self-start px-3 py-1 text-xs font-semibold rounded-full border whitespace-nowrap shrink-0 ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
        >
          {meta.label}
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs font-semibold text-zinc-400 mb-1">Current standing</p>
          <p className="text-sm font-medium text-white">{record.headline}</p>
        </div>

        <div>
          <p className="text-xs font-semibold text-zinc-400 mb-1">Supporting work &amp; evidence</p>
          <p className="text-sm text-zinc-300 leading-relaxed">{record.evidenceNote}</p>
        </div>

        {record.rawSubmissionSummary && (
          <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 mb-1.5">
              <FileText className="w-3.5 h-3.5 text-[#A0F532]" aria-hidden="true" />
              <span>Submitted explanation excerpt</span>
            </div>
            <p className="text-sm text-zinc-100 italic leading-relaxed">
              &ldquo;{record.rawSubmissionSummary}&rdquo;
            </p>
          </div>
        )}

        {record.deterministicChecks && record.deterministicChecks.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-zinc-400">Verified calculations</p>
            <div className="divide-y divide-white/10 border border-white/15 rounded-xl bg-[#1A1A1A]">
              {record.deterministicChecks.map((check) => (
                <div key={check.id} className="p-3 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-medium text-white">{check.label}</p>
                    <p className="text-zinc-400 font-mono tabular-nums">
                      Submitted: {check.submitted} · Expected: {check.expected}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                      check.passed ? 'text-[#A0F532]' : 'text-amber-300'
                    }`}
                  >
                    {check.passed ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Passed
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Review
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {record.supportingQuotes && record.supportingQuotes.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-zinc-400">Rubric observations</p>
            <div className="space-y-2.5">
              {record.supportingQuotes.map((q, idx) => (
                <div key={idx} className="bg-[#1A1A1A] border border-white/10 rounded-xl p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-[#A0F532]">{q.criterion}</p>
                  <p className="text-xs text-zinc-300">
                    Evidence quote: <span className="text-white">&ldquo;{q.evidence_quote}&rdquo;</span>
                  </p>
                  <p className="text-xs text-zinc-300">{q.feedback}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-zinc-400">Next gap to close</p>
            <p className="text-sm text-white">{record.nextGap}</p>
          </div>
          {record.level === 'not_evidenced' && onStartExperiment && (
            <button
              type="button"
              onClick={() => onStartExperiment(primaryRole)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full transition-colors cursor-pointer"
            >
              Test in {ROLES[primaryRole].title} experiment
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {record.level === 'not_evidenced' && onSelfReport && (
        <form onSubmit={handleSelfReport} className="pt-4 border-t border-white/10 space-y-2">
          <label htmlFor={`self-report-${skillId}`} className="block text-xs font-medium text-zinc-400">
            Already practised this in a class or club? Mark as self-reported:
          </label>
          <div className="flex gap-2">
            <input
              id={`self-report-${skillId}`}
              type="text"
              value={selfNote}
              onChange={(e) => setSelfNote(e.target.value)}
              placeholder="e.g., Built a signup survey in STAT 201"
              className="flex-1 px-3 py-2 text-xs bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#242424] hover:bg-[#303030] border border-white/15 rounded-full transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Mark self-reported'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
