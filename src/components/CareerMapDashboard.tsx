"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  GitFork,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { ROLES, SKILLS } from "@/data/catalogue";
import { buildCareerPlan, getSkillName } from "@/lib/planner";
import { useFork } from "@/lib/store";
import { RoleId } from "@/lib/types";
import { EvidenceBadge, SkillEvidenceModal } from "./SkillEvidenceModal";

export function CareerMapDashboard() {
  const {
    discovery,
    activeRole,
    evidenceBySkill,
    startedActivityIds,
    submissions,
    setActiveRole,
    updateDiscovery,
    toggleStartedActivity,
    setActiveTab,
    setExperimentRole,
  } = useFork();

  const [whatIfRole, setWhatIfRole] = useState<RoleId | null>(null);
  const [whatIfHours, setWhatIfHours] = useState<number | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const previewRole = whatIfRole ?? activeRole;
  const previewHours = whatIfHours ?? discovery.weeklyHours;
  const isComparing =
    previewRole !== activeRole || previewHours !== discovery.weeklyHours;

  const originalPlan = useMemo(
    () =>
      buildCareerPlan({
        roleId: activeRole,
        weeklyHours: discovery.weeklyHours,
        evidenceBySkill,
        startedActivityIds,
      }),
    [activeRole, discovery.weeklyHours, evidenceBySkill, startedActivityIds]
  );

  const revisedPlan = useMemo(
    () =>
      buildCareerPlan({
        roleId: previewRole,
        weeklyHours: previewHours,
        evidenceBySkill,
        startedActivityIds,
        previousRoleId: activeRole,
        previousWeeklyHours: discovery.weeklyHours,
      }),
    [
      previewRole,
      previewHours,
      evidenceBySkill,
      startedActivityIds,
      activeRole,
      discovery.weeklyHours,
    ]
  );

  const activePlan = isComparing ? revisedPlan : originalPlan;
  const nextTask = activePlan.activities.find((a) => a.status === "active");
  const hasAnyExperiment = Object.keys(submissions).length > 0;
  const otherRole: RoleId =
    activeRole === "data-analyst" ? "ux-designer" : "data-analyst";

  const applyPivot = () => {
    if (whatIfRole) setActiveRole(whatIfRole);
    if (whatIfHours !== null) updateDiscovery({ weeklyHours: whatIfHours });
    setWhatIfRole(null);
    setWhatIfHours(null);
  };

  const resetWhatIf = () => {
    setWhatIfRole(null);
    setWhatIfHours(null);
  };

  return (
    <div className="space-y-6">
      {/* Hero / Destination Scoreboard */}
      <section className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF3B]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
                <GitFork className="h-3.5 w-3.5" />
                Active Destination
              </span>
              <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 font-mono text-[11px] text-zinc-400">
                {discovery.weeklyHours}h/wk · {originalPlan.estimatedWeeks} wks left
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {ROLES[activeRole].title}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400 sm:text-base">
              Try the work. Keep your evidence. Pivot anytime without starting
              over.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setExperimentRole(
                  !submissions[activeRole] ? activeRole : otherRole
                );
                setActiveTab("experiment");
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B8FF3B] px-5 py-3 text-sm font-bold text-zinc-950 transition hover:bg-[#c8ff63]"
            >
              {hasAnyExperiment
                ? `Try ${ROLES[otherRole].title} experiment`
                : "Try your first career experiment"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scoreboard Strip */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-zinc-800/80 pt-5">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Evidenced Skills
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#B8FF3B]">
              {activePlan.carriedForwardSkills.length}
              <span className="text-sm font-normal text-zinc-500">
                /{ROLES[activePlan.roleId].requiredSkillIds.length}
              </span>
            </div>
          </div>
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Remaining Work
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {activePlan.totalRemainingHours}h
            </div>
          </div>
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Timeline
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {activePlan.estimatedWeeks}w
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid: Next Practical Task + Skills (7 cols) | What-If Controls (5 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Next Practical Task */}
          <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#B8FF3B]">
                Next Practical Task
              </span>
              {nextTask && (
                <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-xs text-zinc-300">
                  {nextTask.hours}h · Wk {nextTask.startWeek}–{nextTask.endWeek}
                </span>
              )}
            </div>

            {nextTask ? (
              <div className="mt-3">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  {nextTask.title}
                </h2>
                <p className="mt-1.5 text-sm text-zinc-400">
                  {nextTask.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-medium text-zinc-200">
                    {nextTask.resourceProvider}
                  </span>
                  <span>{nextTask.resourceTitle}</span>
                  <span className="text-[#B8FF3B]">· {nextTask.resourceCost}</span>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-4">
                  <button
                    type="button"
                    onClick={() => toggleStartedActivity(nextTask.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                      startedActivityIds.includes(nextTask.id)
                        ? "border-[#B8FF3B] bg-[#B8FF3B]/10 text-[#B8FF3B]"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    {startedActivityIds.includes(nextTask.id)
                      ? "In-Progress (saved on pivot)"
                      : "Mark In-Progress"}
                  </button>
                  {!hasAnyExperiment && (
                    <button
                      type="button"
                      onClick={() => {
                        setExperimentRole(activeRole);
                        setActiveTab("experiment");
                      }}
                      className="text-xs font-medium text-[#B8FF3B] hover:underline"
                    >
                      Or take the 6-min test drive →
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-zinc-400">
                All required activities for this plan are satisfied by your
                demonstrated evidence.
              </p>
            )}
          </div>

          {/* Clickable Skill Matrix */}
          <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Skill Evidence ({ROLES[activePlan.roleId].title})
              </h3>
              <span className="font-mono text-xs text-zinc-500">
                Click any skill
              </span>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {ROLES[activePlan.roleId].requiredSkillIds.map((skillId) => {
                const skill = SKILLS.find((s) => s.id === skillId);
                if (!skill) return null;
                const ev = evidenceBySkill[skillId];
                const isCarried =
                  isComparing &&
                  activePlan.carriedForwardSkills.includes(skillId);

                return (
                  <button
                    key={skillId}
                    type="button"
                    onClick={() => setSelectedSkillId(skillId)}
                    className={`flex flex-col items-start justify-between rounded-xl border p-3.5 text-left transition hover:border-[#B8FF3B]/50 ${
                      isCarried
                        ? "border-[#B8FF3B]/40 bg-[#B8FF3B]/5"
                        : "border-zinc-800 bg-zinc-950/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <EvidenceBadge level={ev?.level ?? "not-started"} />
                      {skill.category === "shared" && (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Shared
                        </span>
                      )}
                    </div>
                    <span className="mt-2.5 text-sm font-semibold text-zinc-100">
                      {skill.name}
                    </span>
                    <span className="mt-1 text-xs text-zinc-500">
                      {ev ? "Open evidence →" : "View gap →"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: "What if?" Planner */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#B8FF3B]" />
                <h3 className="text-base font-bold text-white">
                  “What if?” Planner
                </h3>
              </div>
              {isComparing && (
                <button
                  type="button"
                  onClick={resetWhatIf}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Change your time or direction to preview what carries forward.
            </p>

            {/* Quick-click presets */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setWhatIfHours(3)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  previewHours === 3
                    ? "border-[#B8FF3B] bg-[#B8FF3B]/10 text-[#B8FF3B]"
                    : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  “I now have 3 hours per week.”
                </span>
                <span className="font-mono text-[11px]">3h/wk</span>
              </button>

              <button
                type="button"
                onClick={() => setWhatIfRole(otherRole)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  previewRole === otherRole
                    ? "border-[#B8FF3B] bg-[#B8FF3B]/10 text-[#B8FF3B]"
                    : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <GitFork className="h-3.5 w-3.5" />
                  “I want to explore {ROLES[otherRole].title} instead.”
                </span>
                <span className="font-mono text-[11px]">Pivot</span>
              </button>
            </div>

            {/* Sliders & Role Toggle */}
            <div className="mt-5 space-y-4 border-t border-zinc-800/80 pt-4">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-zinc-300">
                  <span>Weekly study budget</span>
                  <span className="font-mono font-bold text-[#B8FF3B]">
                    {previewHours} hrs/wk
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={previewHours}
                  onChange={(e) => setWhatIfHours(Number(e.target.value))}
                  className="mt-2 w-full accent-[#B8FF3B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(["data-analyst", "ux-designer"] as RoleId[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setWhatIfRole(r)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      previewRole === r
                        ? "border-[#B8FF3B] bg-[#B8FF3B] text-zinc-950"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    {ROLES[r].title}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Explanation */}
            <div
              key={`${previewRole}-${previewHours}`}
              className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4 animate-plan-change"
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
                <Sparkles className="h-3.5 w-3.5" />
                {isComparing ? "Pivot Breakdown" : "Plan Logic"}
              </div>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-zinc-300">
                {revisedPlan.explanations.map((exp, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8FF3B]" />
                    <span>{exp}</span>
                  </li>
                ))}
              </ul>

              {isComparing && (
                <button
                  type="button"
                  onClick={applyPivot}
                  className="mt-4 w-full rounded-xl bg-[#B8FF3B] px-3 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-[#c8ff63]"
                >
                  Apply this pivot
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison */}
      <section
        key={`plan-grid-${previewRole}-${previewHours}`}
        className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 animate-plan-change"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#B8FF3B]" />
            <h3 className="text-base font-bold text-white">
              {isComparing
                ? "Original vs. Revised Plan"
                : `Learning Sequence · ${ROLES[originalPlan.roleId].title}`}
            </h3>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">
            Ordered by prerequisites
          </span>
        </div>

        <div
          className={`mt-4 grid gap-6 ${
            isComparing ? "md:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {/* Original Plan */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                  {isComparing ? "Original" : "Active"}
                </span>
                <div className="text-sm font-bold text-white">
                  {ROLES[originalPlan.roleId].title} ·{" "}
                  {originalPlan.weeklyHours}h/wk
                </div>
              </div>
              <div className="text-right font-mono text-xs text-zinc-400">
                <div>{originalPlan.totalRemainingHours}h</div>
                <div>{originalPlan.estimatedWeeks} wks</div>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {originalPlan.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-zinc-800/80 bg-[#111114] p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-semibold text-zinc-100">
                      {act.status === "completed-via-evidence" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#B8FF3B]" />
                      )}
                      {act.title}
                    </div>
                    <div className="mt-0.5 text-zinc-500">
                      {act.skillIds.map(getSkillName).join(" · ")}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[11px] text-zinc-400">
                    {act.status === "completed-via-evidence" ? (
                      <span className="rounded bg-[#B8FF3B]/15 px-1.5 py-0.5 text-[#B8FF3B]">
                        Credited
                      </span>
                    ) : (
                      <span>
                        {act.hours}h · Wk {act.startWeek}–{act.endWeek}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revised Plan */}
          {isComparing && (
            <div className="rounded-xl border border-[#B8FF3B]/35 bg-[#B8FF3B]/[0.03] p-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#B8FF3B]">
                    Revised (What-If)
                  </span>
                  <div className="text-sm font-bold text-white">
                    {ROLES[revisedPlan.roleId].title} ·{" "}
                    {revisedPlan.weeklyHours}h/wk
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-[#B8FF3B]">
                  <div>{revisedPlan.totalRemainingHours}h</div>
                  <div className="font-bold">
                    {revisedPlan.estimatedWeeks} wks
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {revisedPlan.activities.map((act) => {
                  const isNewModule =
                    act.role !== "shared" &&
                    act.role !== originalPlan.roleId;
                  return (
                    <div
                      key={act.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-3 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-zinc-100">
                          {act.status === "completed-via-evidence" && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#B8FF3B]" />
                          )}
                          {act.title}
                          {act.status === "completed-via-evidence" && (
                            <span className="rounded bg-[#B8FF3B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#B8FF3B]">
                              Carries forward
                            </span>
                          )}
                          {isNewModule && (
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                              New
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-zinc-500">
                          {act.skillIds.map(getSkillName).join(" · ")}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[11px] text-zinc-300">
                        {act.status === "completed-via-evidence" ? (
                          <span className="text-[#B8FF3B]">Credited</span>
                        ) : (
                          <span>
                            {act.hours}h · Wk {act.startWeek}–{act.endWeek}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {revisedPlan.pausedActivities.map((paused) => (
                  <div
                    key={paused.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-700 bg-zinc-950 p-3 text-xs text-zinc-400"
                  >
                    <div>
                      <span className="font-medium text-zinc-200">
                        {paused.title}
                      </span>{" "}
                      — saved, leaves active plan
                    </div>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      Saved
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <SkillEvidenceModal
        skillId={selectedSkillId}
        evidence={selectedSkillId ? evidenceBySkill[selectedSkillId] : undefined}
        onClose={() => setSelectedSkillId(null)}
        onTryExperiment={() => {
          setExperimentRole(activeRole);
          setActiveTab("experiment");
        }}
      />
    </div>
  );
}
