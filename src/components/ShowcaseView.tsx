"use client";

import React, { useState } from "react";
import { Award, ArrowRight, FileCheck2 } from "lucide-react";
import { ROLES, SKILLS } from "@/data/catalogue";
import { useFork } from "@/lib/store";
import { RoleId } from "@/lib/types";
import { EvidenceBadge, SkillEvidenceModal } from "./SkillEvidenceModal";

export function ShowcaseView() {
  const {
    discovery,
    evidenceBySkill,
    submissions,
    reflections,
    setActiveTab,
    setExperimentRole,
  } = useFork();
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const evidencedCount = Object.values(evidenceBySkill).filter(
    (e) => e.level === "assessed" || e.level === "practised"
  ).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
            <Award className="h-3.5 w-3.5" />
            Step 5 · Evidence Profile
          </span>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">
            {discovery.name || "Student"}’s Verifiable Skill Profile
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Every skill claim opens the actual submission, feedback quote, and
            remaining gap — no opaque “92% job-ready” score.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-right">
          <div className="font-mono text-2xl font-semibold text-blue-600">
            {evidencedCount}/{SKILLS.length}
          </div>
          <div className="text-xs text-slate-500">
            Skills with task evidence
          </div>
        </div>
      </div>

      {/* Interest vs Demonstrated Performance comparison across experiments */}
      <div className="grid gap-4 md:grid-cols-2">
        {(["data-analyst", "ux-designer"] as RoleId[]).map((roleId) => {
          const sub = submissions[roleId];
          const ref = reflections[roleId];
          return (
            <div
              key={roleId}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {ROLES[roleId].title} Test Drive
                </h3>
                {sub ? (
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                    Completed
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setExperimentRole(roleId);
                      setActiveTab("experiment");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                  >
                    Try experiment <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {sub ? (
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded bg-slate-50 px-3 py-2">
                    <span className="text-slate-600">
                      Demonstrated Performance
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {sub.performanceScore}/100
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded bg-slate-50 px-3 py-2">
                    <span className="text-slate-600">
                      Reported Enjoyment
                    </span>
                    <span className="font-mono font-semibold text-blue-600">
                      {ref ? `${ref.enjoyment}/5` : "Not reflected yet"}
                    </span>
                  </div>
                  {ref?.enjoyedText && (
                    <p className="text-slate-600">
                      <span className="font-medium text-slate-800">
                        Enjoyed:
                      </span>{" "}
                      {ref.enjoyedText}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  Complete the {ROLES[roleId].experimentDuration} test drive to
                  record performance and enjoyment evidence.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* All 10 Skills List */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-blue-600" />
          <h3 className="text-base font-semibold text-slate-900">
            All Tracked Skills (Click to Inspect Evidence)
          </h3>
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {SKILLS.map((skill) => {
            const ev = evidenceBySkill[skill.id];
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkillId(skill.id)}
                className="flex w-full flex-col justify-between gap-2 py-3.5 text-left transition hover:bg-slate-50/80 sm:flex-row sm:items-center sm:px-2"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {skill.name}
                    </span>
                    <EvidenceBadge level={ev?.level ?? "not-started"} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {ev ? ev.summary : skill.description}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Next gap: {ev ? ev.nextGap : skill.nextGapDefault}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-blue-600">
                  Open evidence →
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <SkillEvidenceModal
        skillId={selectedSkillId}
        evidence={selectedSkillId ? evidenceBySkill[selectedSkillId] : undefined}
        onClose={() => setSelectedSkillId(null)}
        onTryExperiment={() => setActiveTab("experiment")}
      />
    </div>
  );
}
