import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  GitBranch,
  Bookmark,
  ChevronRight,
} from 'lucide-react';
import { ROLES, SKILL_BY_ID } from '../lib/catalog';
import type { RoleId, WorkspaceState } from '../lib/types';
import { EVIDENCE_LEVEL_META, SkillEvidenceDetail } from './SkillEvidenceDrawer';

interface CareerMapViewProps {
  state: WorkspaceState;
  onChangeConstraints: (params: {
    targetRole?: RoleId;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
  }) => Promise<void>;
  onToggleActivity: (activityId: string) => Promise<void>;
  onOpenExperiment: (roleId: RoleId) => void;
  onSelfReportSkill: (skillId: string, note: string) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

export const CareerMapView: React.FC<CareerMapViewProps> = ({
  state,
  onChangeConstraints,
  onToggleActivity,
  onOpenExperiment,
  onSelfReportSkill,
  onResetDemo,
}) => {
  const { currentPlan, lastPlanDiff, skillEvidence, savedPausedActivityIds } = state;
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    currentPlan.carriedSkillIds[0] ?? currentPlan.requiredSkillIds[0]
  );
  const [updating, setUpdating] = useState(false);

  const activeTask =
    currentPlan.activities.find((a) => a.status === 'active') ??
    currentPlan.activities[0];

  const alternateRole: RoleId =
    currentPlan.targetRole === 'data_analyst' ? 'ux_designer' : 'data_analyst';

  const handleConstraint = async (params: {
    targetRole?: RoleId;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
  }) => {
    setUpdating(true);
    try {
      await onChangeConstraints(params);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Destination Header */}
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
              Chosen destination · {currentPlan.scopeMode === 'full' ? 'Full Path' : 'Core Focus'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-white">
              {ROLES[currentPlan.targetRole].title} Career Map
            </h1>
            <p className="text-sm text-zinc-300">{ROLES[currentPlan.targetRole].tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="grid grid-cols-3 gap-5 border border-white/15 rounded-xl px-4 py-3 bg-[#1A1A1A]">
              <div>
                <p className="text-[11px] text-zinc-400">Weekly budget</p>
                <p className="text-base font-mono font-bold text-white tabular-nums">
                  {currentPlan.weeklyHours} hrs/wk
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Work left</p>
                <p className="text-base font-mono font-bold text-white tabular-nums">
                  {currentPlan.totalHoursRemaining} hrs
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Schedule</p>
                <p className="text-base font-mono font-bold text-[#A0F532] tabular-nums">
                  {currentPlan.totalWeeks} {currentPlan.totalWeeks === 1 ? 'week' : 'weeks'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:text-white bg-[#1A1A1A] border border-white/15 hover:bg-[#242424] rounded-full transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset demo
            </button>
          </div>
        </div>
      </section>

      {/* Main Split: Center Plan + Right "What if?" Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Center Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Next Practical Task Spotlight — Signature Electric Lime Card */}
          {activeTask && (
            <section className="bg-[#A0F532] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#5A9414] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Next practical task in your center lane
                </span>
                <span className="text-xs font-mono font-bold tabular-nums">
                  {activeTask.estimatedHours} hr{activeTask.estimatedHours === 1 ? '' : 's'} · Week{' '}
                  {activeTask.startWeek}
                  {activeTask.endWeek > activeTask.startWeek ? `–${activeTask.endWeek}` : ''}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-2xl uppercase tracking-tight leading-snug">
                  {activeTask.title}
                </h2>
                <p className="text-sm text-[#0B0B0B]/85 leading-relaxed">{activeTask.description}</p>
              </div>

              <div className="bg-white border-2 border-[#0B0B0B] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#0B0B0B]">
                  <span className="font-bold">Deliverable:</span> {activeTask.deliverable}
                </div>
                <div>
                  {activeTask.type === 'experiment' ? (
                    <button
                      type="button"
                      onClick={() => onOpenExperiment(activeTask.roleId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                    >
                      Open experiment
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleActivity(activeTask.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                    >
                      Mark activity practised
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Side-by-Side Original vs. Revised Plan Diff — High-Contrast Mint-Cream Panel */}
          <AnimatePresence mode="wait">
            {lastPlanDiff && (
              <motion.section
                key={lastPlanDiff.revised.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#5A9414] p-6 space-y-5"
                data-testid="what-if-diff"
              >
                <div className="space-y-1.5 border-b border-[#0B0B0B]/15 pb-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B0B0B]">
                    <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Adaptive Plan Comparison · What Changed &amp; Why</span>
                  </div>
                  <div className="space-y-1">
                    {lastPlanDiff.explanationLines.map((line, i) => (
                      <p key={i} className="text-sm font-medium text-[#0B0B0B] leading-relaxed">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Original vs Revised Side-by-Side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Original plan
                    </p>
                    <p className="text-sm font-bold text-[#0B0B0B]">
                      {ROLES[lastPlanDiff.original.targetRole].title} ·{' '}
                      <span className="font-mono tabular-nums">
                        {lastPlanDiff.original.weeklyHours} hrs/wk
                      </span>
                    </p>
                    <p className="text-xs font-mono text-zinc-700 tabular-nums">
                      {lastPlanDiff.original.totalHoursRemaining} hrs work →{' '}
                      {lastPlanDiff.original.totalWeeks} weeks
                    </p>
                    <ul className="space-y-1 pt-2 border-t border-zinc-200 text-xs text-zinc-700">
                      {lastPlanDiff.original.activities.map((a) => (
                        <li key={a.id} className="flex justify-between gap-2">
                          <span className="truncate">{a.title}</span>
                          <span className="font-mono tabular-nums shrink-0">
                            {a.status === 'completed'
                              ? 'Done'
                              : `Wk ${a.startWeek}${a.endWeek > a.startWeek ? `–${a.endWeek}` : ''}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#A0F532] border-2 border-[#0B0B0B] rounded-xl p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0B0B0B]">
                      Revised plan
                    </p>
                    <p className="text-sm font-bold text-[#0B0B0B]">
                      {ROLES[lastPlanDiff.revised.targetRole].title} ·{' '}
                      <span className="font-mono tabular-nums">
                        {lastPlanDiff.revised.weeklyHours} hrs/wk
                      </span>
                    </p>
                    <p className="text-xs font-mono font-semibold text-[#0B0B0B] tabular-nums">
                      {lastPlanDiff.revised.totalHoursRemaining} hrs work →{' '}
                      {lastPlanDiff.revised.totalWeeks} weeks
                    </p>
                    <ul className="space-y-1 pt-2 border-t border-[#0B0B0B]/20 text-xs text-[#0B0B0B]">
                      {lastPlanDiff.revised.activities.map((a) => (
                        <li key={a.id} className="flex justify-between gap-2">
                          <span className="truncate font-medium">{a.title}</span>
                          <span className="font-mono tabular-nums shrink-0 font-bold">
                            {a.status === 'completed'
                              ? 'Done'
                              : `Wk ${a.startWeek}${a.endWeek > a.startWeek ? `–${a.endWeek}` : ''}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Retained / New / Saved Paused summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-white border-2 border-[#0B0B0B] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      Carries forward
                    </p>
                    {lastPlanDiff.carriedForwardSkills.length > 0 ? (
                      <ul className="text-xs font-medium text-[#0B0B0B] space-y-0.5">
                        {lastPlanDiff.carriedForwardSkills.map((s) => (
                          <li key={s.skillId}>{s.name}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-zinc-600">
                        Complete an experiment to carry forward overlapping skills.
                      </p>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-white border-2 border-[#0B0B0B] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                      New in active plan
                    </p>
                    {lastPlanDiff.newSkillsRequired.length > 0 ? (
                      <ul className="text-xs font-medium text-[#0B0B0B] space-y-0.5">
                        {lastPlanDiff.newSkillsRequired.map((s) => (
                          <li key={s.skillId}>{s.name}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-zinc-600">Same skill set, rescheduled.</p>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-white border-2 border-[#0B0B0B] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      Stays saved (paused)
                    </p>
                    {lastPlanDiff.savedPausedActivities.length > 0 ? (
                      <ul className="text-xs font-medium text-[#0B0B0B] space-y-0.5">
                        {lastPlanDiff.savedPausedActivities.slice(0, 2).map((a) => (
                          <li key={a.id}>{a.title}</li>
                        ))}
                        {lastPlanDiff.savedPausedActivities.length > 2 && (
                          <li>+{lastPlanDiff.savedPausedActivities.length - 2} more saved</li>
                        )}
                      </ul>
                    ) : (
                      <p className="text-xs text-zinc-600">No activities deferred.</p>
                    )}
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Ordered Learning & Skill Sequence */}
          <motion.section
            layout
            className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Ordered Path &amp; Skill Evidence
                </h2>
                <p className="text-xs text-zinc-400">
                  Ordered by prerequisites. Click any skill below to inspect its supporting work.
                </p>
              </div>
              <span className="text-xs font-mono text-[#A0F532] font-semibold tabular-nums">
                {currentPlan.activities.filter((a) => a.status === 'completed').length}/
                {currentPlan.activities.length} done
              </span>
            </div>

            <div className="divide-y divide-white/10">
              {currentPlan.activities.map((activity, idx) => {
                const skillDef = SKILL_BY_ID[activity.skillId];
                const evidence = skillEvidence[activity.skillId];
                const meta = EVIDENCE_LEVEL_META[evidence?.level ?? 'not_evidenced'];
                const isSelected = selectedSkillId === activity.skillId;

                return (
                  <div
                    key={activity.id}
                    className={`py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isSelected ? 'bg-[#1C1C1C] -mx-3 px-3 rounded-xl' : ''
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                        <span className="font-mono font-bold text-[#A0F532] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="font-mono tabular-nums text-zinc-300">
                          {activity.status === 'completed'
                            ? 'Completed'
                            : `Week ${activity.startWeek}${
                                activity.endWeek > activity.startWeek ? `–${activity.endWeek}` : ''
                              }`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{activity.estimatedHours} hrs</span>
                        {!activity.isCore && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Stretch project</span>
                          </>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-white">{activity.title}</h3>
                      <p className="text-xs text-zinc-400">{activity.description}</p>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedSkillId(activity.skillId)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'border-[#A0F532] bg-[#A0F532] text-[#0B0B0B]'
                            : `${meta.borderClass} ${meta.bgClass} ${meta.textClass} hover:opacity-90`
                        }`}
                      >
                        <span>{skillDef?.name ?? activity.skillId}</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      {activity.type !== 'experiment' && (
                        <button
                          type="button"
                          onClick={() => onToggleActivity(activity.id)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                            activity.status === 'completed'
                              ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B]'
                              : 'bg-[#1A1A1A] border-white/20 text-zinc-200 hover:bg-[#242424]'
                          }`}
                        >
                          {activity.status === 'completed' ? 'Practised' : 'Mark done'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* Inline Evidence Detail for clicked skill */}
          {selectedSkillId && skillEvidence[selectedSkillId] && (
            <section aria-label="Selected skill evidence">
              <SkillEvidenceDetail
                skillId={selectedSkillId}
                record={skillEvidence[selectedSkillId]}
                onStartExperiment={onOpenExperiment}
                onSelfReport={onSelfReportSkill}
              />
            </section>
          )}
        </div>

        {/* Right Column: "What if?" Planner Controls */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-6">
            <div className="space-y-1 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A0F532]">
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>What if? Planner</span>
              </div>
              <h2 className="font-display text-xl uppercase tracking-tight text-white">
                Test a life or career pivot
              </h2>
              <p className="text-xs text-zinc-400">
                Change your weekly hours or destination. FORK keeps valid evidence and recalculates your schedule honestly.
              </p>
            </div>

            {/* Control 1: Weekly Time Budget */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200">
                  1. Adjust weekly availability
                </span>
                <span className="text-xs font-mono font-bold text-[#A0F532] tabular-nums">
                  {currentPlan.weeklyHours} hrs/wk
                </span>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleConstraint({ weeklyHours: 3 })}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                    currentPlan.weeklyHours === 3
                      ? 'bg-[#A0F532] border-[#0B0B0B] text-[#0B0B0B]'
                      : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                  }`}
                >
                  <span>&ldquo;I now have 3 hours per week.&rdquo;</span>
                  <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleConstraint({ weeklyHours: 6 })}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      currentPlan.weeklyHours === 6
                        ? 'bg-[#A0F532] border-[#0B0B0B] text-[#0B0B0B]'
                        : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                    }`}
                  >
                    6 hrs / week
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleConstraint({ weeklyHours: 10 })}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      currentPlan.weeklyHours === 10
                        ? 'bg-[#A0F532] border-[#0B0B0B] text-[#0B0B0B]'
                        : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                    }`}
                  >
                    10 hrs / week
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="whatif-hours" className="sr-only">
                  Custom weekly hours
                </label>
                <input
                  id="whatif-hours"
                  type="range"
                  min={2}
                  max={15}
                  value={currentPlan.weeklyHours}
                  onChange={(e) => handleConstraint({ weeklyHours: Number(e.target.value) })}
                  className="w-full accent-[#A0F532] cursor-pointer"
                />
              </div>
            </div>

            {/* Control 2: Career Direction Pivot */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <span className="block text-xs font-semibold text-zinc-200">
                2. Pivot career direction
              </span>
              <button
                type="button"
                disabled={updating}
                onClick={() => handleConstraint({ targetRole: alternateRole })}
                className="w-full px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[3px_3px_0px_0px_#5A9414] rounded-full transition-transform active:translate-y-0.5 cursor-pointer flex items-center justify-between"
              >
                <span>
                  &ldquo;I want to explore {alternateRole === 'ux_designer' ? 'UX' : 'Data Analyst'} instead.&rdquo;
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {/* Control 3: Explicit Scope Tradeoff */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <span className="block text-xs font-semibold text-zinc-200">
                3. Schedule vs. scope tradeoff
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#1A1A1A] rounded-xl border border-white/15">
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleConstraint({ scopeMode: 'full' })}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    currentPlan.scopeMode === 'full'
                      ? 'bg-[#A0F532] text-[#0B0B0B]'
                      : 'text-zinc-300'
                  }`}
                >
                  Full path
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleConstraint({ scopeMode: 'focused' })}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    currentPlan.scopeMode === 'focused'
                      ? 'bg-[#A0F532] text-[#0B0B0B]'
                      : 'text-zinc-300'
                  }`}
                >
                  Core focus
                </button>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Cutting weekly time extends your timeline unless you explicitly switch to Core focus to defer stretch projects.
              </p>
            </div>

            {savedPausedActivityIds.length > 0 && (
              <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-zinc-300">
                <Bookmark className="w-3.5 h-3.5 text-[#A0F532] shrink-0" aria-hidden="true" />
                <span>
                  {savedPausedActivityIds.length} paused activit
                  {savedPausedActivityIds.length === 1 ? 'y' : 'ies'} preserved from your previous path.
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
