import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  GitBranch,
  Bookmark,
  ChevronRight,
  BookOpen,
  ExternalLink,
  FolderGit2,
  AlertCircle,
} from 'lucide-react';
import { CAREER_STAGES, ROLES, SKILL_BY_ID } from '../lib/catalog';
import { getStageWorkflow } from '../lib/stageWorkflows';
import type { CareerStage, RoleId, ScheduledActivity, WorkspaceState } from '../lib/types';
import { EVIDENCE_LEVEL_META, SkillEvidenceDetail } from './SkillEvidenceDrawer';

interface CareerMapViewProps {
  state: WorkspaceState;
  onChangeConstraints: (params: {
    targetRole?: RoleId;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
    stage?: CareerStage;
  }) => Promise<void>;
  onToggleActivity: (activityId: string, selectedOptionIndex?: number) => Promise<void>;
  onSubmitShowcase: (params: {
    activityId: string;
    artifactUrl?: string;
    summary: string;
  }) => Promise<void>;
  onOpenExperiment: (roleId: RoleId) => void;
  onSelfReportSkill: (skillId: string, note: string) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

const ALL_ROLES: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

export const CareerMapView: React.FC<CareerMapViewProps> = ({
  state,
  onChangeConstraints,
  onToggleActivity,
  onSubmitShowcase,
  onOpenExperiment,
  onSelfReportSkill,
  onResetDemo,
}) => {
  const { currentPlan, lastPlanDiff, skillEvidence, savedPausedActivityIds, stage } = state;
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    currentPlan.carriedSkillIds[0] ?? currentPlan.requiredSkillIds[0]
  );
  const [activeLearnActivity, setActiveLearnActivity] = useState<ScheduledActivity | null>(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [verifyingQuiz, setVerifyingQuiz] = useState(false);

  const [activeProjectActivity, setActiveProjectActivity] = useState<ScheduledActivity | null>(null);
  const [projectUrl, setProjectUrl] = useState('');
  const [projectSummary, setProjectSummary] = useState('');
  const [projectError, setProjectError] = useState<string | null>(null);
  const [submittingProject, setSubmittingProject] = useState(false);

  const [updating, setUpdating] = useState(false);
  const [constraintError, setConstraintError] = useState<string | null>(null);

  useEffect(() => {
    const valid =
      currentPlan.carriedSkillIds.includes(selectedSkillId) ||
      currentPlan.requiredSkillIds.includes(selectedSkillId);
    if (!valid) {
      setSelectedSkillId(currentPlan.carriedSkillIds[0] ?? currentPlan.requiredSkillIds[0]);
    }
  }, [currentPlan.carriedSkillIds, currentPlan.requiredSkillIds, selectedSkillId]);

  const activeTask =
    currentPlan.activities.find((a) => a.status === 'active') ?? currentPlan.activities[0];

  const stageLabel = CAREER_STAGES.find((s) => s.id === stage)?.label ?? 'College';
  const stageWorkflow = getStageWorkflow(stage, currentPlan.targetRole);

  const handleConstraint = async (params: {
    targetRole?: RoleId;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
    stage?: CareerStage;
  }) => {
    setConstraintError(null);
    setUpdating(true);
    try {
      await onChangeConstraints(params);
    } catch (err) {
      setConstraintError(
        err instanceof Error ? err.message : 'Unable to adapt your career plan.'
      );
    } finally {
      setUpdating(false);
    }
  };

  const openLearnPanel = (activity: ScheduledActivity) => {
    setActiveProjectActivity(null);
    setActiveLearnActivity(activity);
    setSelectedQuizOption(null);
    setQuizError(null);
  };

  const openProjectPanel = (activity: ScheduledActivity) => {
    setActiveLearnActivity(null);
    setActiveProjectActivity(activity);
    setProjectUrl('');
    setProjectSummary('');
    setProjectError(null);
  };

  const handleVerifyPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLearnActivity) return;
    setQuizError(null);
    if (activeLearnActivity.knowledgeCheck && selectedQuizOption === null) {
      setQuizError('Choose an answer to verify your understanding before marking practised.');
      return;
    }
    setVerifyingQuiz(true);
    try {
      await onToggleActivity(
        activeLearnActivity.id,
        selectedQuizOption ?? undefined
      );
      setActiveLearnActivity(null);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Check did not pass yet.');
    } finally {
      setVerifyingQuiz(false);
    }
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProjectActivity) return;
    setProjectError(null);
    if (!projectSummary.trim()) {
      setProjectError('Summarize what you built and the decisions you made.');
      return;
    }
    setSubmittingProject(true);
    try {
      await onSubmitShowcase({
        activityId: activeProjectActivity.id,
        artifactUrl: projectUrl.trim() || undefined,
        summary: projectSummary.trim(),
      });
      setActiveProjectActivity(null);
    } catch (err) {
      setProjectError(err instanceof Error ? err.message : 'Failed to submit deliverable.');
    } finally {
      setSubmittingProject(false);
    }
  };

  const pathChosen = Boolean(state.profile.pathChosen);

  return (
    <div className="space-y-8">
      {/* Top Destination Header */}
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
              {stageLabel} ·{' '}
              {pathChosen
                ? currentPlan.scopeMode === 'full'
                  ? 'Full Path'
                  : 'Core Focus'
                : 'Select your target role'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-white">
              {pathChosen
                ? `${ROLES[currentPlan.targetRole].title} Career Map`
                : 'Choose Your Career Path'}
            </h1>
            <p className="text-sm text-zinc-300">
              {pathChosen
                ? ROLES[currentPlan.targetRole].tagline
                : 'Pick any role below to build your personalized roadmap. You can switch paths anytime without losing verified evidence.'}
            </p>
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
                  {pathChosen ? `${currentPlan.totalHoursRemaining} hrs` : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Schedule</p>
                <p className="text-base font-mono font-bold text-[#A0F532] tabular-nums">
                  {pathChosen
                    ? `${currentPlan.totalWeeks} ${currentPlan.totalWeeks === 1 ? 'week' : 'weeks'}`
                    : 'Pick path'}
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

      {!pathChosen && (
        <section className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#A0F532] rounded-3xl p-6 space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-700">
              Select your path based on role
            </p>
            <h2 className="font-display text-2xl uppercase tracking-tight text-[#0B0B0B]">
              Which role do you want to build toward?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ALL_ROLES.map((roleId) => {
              const role = ROLES[roleId];
              return (
                <button
                  key={roleId}
                  type="button"
                  disabled={updating}
                  onClick={() => void handleConstraint({ targetRole: roleId })}
                  className="text-left bg-white hover:bg-[#F7FFE9] border-2 border-[#0B0B0B] rounded-2xl shadow-[3px_3px_0px_0px_#0B0B0B] p-4 flex flex-col justify-between gap-3 transition-transform active:translate-y-0.5 cursor-pointer disabled:opacity-50"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-[#0B0B0B]">{role.title}</h3>
                    <p className="text-xs text-zinc-700 leading-relaxed">{role.tagline}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B0B0B]">
                    <span>{updating ? 'Selecting...' : 'Build this path'}</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {constraintError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 text-xs text-red-200 bg-red-950/60 border border-red-400/40 rounded-2xl"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{constraintError}</span>
        </div>
      )}

      {/* Main Split: Center Plan + Right "What if?" Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Center Column */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A0F532]">
                {stageLabel} · step-by-step workflow
              </p>
              <h2 className="font-display text-xl uppercase tracking-tight text-white">
                {stageWorkflow.experimentTitle}
              </h2>
              <p className="text-sm text-zinc-300">{stageWorkflow.goal}</p>
            </div>
            <ol className="grid gap-2 sm:grid-cols-2">
              {stageWorkflow.steps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#1A1A1A] p-3 text-xs leading-relaxed text-zinc-200"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A0F532] text-[10px] font-bold text-[#0B0B0B]">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <p className="max-w-xl text-xs text-zinc-400">
                <span className="font-semibold text-zinc-200">Stage goal:</span>{' '}
                {stageWorkflow.successSignal}
              </p>
              <button
                type="button"
                onClick={() => onOpenExperiment(currentPlan.targetRole)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#A0F532] px-4 py-2 text-xs font-bold text-[#0B0B0B] transition-colors hover:bg-[#b1f952] cursor-pointer"
              >
                Open {ROLES[currentPlan.targetRole].shortTitle} experiment
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Next Practical Task Spotlight */}
          {activeTask && (
            <section className="bg-[#A0F532] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#5A9414] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Next practical step in your roadmap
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
                <div className="flex flex-wrap gap-2">
                  {activeTask.type === 'experiment' ? (
                    <button
                      type="button"
                      onClick={() => onOpenExperiment(activeTask.roleId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                    >
                      Open experiment
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : activeTask.isShowcaseProject ? (
                    <button
                      type="button"
                      onClick={() => openProjectPanel(activeTask)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                    >
                      <FolderGit2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Build &amp; submit deliverable
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openLearnPanel(activeTask)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      Learn &amp; verify skill
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* #3 Learn & Upskill Verification Panel */}
          {activeLearnActivity && (
            <section className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-[#0B0B0B]/15 pb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Learn &amp; Upskill · Verified Practice
                  </p>
                  <h2 className="text-lg font-bold text-[#0B0B0B]">{activeLearnActivity.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLearnActivity(null)}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Close
                </button>
              </div>

              {activeLearnActivity.resources && activeLearnActivity.resources.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#0B0B0B]">
                    Curated free resources to build this skill:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeLearnActivity.resources.map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-white border-2 border-[#0B0B0B] rounded-xl p-3 flex items-start justify-between gap-2 hover:bg-[#A0F532]/30 transition-colors"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-[#0B0B0B]">{res.title}</p>
                          <p className="text-[11px] text-zinc-600">
                            {res.provider} · {res.duration} · Free
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleVerifyPractice} className="space-y-4">
                {activeLearnActivity.knowledgeCheck ? (
                  <div className="bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                      Quick Skill Verification Check
                    </p>
                    <p className="text-sm font-semibold text-[#0B0B0B]">
                      {activeLearnActivity.knowledgeCheck.prompt}
                    </p>
                    <div className="space-y-2">
                      {activeLearnActivity.knowledgeCheck.options.map((opt, i) => (
                        <label
                          key={i}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                            selectedQuizOption === i
                              ? 'bg-[#A0F532] border-[#0B0B0B] font-semibold'
                              : 'bg-zinc-50 border-zinc-300 hover:bg-zinc-100'
                          }`}
                        >
                          <input
                            type="radio"
                            name="learn-quiz"
                            checked={selectedQuizOption === i}
                            onChange={() => setSelectedQuizOption(i)}
                            className="mt-0.5 accent-[#0B0B0B]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#0B0B0B]">
                    Confirm you completed the deliverable: <strong>{activeLearnActivity.deliverable}</strong>
                  </p>
                )}

                {quizError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 text-xs text-red-900 bg-red-100 border border-red-300 rounded-xl"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{quizError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={verifyingQuiz}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  {verifyingQuiz ? 'Verifying...' : 'Verify & mark practised'}
                </button>
              </form>
            </section>
          )}

          {/* #4 Build & Showcase Submission Panel */}
          {activeProjectActivity && (
            <section className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-6 space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-[#0B0B0B]/15 pb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Build &amp; Showcase · Proof-of-Work Review
                  </p>
                  <h2 className="text-lg font-bold text-[#0B0B0B]">{activeProjectActivity.title}</h2>
                  <p className="text-xs text-zinc-700">
                    Expected deliverable: {activeProjectActivity.deliverable}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProjectActivity(null)}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleProjectSubmit} className="space-y-4">
                <div>
                  <label htmlFor="proj-url" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                    Artifact link (GitHub repo, Figma frame, SQL gist, or Google Doc — optional)
                  </label>
                  <input
                    id="proj-url"
                    type="url"
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 text-xs bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                  />
                </div>
                <div>
                  <label htmlFor="proj-summary" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                    What did you build, and what key decision or result does it prove?
                  </label>
                  <textarea
                    id="proj-summary"
                    rows={4}
                    value={projectSummary}
                    onChange={(e) => setProjectSummary(e.target.value)}
                    placeholder="Summarize your deliverable, baseline metrics, edge cases handled, or usability test findings..."
                    className="w-full px-3 py-2 text-xs bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                  />
                </div>

                {projectError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 text-xs text-red-900 bg-red-100 border border-red-300 rounded-xl"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{projectError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingProject}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submittingProject
                    ? 'Reviewing deliverable with AI...'
                    : 'Submit deliverable to Showcase'}
                </button>
              </form>
            </section>
          )}

          {/* Side-by-Side Original vs. Revised Plan Diff */}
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
                  Ordered Path, Upskilling &amp; Deliverables
                </h2>
                <p className="text-xs text-zinc-400">
                  Verify skills via knowledge checks or submit deliverables to your Showcase.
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

                      {activity.type === 'experiment' ? (
                        <button
                          type="button"
                          onClick={() => onOpenExperiment(activity.roleId)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-full border bg-[#1A1A1A] border-white/20 text-zinc-200 hover:bg-[#242424] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {activity.status === 'completed' ? 'Review task' : 'Open task'}
                        </button>
                      ) : activity.isShowcaseProject ? (
                        <button
                          type="button"
                          onClick={() => openProjectPanel(activity)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                            activity.status === 'completed'
                              ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B]'
                              : 'bg-[#1A1A1A] border-white/20 text-zinc-200 hover:bg-[#242424]'
                          }`}
                        >
                          {activity.status === 'completed' ? 'In Showcase' : 'Submit project'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            activity.status === 'completed'
                              ? onToggleActivity(activity.id)
                              : openLearnPanel(activity)
                          }
                          className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                            activity.status === 'completed'
                              ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B]'
                              : 'bg-[#1A1A1A] border-white/20 text-zinc-200 hover:bg-[#242424]'
                          }`}
                        >
                          {activity.status === 'completed' ? 'Verified' : 'Learn & verify'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>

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
                Change your career stage, weekly hours, or target role. Your verified evidence stays with you.
              </p>
            </div>

            <div className="space-y-2.5">
              <label
                htmlFor="whatif-stage"
                className="block text-xs font-semibold text-zinc-200"
              >
                1. Career stage
              </label>
              <select
                id="whatif-stage"
                value={stage}
                disabled={updating}
                onChange={(event) => {
                  const selectedStage = CAREER_STAGES.find(
                    (item) => item.id === event.target.value
                  );
                  if (selectedStage) void handleConstraint({ stage: selectedStage.id });
                }}
                className="w-full rounded-xl border border-white/15 bg-[#1A1A1A] px-3 py-2.5 text-xs text-zinc-100 focus-visible:outline-2 focus-visible:outline-[#A0F532] disabled:opacity-50"
              >
                {CAREER_STAGES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-zinc-400">
                Stage changes update your roadmap guidance without removing completed work.
              </p>
            </div>

            {/* Control 2: Weekly Time Budget */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200">
                  2. Adjust weekly availability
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
                  Custom weekly hours, 2 to 20
                </label>
                <input
                  id="whatif-hours"
                  type="range"
                  min={2}
                  max={20}
                  value={currentPlan.weeklyHours}
                  onChange={(e) => handleConstraint({ weeklyHours: Number(e.target.value) })}
                  className="w-full accent-[#A0F532] cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-zinc-400">
                Estimated duration: {currentPlan.totalWeeks}{' '}
                {currentPlan.totalWeeks === 1 ? 'week' : 'weeks'} at {currentPlan.weeklyHours}{' '}
                hours per week ({currentPlan.totalHoursRemaining} work hours remaining).
              </p>
            </div>

            {/* Control 3: Career Direction Pivot across 4 roles */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <span className="block text-xs font-semibold text-zinc-200">
                3. Pivot career direction
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ALL_ROLES.map((roleId) => {
                  const isCurrent = pathChosen && currentPlan.targetRole === roleId;
                  return (
                    <button
                      key={roleId}
                      type="button"
                      disabled={updating || isCurrent}
                      onClick={() => handleConstraint({ targetRole: roleId })}
                      className={`px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer text-left truncate ${
                        isCurrent
                          ? 'bg-[#A0F532] border-[#0B0B0B] text-[#0B0B0B]'
                          : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                      }`}
                    >
                      {ROLES[roleId].shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Control 4: Explicit Scope Tradeoff */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <span className="block text-xs font-semibold text-zinc-200">
                4. Schedule vs. scope tradeoff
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
                Cutting weekly time extends your timeline unless you switch to Core focus to defer stretch projects.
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
