import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Clock, BarChart3, Layout, AlertCircle } from 'lucide-react';
import { ROLES } from '../lib/catalog';
import type { DiscoverProfile, RoleId } from '../lib/types';

const INTEREST_OPTIONS = [
  'Solving campus problems',
  'Understanding human behavior',
  'Working with numbers & spreadsheets',
  'Visual clarity & user interfaces',
  'Communicating tradeoffs to teams',
];

interface DiscoverViewProps {
  profile: DiscoverProfile;
  onSaveDiscover: (nextProfile: Partial<DiscoverProfile>) => Promise<void>;
  onStartExperiment: (roleId: RoleId) => void;
  hasCompletedAny: boolean;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profile,
  onSaveDiscover,
  onStartExperiment,
}) => {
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
  const [error, setError] = useState<string | null>(null);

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

  const dataRec = profile.recommendations?.find((r) => r.roleId === 'data_analyst');
  const uxRec = profile.recommendations?.find((r) => r.roleId === 'ux_designer');

  return (
    <div className="space-y-12">
      {/* Free Agency-Inspired Hero Section on #0B0B0B Dark Canvas */}
      <section className="pt-4 sm:pt-8 pb-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-9 space-y-6">
          <p className="text-xs font-medium text-zinc-400">
            College career OS · Data Analyst &amp; UX Designer · Same campus problem
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] tracking-tight text-white leading-[1.03] uppercase text-balance">
            TRY THE WORK.{' '}
            <span className="inline-block bg-[#A0F532] text-[#0B0B0B] px-3 py-0.5 rounded-xl">
              DISCOVER
            </span>{' '}
            YOUR STRENGTHS. ADAPT YOUR PLAN.
          </h1>

          <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-2xl">
            Stop guessing a career from personality quizzes. Test two 8-minute work samples on a
            real campus problem, build verified evidence, and pivot without losing progress.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onStartExperiment('data_analyst')}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full border-2 border-[#0B0B0B] shadow-[4px_4px_0px_0px_#5A9414] transition-transform active:translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A0F532]"
            >
              Try your first career experiment
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs text-zinc-400">
              Scenario: &ldquo;Students keep abandoning your college&rsquo;s event-registration website.&rdquo;
            </span>
          </div>
        </div>

        {/* Bold Circular Stamp Badge (Free Agency visual motif) */}
        <div className="lg:col-span-3 hidden lg:flex justify-end">
          <div
            aria-hidden="true"
            className="relative w-48 h-48 rounded-full bg-[#A0F532] border-2 border-[#0B0B0B] shadow-[5px_5px_0px_0px_#5A9414] flex items-center justify-center"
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
              <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none">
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

      {/* Mint-Cream Contrast Section (#E9FFCF) — Constraints + Two Experiment Plays */}
      <section className="bg-[#E9FFCF] text-[#0B0B0B] rounded-3xl border-2 border-[#A0F532] p-6 sm:p-10 space-y-8">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            01. Start here · Zero guesswork
          </p>
          <h2 className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-[#0B0B0B] leading-tight">
            Two ways to test the work.{' '}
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
                Tailors your experiment signals and sizes your weekly plan honestly.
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
                max={15}
                step={1}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                aria-describedby="discover-hours-output"
                className="w-full accent-[#0B0B0B] cursor-pointer"
              />
              <output
                id="discover-hours-output"
                htmlFor="discover-hours"
                className="sr-only"
                aria-live="polite"
              >
                {weeklyHours} hours per week
              </output>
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
                placeholder="Not sure if I prefer numbers or screen design..."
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
              {submitting ? 'Updating reasons...' : 'Update constraints & get reasons'}
            </button>
          </form>

          {/* Right: Play 01 (Lime) & Play 02 (White) Experiment Cards */}
          <div className="lg:col-span-7 space-y-4">
            {/* Experiment 01: Data Analyst (Electric Lime Card) */}
            <article className="bg-[#A0F532] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  <BarChart3 className="w-4 h-4" aria-hidden="true" />
                  <span>Play 01 · Data Analyst</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {ROLES.data_analyst.experimentDuration} · Free
                </span>
              </div>

              <h3 className="font-display text-2xl uppercase tracking-tight leading-snug">
                {ROLES.data_analyst.experimentTitle}
              </h3>

              <p className="text-sm text-[#0B0B0B]/85 leading-relaxed">
                {dataRec
                  ? dataRec.reason
                  : `Inspect 2,400 student registration visits, calculate where users drop off, and separate mobile friction from Instagram referral noise.`}
              </p>

              <p className="text-xs font-medium text-[#0B0B0B]/80">
                Watch for:{' '}
                <span className="font-semibold text-[#0B0B0B]">
                  {dataRec
                    ? dataRec.firstSignalToWatch
                    : 'Does spotting hidden cohort confounders feel clear and energizing?'}
                </span>
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#0B0B0B]/80">
                  Tests: Funnel math · Data interpretation · Framing
                </span>
                <button
                  type="button"
                  onClick={() => onStartExperiment('data_analyst')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors whitespace-nowrap cursor-pointer"
                >
                  Try Data Analyst task
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* Dashed OR separator (Free Agency motif) */}
            <div className="flex justify-center">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-dashed border-[#0B0B0B]/50 text-[11px] font-bold text-[#0B0B0B]">
                OR
              </span>
            </div>

            {/* Experiment 02: UX Designer (Crisp White Card) */}
            <article className="bg-white text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  <Layout className="w-4 h-4" aria-hidden="true" />
                  <span>Play 02 · UX Designer</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {ROLES.ux_designer.experimentDuration} · Free
                </span>
              </div>

              <h3 className="font-display text-2xl uppercase tracking-tight leading-snug">
                {ROLES.ux_designer.experimentTitle}
              </h3>

              <p className="text-sm text-zinc-700 leading-relaxed">
                {uxRec
                  ? uxRec.reason
                  : `Audit the live broken CampusFest signup screen, pick the #1 fix to ship before Friday, and explain the organizer tradeoffs.`}
              </p>

              <p className="text-xs font-medium text-zinc-600">
                Watch for:{' '}
                <span className="font-semibold text-[#0B0B0B]">
                  {uxRec
                    ? uxRec.firstSignalToWatch
                    : 'Do you enjoy simplifying messy screens while balancing real team limits?'}
                </span>
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-zinc-600">
                  Tests: Interface audit · Prioritization · Tradeoffs
                </span>
                <button
                  type="button"
                  onClick={() => onStartExperiment('ux_designer')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] rounded-full transition-colors whitespace-nowrap cursor-pointer"
                >
                  Try UX Designer task
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
};
