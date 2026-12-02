"use client";

import React from "react";
import { X, CheckCircle2, CircleDashed, FileText, ArrowRight } from "lucide-react";
import { SKILLS } from "@/data/catalogue";
import { EvidenceLevel, SkillEvidence } from "@/lib/types";

export function EvidenceBadge({ level }: { level: EvidenceLevel }) {
  switch (level) {
    case "assessed":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
          <CheckCircle2 className="h-3 w-3" />
          Assessed in this task
        </span>
      );
    case "practised":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-300">
          Practised
        </span>
      );
    case "self-reported":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
          Self-reported
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <EvidenceBadge level={level} />
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {skill.category === "shared"
                  ? "Transferable skill"
                  : skill.category === "data-analyst"
                  ? "Data Analyst"
                  : "UX Designer"}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900">
              {skill.name}
            </h3>
            <p className="mt-1 text-sm text-slate-600">{skill.description}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close evidence panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
          {evidence ? (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Demonstrated Summary
                </p>
                <p className="mt-1 text-sm text-slate-800">{evidence.summary}</p>
              </div>

              {evidence.submittedExcerpt && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    Evidence: Your Submitted Work
                  </p>
                  <p className="mt-1.5 font-mono text-xs leading-relaxed text-slate-700">
                    “{evidence.submittedExcerpt}”
                  </p>
                </div>
              )}

              {evidence.feedbackQuote && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Rubric Feedback
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {evidence.feedbackQuote}
                  </p>
                </div>
              )}

              <div className="rounded-lg bg-blue-50/70 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Next Gap to Close
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {evidence.nextGap}
                </p>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              <p className="font-medium text-slate-800">
                No evidence recorded yet for this skill.
              </p>
              <p className="mt-1">
                Next gap: {skill.nextGapDefault}
              </p>
              {onTryExperiment && (
                <button
                  onClick={() => {
                    onClose();
                    onTryExperiment();
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Try a career experiment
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
