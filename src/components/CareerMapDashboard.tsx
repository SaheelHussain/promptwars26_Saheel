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

  // "What if?" local preview controls (defaulting to current active state)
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

  const otherRole: RoleId =
    activeRole === "data-analyst" ? "ux-designer" : "data-analyst";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Destination Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                <GitFork className="h-3.5 w-3.5" />
                Active Career Destination
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-600">
                {discovery.weeklyHours}h/week · {originalPlan.estimatedWeeks}{" "}
                weeks remaining
              </span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              {ROLES[activeRole].title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {ROLES[activeRole].tagline}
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
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              {hasAnyExperiment
                ? `Try ${ROLES[otherRole].title} experiment`
                : "Try your first career experiment"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Centerpiece Grid: Next Practical Task + Plan (Left 7 cols) & "What if?" Controls (Right 5 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Next Practical Task & Skill Map */}
        <div className="space-y-6 lg:col-span-7">
          {/* Next Practical Task in the centre */}
          <div className="rounded-xl border border-blue-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Next Practical Task
              </span>
              {nextTask && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-600">
                  {nextTask.hours}h · Weeks {nextTask.startWeek}–
                  {nextTask.endWeek}
                </span>
              )}
            </div>

            {nextTask ? (
              <div className="mt-2">
                <h3 className="text-lg font-semibold text-slate-900">
                  {nextTask.title}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {nextTask.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                    {nextTask.resourceProvider}
                  </span>
                  <span>·</span>
                  <span>{nextTask.resourceTitle}</span>
                  <span>·</span>
                  <span className="font-medium text-emerald-700">
                    {nextTask.resourceCost}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => toggleStartedActivity(nextTask.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      startedActivityIds.includes(nextTask.id)
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    {startedActivityIds.includes(nextTask.id)
                      ? "Marked as In-Progress (saved on pivot)"
                      : "Mark as In-Progress"}
                  </button>
                  {!hasAnyExperiment && (
                    <button
                      type="button"
                      onClick={() => {
                        setExperimentRole(activeRole);
                        setActiveTab("experiment");
                      }}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Or take the 6-min test drive first →
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                All required activities for this plan are satisfied by your
                demonstrated evidence!
              </p>
            )}
          </div>

          {/* Clickable Skill Evidence Matrix */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Required Skills for {ROLES[activePlan.roleId].title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Click any skill to inspect its supporting work, feedback, and
                  next gap.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500">
                {activePlan.carriedForwardSkills.length}/
                {ROLES[activePlan.roleId].requiredSkillIds.length} evidenced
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
                    className={`flex flex-col items-start justify-between rounded-lg border p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/30 ${
                      isCarried
                        ? "border-blue-200 bg-blue-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <EvidenceBadge level={ev?.level ?? "not-started"} />
                      {skill.category === "shared" && (
                        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Transferable
                        </span>
                      )}
                    </div>
                    <span className="mt-2 text-sm font-medium text-slate-900">
                      {skill.name}
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
                      {ev ? "Inspect evidence →" : "View next gap →"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: "What if?" Planner Controls */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  “What if?” Planner
                </h3>
              </div>
              {isComparing && (
                <button
                  type="button"
                  onClick={resetWhatIf}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Test a life or career pivot. FORK shows what carries forward, what
              changes, and why.
            </p>

            {/* Quick-action buttons from spec */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setWhatIfHours(3)}
                className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  previewHours === 3
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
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
                className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  previewRole === otherRole
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                }`}
              >
                <span className="flex items-center gap-2">
                  <GitFork className="h-3.5 w-3.5" />
                  “I want to explore {ROLES[otherRole].title} instead.”
                </span>
                <span className="text-[11px]">Pivot</span>
              </button>
            </div>

            {/* Fine-grained controls */}
            <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Weekly study time</span>
                  <span className="font-mono font-semibold text-blue-600">
                    {previewHours} hrs/week
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={previewHours}
                  onChange={(e) => setWhatIfHours(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-600"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">
                  Target direction
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["data-analyst", "ux-designer"] as RoleId[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setWhatIfRole(r)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        previewRole === r
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {ROLES[r].title}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Explanation Box */}
            <div
              key={`${previewRole}-${previewHours}`}
              className="mt-5 rounded-lg border border-blue-100 bg-blue-50/60 p-4 animate-plan-change"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                <Sparkles className="h-3.5 w-3.5" />
                {isComparing ? "What changes in this pivot" : "Current plan logic"}
              </div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                {revisedPlan.explanations.map((exp, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                    <span>{exp}</span>
                  </li>
                ))}
              </ul>

              {isComparing && (
                <button
                  type="button"
                  onClick={applyPivot}
                  className="mt-4 w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                >
                  Apply this pivot to my active plan
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Original vs Revised Plan Comparison */}
      <div
        key={`plan-grid-${previewRole}-${previewHours}`}
        className="rounded-xl border border-slate-200 bg-white p-6 animate-plan-change"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">
              {isComparing
                ? "Side-by-Side Comparison: Original vs. Revised Plan"
                : `Active Learning Sequence (${ROLES[originalPlan.roleId].title})`}
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Ordered by prerequisites · Never shrinks work hours artificially
          </span>
        </div>

        <div
          className={`mt-4 grid gap-6 ${
            isComparing ? "md:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {/* Original Plan */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {isComparing ? "Original Plan" : "Current Plan"}
                </span>
                <div className="text-sm font-semibold text-slate-900">
                  {ROLES[originalPlan.roleId].title} ·{" "}
                  {originalPlan.weeklyHours}h/week
                </div>
              </div>
              <div className="text-right font-mono text-xs text-slate-600">
                <div>{originalPlan.totalRemainingHours}h left</div>
                <div>{originalPlan.estimatedWeeks} weeks</div>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {originalPlan.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-medium text-slate-900">
                      {act.status === "completed-via-evidence" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                      )}
                      {act.title}
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      {act.skillIds.map(getSkillName).join(" · ")}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[11px] text-slate-500">
                    {act.status === "completed-via-evidence" ? (
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">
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

          {/* Revised Plan (when comparing) */}
          {isComparing && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/30 p-4">
              <div className="flex items-center justify-between border-b border-blue-200 pb-2.5">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Revised Plan (What-If)
                  </span>
                  <div className="text-sm font-semibold text-slate-900">
                    {ROLES[revisedPlan.roleId].title} ·{" "}
                    {revisedPlan.weeklyHours}h/week
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-blue-700">
                  <div>{revisedPlan.totalRemainingHours}h left</div>
                  <div className="font-semibold">
                    {revisedPlan.estimatedWeeks} weeks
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
                      className="flex items-start justify-between gap-3 rounded-lg border border-blue-100 bg-white p-3 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-900">
                          {act.status === "completed-via-evidence" && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                          )}
                          {act.title}
                          {act.status === "completed-via-evidence" && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                              Carries forward
                            </span>
                          )}
                          {isNewModule && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              New
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-slate-500">
                          {act.skillIds.map(getSkillName).join(" · ")}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[11px] text-slate-600">
                        {act.status === "completed-via-evidence" ? (
                          <span className="text-blue-700">Credited</span>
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
                    className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500"
                  >
                    <div>
                      <span className="font-medium text-slate-700">
                        {paused.title}
                      </span>{" "}
                      — stays saved, leaves active plan
                    </div>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                      Saved
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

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
