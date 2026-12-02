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
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF3B]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
            <Award className="h-3.5 w-3.5" />
            Evidence Profile
          </span>
          <h2 className="mt-2 text-2xl font-bold text-white">
            {discovery.name || "Student"}’s Skill Evidence
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Click any skill to inspect the work behind it.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-5 py-3 text-right">
          <div className="font-mono text-2xl font-bold text-[#B8FF3B]">
            {evidencedCount}/{SKILLS.length}
          </div>
          <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Evidenced
          </div>
        </div>
      </div>

      {/* Performance vs Interest */}
      <div className="grid gap-4 md:grid-cols-2">
        {(["data-analyst", "ux-designer"] as RoleId[]).map((roleId) => {
          const sub = submissions[roleId];
          const ref = reflections[roleId];
          return (
            <div
              key={roleId}
              className="rounded-2xl border border-zinc-800 bg-[#111114] p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  {ROLES[roleId].title}
                </h3>
                {sub ? (
                  <span className="rounded-full bg-[#B8FF3B]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#B8FF3B]">
                    Completed
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setExperimentRole(roleId);
                      setActiveTab("experiment");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#B8FF3B] hover:underline"
                  >
                    Try experiment <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {sub ? (
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-zinc-950 px-3 py-2">
                    <span className="text-zinc-400">Performance</span>
                    <span className="font-mono font-bold text-white">
                      {sub.performanceScore}/100
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-zinc-950 px-3 py-2">
                    <span className="text-zinc-400">Enjoyment</span>
                    <span className="font-mono font-bold text-[#B8FF3B]">
                      {ref ? `${ref.enjoyment}/5` : "—"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-zinc-500">
                  Not completed yet ({ROLES[roleId].experimentDuration}).
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* All 10 Skills */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-[#B8FF3B]" />
          <h3 className="text-base font-bold text-white">All Skills</h3>
        </div>

        <div className="mt-4 divide-y divide-zinc-800/80">
          {SKILLS.map((skill) => {
            const ev = evidenceBySkill[skill.id];
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkillId(skill.id)}
                className="flex w-full flex-col justify-between gap-2 py-3.5 text-left transition hover:bg-zinc-900/50 sm:flex-row sm:items-center sm:px-2"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      {skill.name}
                    </span>
                    <EvidenceBadge level={ev?.level ?? "not-started"} />
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {ev ? ev.summary : skill.description}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-medium text-[#B8FF3B]">
                  Inspect →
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
