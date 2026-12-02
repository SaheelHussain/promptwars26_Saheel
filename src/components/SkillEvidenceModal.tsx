"use client";

import React from "react";
import { X, CheckCircle2, CircleDashed, FileText, ArrowRight } from "lucide-react";
import { SKILLS } from "@/data/catalogue";
import { EvidenceLevel, SkillEvidence } from "@/lib/types";

export function EvidenceBadge({ level }: { level: EvidenceLevel }) {
  switch (level) {
    case "assessed":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#B8FF3B]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#B8FF3B] ring-1 ring-inset ring-[#B8FF3B]/30">
          <CheckCircle2 className="h-3 w-3" />
          Assessed
        </span>
      );
    case "practised":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 ring-1 ring-inset ring-zinc-700">
          Practised
        </span>
      );
    case "self-reported":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 ring-1 ring-inset ring-zinc-700">
          Self-reported
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500 ring-1 ring-inset ring-zinc-800">
          <CircleDashed className="h-3 w-3" />
          Not started
        </span>
      );
  }
}

export function SkillEvidenceModal({
  skillId,
  evidence,
  onClose,
  onTryExperiment,
}: {
  skillId: string | null;
  evidence?: SkillEvidence;
  onClose: () => void;
  onTryExperiment?: () => void;
}) {
  if (!skillId) return null;
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill) return null;

  const level: EvidenceLevel = evidence?.level ?? "not-started";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#111114] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <EvidenceBadge level={level} />
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                {skill.category === "shared"
                  ? "Transferable"
                  : skill.category === "data-analyst"
                  ? "Data Analyst"
                  : "UX Designer"}
              </span>
            </div>
            <h3 className="text-lg font-bold tracking-tight text-white">
              {skill.name}
            </h3>
            <p className="mt-1 text-sm text-zinc-400">{skill.description}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-white"
            aria-label="Close evidence panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 border-t border-zinc-800 pt-4">
          {evidence ? (
            <>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                  Demonstrated
                </p>
                <p className="mt-1 text-sm text-zinc-200">{evidence.summary}</p>
              </div>

              {evidence.submittedExcerpt && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#B8FF3B]">
                    <FileText className="h-3.5 w-3.5" />
                    Your Submitted Work
                  </p>
                  <p className="mt-1.5 font-mono text-xs leading-relaxed text-zinc-300">
                    “{evidence.submittedExcerpt}”
                  </p>
                </div>
              )}

              {evidence.feedbackQuote && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Feedback
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    {evidence.feedbackQuote}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-[#B8FF3B]/25 bg-[#B8FF3B]/5 p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#B8FF3B]">
                  Next Gap
                </p>
                <p className="mt-1 text-sm text-zinc-200">{evidence.nextGap}</p>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
              <p className="font-medium text-zinc-200">
                No evidence recorded yet.
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Next gap: {skill.nextGapDefault}
              </p>
              {onTryExperiment && (
                <button
                  onClick={() => {
                    onClose();
                    onTryExperiment();
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#B8FF3B] px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#c8ff63]"
                >
                  Try career experiment
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
