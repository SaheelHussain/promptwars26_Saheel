import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  BarChart3,
  Layout,
  Code2,
  Briefcase,
  AlertCircle,
  Bot,
  Check,
} from 'lucide-react';
import { CAREER_STAGES, ROLES } from '../lib/catalog';
import { buildCareerClaritySnapshot } from '../lib/careerClarity';
import { CareerWalkthrough } from './CareerWalkthrough';
import type {
  CareerStage,
  DiscoverProfile,
  ExperimentAssessment,
  RoleId,
  SkillEvidenceRecord,
} from '../lib/types';

const INTEREST_OPTIONS = [
  'Solving campus problems',
  'Understanding human behavior',
  'Working with numbers & spreadsheets',
  'Visual clarity & user interfaces',
  'Debugging code & resilient APIs',
  'Communicating tradeoffs to teams',
];

interface DiscoverViewProps {
  profile: DiscoverProfile;
  targetRole: RoleId;
  experiments: Partial<Record<RoleId, ExperimentAssessment>>;
  skillEvidence: Record<string, SkillEvidenceRecord>;
  onSaveDiscover: (
    nextProfile: Partial<DiscoverProfile> & { targetRole?: RoleId | 'undecided' }
  ) => Promise<void>;
  onSelectPath: (roleId: RoleId | 'undecided') => Promise<void>;
  onStartExperiment: (roleId: RoleId) => void;
  onExploreExperiments: () => void;
  onOpenAgent: () => void;
  hasCompletedAny: boolean;
}

const ROLE_CARDS: {
  id: RoleId;
  playNumber: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultReason: string;
  defaultSignal: string;
  testsLine: string;
}[] = [
  {
    id: 'data_analyst',
    playNumber: 'Play 01',
    icon: BarChart3,
    defaultReason:
      'Inspect 2,400 student registration visits, calculate where users drop off, and separate mobile friction from Instagram referral noise.',
    defaultSignal: 'Does spotting hidden cohort confounders feel clear and energizing?',
    testsLine: 'Funnel math · Data interpretation · Framing',
  },
  {
    id: 'ux_designer',
    playNumber: 'Play 02',
    icon: Layout,
    defaultReason:
      'Audit the live broken CampusFest signup screen, pick the #1 fix to ship before Friday, and explain the organizer tradeoffs.',
    defaultSignal: 'Do you enjoy simplifying messy screens while balancing real team limits?',
    testsLine: 'Interface audit · Prioritization · Tradeoffs',
  },
  {
    id: 'software_engineer',
    playNumber: 'Play 03',
    icon: Code2,
    defaultReason:
      'Read the buggy RSVP endpoint and client submit handler, pinpoint why retries wipe user inputs, and propose an idempotent fix.',
    defaultSignal: 'Do you enjoy tracing HTTP failures and hardening edge-case state?',
    testsLine: 'API debugging · State resilience · Framing',
  },
  {
    id: 'product_manager',
    playNumber: 'Play 04',
    icon: Briefcase,
    defaultReason:
      'Synthesize the data, UX, and dev constraints to scope a 48-hour CampusFest turnaround with clear success and guardrail metrics.',
    defaultSignal: 'Does cutting scope and aligning metrics across teams feel natural?',
    testsLine: 'Sprint scoping · Guardrail metrics · Tradeoffs',
  },
];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profile,
  targetRole,
  experiments,
  skillEvidence,
  onSaveDiscover,
  onSelectPath,
  onStartExperiment,
  onExploreExperiments,
  onOpenAgent,
  hasCompletedAny,
}) => {
  const pathChosen = Boolean(profile.pathChosen);
  const [stage, setStage] = useState<CareerStage>(profile.stage ?? 'college');
  const [selectedRoleChoice, setSelectedRoleChoice] = useState<RoleId | 'undecided'>(
    pathChosen ? targetRole : 'undecided'
  );
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [experienceLevel, setExperienceLevel] = useState<DiscoverProfile['experienceLevel']>(
    profile.experienceLevel
  );
  const [weeklyHours, setWeeklyHours] = useState<number>(profile.weeklyHours);
  const [monthlyBudget, setMonthlyBudget] = useState<DiscoverProfile['monthlyBudget']>(
    profile.monthlyBudget
  );
  const [goalStatement, setGoalStatement] = useState<string>(profile.goalStatement);
  const [submitting, setSubmitting] = useState(false);
  const [selectingRoleId, setSelectingRoleId] = useState<RoleId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRoleChoice(profile.pathChosen ? targetRole : 'undecided');
  }, [profile.pathChosen, targetRole]);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (interests.length === 0) {
      setError('Select at least one interest so we can tailor why each experiment fits.');
      return;
    }
    setSubmitting(true);
    try {
      await onSaveDiscover({
        stage,
        targetRole: selectedRoleChoice,
        interests,
        experienceLevel,
        weeklyHours,
        monthlyBudget,
        goalStatement,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate tailored reasons right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickPath = async (roleId: RoleId | 'undecided') => {
    setError(null);
    if (roleId !== 'undecided') {
      setSelectingRoleId(roleId);
    }
    try {
      setSelectedRoleChoice(roleId);
      await onSelectPath(roleId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your active path right now.');
    } finally {
      setSelectingRoleId(null);
    }
  };

  const activeStageMeta = CAREER_STAGES.find((s) => s.id === stage) ?? CAREER_STAGES[2];
  const claritySnapshot = buildCareerClaritySnapshot(experiments, skillEvidence);
  const reflectedCount = claritySnapshot.enjoymentSignals.filter(
    (signal) => signal.enjoyed !== null
  ).length;

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="pt-2 sm:pt-6 pb-2 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-9 space-y-6">
          <p className="text-xs font-medium text-zinc-400">
            {activeStageMeta.label} Career OS · 4 Real Career Lenses · Same Campus Problem
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[60px] tracking-tight text-white leading-[1.04] uppercase text-balance">
            TRY THE WORK.{' '}
            <span className="inline-block bg-[#A0F532] text-[#0B0B0B] px-3 py-0.5 rounded-xl">
              DISCOVER
            </span>{' '}
            YOUR STRENGTHS. ADAPT YOUR PLAN.
          </h1>

          <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-2xl">
            From Class 10 exploration to your dream job—stop guessing from personality quizzes. Test
            8-minute work samples across Data, UX, Engineering, and Product on one real problem.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() =>
                pathChosen ? onStartExperiment(targetRole) : onExploreExperiments()
              }
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full border-2 border-[#0B0B0B] shadow-[4px_4px_0px_0px_#5A9414] transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              {pathChosen
                ? `Try ${ROLES[targetRole].shortTitle} experiment`
                : 'Explore 4 career experiments'}
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenAgent}
              className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#141414] hover:bg-[#1E1E1E] border border-white/20 rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-4 h-4 text-[#A0F532]" aria-hidden="true" />
              Ask AI Career Agent
            </button>
          </div>
        </div>

        {/* Circular Stamp Badge */}
        <div className="lg:col-span-3 hidden lg:flex justify-end">
          <div
            aria-hidden="true"
            className="relative w-44 h-44 rounded-full bg-[#A0F532] border-2 border-[#0B0B0B] shadow-[5px_5px_0px_0px_#5A9414] flex items-center justify-center"
          >
            <svg viewBox="0 0 200 200" className="w-full h-full spin-slow">
              <defs>
                <path
                  id="forkCirclePath"
                  d="M 100, 100 m -74, 0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0"
                />
              </defs>
              <text
                fill="#0B0B0B"
                fontSize="13"
                fontWeight="700"
                letterSpacing="3.2"
                fontFamily="Poppins, sans-serif"
              >
                <textPath href="#forkCirclePath" startOffset="0%">
                  TRY THE WORK · KEEP YOUR EVIDENCE · ADAPT ·
                </textPath>
              </text>
            </svg>
            <div className="absolute inset-8 rounded-full bg-[#0B0B0B] border-2 border-[#0B0B0B] flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-11 h-11" fill="none">
                <path
                  d="M32 52V32M32 32L18 16M32 32L46 16M18 16H27M18 16V25M46 16H37M46 16V25"
                  stroke="#A0F532"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {hasCompletedAny && (
        <section
          aria-labelledby="career-clarity-heading"
          className="bg-[#141414] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
                Clarity Snapshot · Evidence, not a personality guess
              </p>
              <h2
                id="career-clarity-heading"
                className="font-display text-2xl sm:text-3xl uppercase tracking-tight text-white"
              >
                What your work is telling you
              </h2>
              <p className="text-sm text-zinc-300">
                Compare real work samples, your enjoyment reflections, and skills demonstrated.
                These are signals to explore—not a verdict on your future.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              <div className="min-w-[88px] rounded-xl border border-white/10 bg-[#1A1A1A] px-3 py-2.5">
                <p className="text-[11px] text-zinc-400">Roles tested</p>
                <p className="text-lg font-mono font-bold text-[#A0F532] tabular-nums">
                  {claritySnapshot.testedRoleIds.length}/4
                </p>
              </div>
              <div className="min-w-[88px] rounded-xl border border-white/10 bg-[#1A1A1A] px-3 py-2.5">
                <p className="text-[11px] text-zinc-400">Work evidence</p>
                <p className="text-lg font-mono font-bold text-white tabular-nums">
                  {claritySnapshot.evidencedSkillCount}
                </p>
              </div>
              <div className="min-w-[88px] rounded-xl border border-white/10 bg-[#1A1A1A] px-3 py-2.5">
                <p className="text-[11px] text-zinc-400">Reflections</p>
                <p className="text-lg font-mono font-bold text-[#E9FFCF] tabular-nums">
                  {reflectedCount}/{claritySnapshot.testedRoleIds.length}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {claritySnapshot.enjoymentSignals.map((signal) => (
              <span
                key={signal.roleId}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#1A1A1A] px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-white">{ROLES[signal.roleId].shortTitle}</span>
                <span className="text-zinc-400">
                  {signal.enjoyed === 'yes'
                    ? 'Enjoyed'
                    : signal.enjoyed === 'somewhat'
                      ? 'Mixed / curious'
                      : signal.enjoyed === 'no'
                        ? 'Did not enjoy'
                        : 'Reflection pending'}
                </span>
              </span>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10 pt-4">
            <p className="text-sm text-zinc-300">
              {claritySnapshot.nextRoleId
                ? `Next comparison: try ${ROLES[claritySnapshot.nextRoleId].title} before choosing a path.`
                : 'You have tested all four work samples. Compare the signals with your evidence and decide what to deepen next.'}
            </p>
            <button
              type="button"
              onClick={() =>
                claritySnapshot.nextRoleId
                  ? onStartExperiment(claritySnapshot.nextRoleId)
                  : onOpenAgent()
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              {claritySnapshot.nextRoleId ? 'Test next role' : 'Compare with Career Agent'}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Stage Journey Bar (Class 10 -> Intermediate -> College -> Internship -> Dream Job) */}
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-white">Your Current Stage on the Career Journey</h2>
          <span className="text-xs text-zinc-400">{activeStageMeta.guidanceNote}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {CAREER_STAGES.map((item, idx) => {
            const active = stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStage(item.id)}
                className={`text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#A0F532] border-[#0B0B0B] text-[#0B0B0B]'
                    : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#222222]'
                }`}
              >
                <p
                  className={`text-[11px] font-mono tabular-nums ${
                    active ? 'text-[#0B0B0B]/75 font-bold' : 'text-zinc-400'
                  }`}
                >
                  0{idx + 1}.
                </p>
                <p className="text-xs font-bold truncate">{item.label}</p>
                <p
                  className={`text-[11px] truncate ${
                    active ? 'text-[#0B0B0B]/80' : 'text-zinc-400'
                  }`}
                >
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mint-Cream Contrast Section — Constraints + 4 Experiment Plays */}
      <section className="bg-[#E9FFCF] text-[#0B0B0B] rounded-3xl border-2 border-[#A0F532] p-6 sm:p-10 space-y-8">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            01. Start here · Zero guesswork
          </p>
          <h2 className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-[#0B0B0B] leading-tight">
            Four ways to test the work.{' '}
            <span className="inline-block bg-[#A0F532] px-2.5 py-0.5 rounded-lg">
              One shared problem.
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Clean Constraints Form Card */}
          <form
            onSubmit={handleSubmit}
            aria-busy={submitting}
            className="lg:col-span-5 bg-white border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-6 space-y-5"
          >
            <div className="space-y-1 border-b border-zinc-200 pb-3">
              <h3 className="text-base font-bold text-[#0B0B0B]">Your current life constraints</h3>
              <p className="text-xs text-zinc-600">
                Tailors experiment guidance to {activeStageMeta.label} and sizes your weekly plan honestly.
              </p>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#0B0B0B]">
                What pulls you in?
              </legend>
              <div className="space-y-1.5">
                {INTEREST_OPTIONS.map((item) => {
                  const checked = interests.includes(item);
                  return (
                    <label
                      key={item}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B]'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleInterest(item)}
                        className="rounded border-zinc-400 accent-[#0B0B0B]"
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="discover-role" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                Active career path
              </label>
              <select
                id="discover-role"
                value={selectedRoleChoice}
                onChange={(e) =>
                  setSelectedRoleChoice(e.target.value as RoleId | 'undecided')
                }
                className="w-full px-3 py-2 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
              >
                <option value="undecided">Still exploring all 4 roles (not locked)</option>
                {(Object.keys(ROLES) as RoleId[]).map((roleId) => (
                  <option key={roleId} value={roleId}>
                    {ROLES[roleId].title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="discover-exp" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                  Experience
                </label>
                <select
                  id="discover-exp"
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(e.target.value as DiscoverProfile['experienceLevel'])
                  }
                  className="w-full px-3 py-2 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                >
                  <option value="none">No technical work yet</option>
                  <option value="class_projects">Some class projects</option>
                  <option value="club_or_internship">Club / internship projects</option>
                </select>
              </div>

              <div>
                <label htmlFor="discover-budget" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                  Monthly budget
                </label>
                <select
                  id="discover-budget"
                  value={monthlyBudget}
                  onChange={(e) =>
                    setMonthlyBudget(e.target.value as DiscoverProfile['monthlyBudget'])
                  }
                  className="w-full px-3 py-2 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                >
                  <option value="free_only">$0 · Free tools only</option>
                  <option value="under_30">Under $30 / month</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="discover-hours" className="text-xs font-semibold text-[#0B0B0B]">
                  Weekly study time
                </label>
                <span className="text-xs font-mono font-bold bg-[#A0F532] px-2 py-0.5 rounded text-[#0B0B0B] tabular-nums">
                  {weeklyHours} hrs / wk
                </span>
              </div>
              <input
                id="discover-hours"
                type="range"
                min={2}
                max={20}
                step={1}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-[#0B0B0B] cursor-pointer"
              />
            </div>

            <div>
              <label htmlFor="discover-goal" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                What do you want to test?
              </label>
              <textarea
                id="discover-goal"
                rows={2}
                value={goalStatement}
                onChange={(e) => setGoalStatement(e.target.value)}
                placeholder="Not sure if I prefer numbers, screens, code, or product scoping..."
                className="w-full px-3 py-2 text-xs bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] placeholder:text-zinc-400 focus:outline-none focus:border-[#0B0B0B]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 text-xs text-red-900 bg-red-100 border border-red-300 rounded-xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Tailoring all 4 tracks...' : 'Update stage & get AI reasons'}
            </button>
          </form>

          {/* Right: 4 Career Play Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-4">
            {ROLE_CARDS.map((card) => {
              const role = ROLES[card.id];
              const rec = profile.recommendations?.find((r) => r.roleId === card.id);
              const Icon = card.icon;
              const isSelectedPath = pathChosen && targetRole === card.id;
              return (
                <article
                  key={card.id}
                  className={`${
                    isSelectedPath ? 'bg-[#A0F532]' : 'bg-white'
                  } text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-5 space-y-3`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {card.playNumber} · {role.title}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {role.experimentDuration} · Free
                    </span>
                  </div>

                  <h3 className="font-display text-xl uppercase tracking-tight leading-snug">
                    {role.experimentTitle}
                  </h3>

                  <p className="text-sm text-[#0B0B0B]/85 leading-relaxed">
                    {rec ? rec.reason : card.defaultReason}
                  </p>

                  <p className="text-xs font-medium text-[#0B0B0B]/80">
                    Watch for:{' '}
                    <span className="font-semibold text-[#0B0B0B]">
                      {rec ? rec.firstSignalToWatch : card.defaultSignal}
                    </span>
                  </p>

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#0B0B0B]/75">{card.testsLine}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={selectingRoleId !== null || isSelectedPath}
                        onClick={() => void handlePickPath(card.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full border-2 border-[#0B0B0B] transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                          isSelectedPath
                            ? 'bg-[#0B0B0B] text-[#A0F532]'
                            : 'bg-zinc-100 hover:bg-zinc-200 text-[#0B0B0B]'
                        }`}
                      >
                        {isSelectedPath && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>
                          {isSelectedPath
                            ? 'Active path'
                            : selectingRoleId === card.id
                              ? 'Selecting...'
                              : 'Choose this path'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onStartExperiment(card.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                          isSelectedPath
                            ? 'text-[#0B0B0B] bg-white hover:bg-zinc-100 border-2 border-[#0B0B0B]'
                            : 'text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B]'
                        }`}
                      >
                        Try {role.shortTitle} task
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <CareerWalkthrough />
    </div>
  );
};
