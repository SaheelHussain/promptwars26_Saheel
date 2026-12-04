import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Smartphone,
  Monitor,
  Quote,
} from 'lucide-react';
import {
  ANALYST_SCENARIO_DATA,
  CAREER_STAGES,
  PM_INITIATIVES,
  ROLES,
  SWE_CODE_SNIPPET,
  SWE_SCENARIO_ISSUES,
  UX_FRICTION_POINTS,
} from '../lib/catalog';
import { evaluateAnalystNumbers } from '../lib/analystCheck';
import { getStageWorkflow } from '../lib/stageWorkflows';
import type {
  AnalystSubmissionInput,
  DeterministicAnalystResult,
  EnjoymentChoice,
  ExperimentAssessment,
  CareerStage,
  PmSubmissionInput,
  ReflectionInput,
  RoleId,
  SweSubmissionInput,
  UxSubmissionInput,
} from '../lib/types';

interface ExperimentsViewProps {
  stage: CareerStage;
  activeRole: RoleId;
  onSelectRole: (roleId: RoleId) => void;
  experiments: Partial<Record<RoleId, ExperimentAssessment>>;
  onSubmitAnalyst: (input: AnalystSubmissionInput) => Promise<void>;
  onSubmitUx: (input: UxSubmissionInput) => Promise<void>;
  onSubmitSwe: (input: SweSubmissionInput) => Promise<void>;
  onSubmitPm: (input: PmSubmissionInput) => Promise<void>;
  onSubmitReflection: (roleId: RoleId, input: ReflectionInput) => Promise<void>;
  onChooseDirectionAndViewMap: (roleId: RoleId) => Promise<void>;
}

const ENJOYMENT_LABELS: Record<EnjoymentChoice, string> = {
  yes: 'Yes, energized me',
  somewhat: 'Somewhat',
  no: 'No, felt draining',
};

const ROLE_TABS: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

export const ExperimentsView: React.FC<ExperimentsViewProps> = ({
  stage,
  activeRole,
  onSelectRole,
  experiments,
  onSubmitAnalyst,
  onSubmitUx,
  onSubmitSwe,
  onSubmitPm,
  onSubmitReflection,
  onChooseDirectionAndViewMap,
}) => {
  // Data Analyst state
  const existingAnalyst = experiments.data_analyst?.rawInput as AnalystSubmissionInput | undefined;
  const [largestDropoffStage, setLargestDropoffStage] = useState(
    existingAnalyst?.largestDropoffStage ?? ''
  );
  const [largestDropoffPercent, setLargestDropoffPercent] = useState(
    existingAnalyst?.largestDropoffPercent ?? ''
  );
  const [overallConversionPercent, setOverallConversionPercent] = useState(
    existingAnalyst?.overallConversionPercent ?? ''
  );
  const [mobileConversionPercent, setMobileConversionPercent] = useState(
    existingAnalyst?.mobileConversionPercent ?? ''
  );
  const [analystExplanation, setAnalystExplanation] = useState(
    existingAnalyst?.explanation ?? ''
  );

  // UX Designer state
  const existingUx = experiments.ux_designer?.rawInput as UxSubmissionInput | undefined;
  const [uxTopIssues, setUxTopIssues] = useState<string[]>(existingUx?.topIssues ?? []);
  const [uxPrioritizedChange, setUxPrioritizedChange] = useState(
    existingUx?.prioritizedChange ?? ''
  );
  const [uxReasoning, setUxReasoning] = useState(existingUx?.usabilityReasoning ?? '');
  const [uxTradeoff, setUxTradeoff] = useState(existingUx?.tradeoffAnalysis ?? '');
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [showSchedule, setShowSchedule] = useState(false);
  const [simulatedError, setSimulatedError] = useState(false);

  // Software Engineer state
  const existingSwe = experiments.software_engineer?.rawInput as SweSubmissionInput | undefined;
  const [sweRootCauses, setSweRootCauses] = useState<string[]>(
    existingSwe?.selectedRootCauses ?? []
  );
  const [sweApiFix, setSweApiFix] = useState(existingSwe?.apiFixPlan ?? '');
  const [sweStateFix, setSweStateFix] = useState(existingSwe?.statePreservationFix ?? '');
  const [sweTradeoff, setSweTradeoff] = useState(existingSwe?.tradeoffAnalysis ?? '');

  // Product Manager state
  const existingPm = experiments.product_manager?.rawInput as PmSubmissionInput | undefined;
  const [pmInitiatives, setPmInitiatives] = useState<string[]>(
    existingPm?.selectedInitiatives ?? []
  );
  const [pmSprintDecision, setPmSprintDecision] = useState(existingPm?.sprintDecision ?? '');
  const [pmSuccessMetric, setPmSuccessMetric] = useState(existingPm?.successMetric ?? '');
  const [pmGuardrail, setPmGuardrail] = useState(existingPm?.guardrailAndTradeoff ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [quickMathResult, setQuickMathResult] = useState<DeterministicAnalystResult | null>(null);

  const currentAssessment = experiments[activeRole];
  const stageWorkflow = getStageWorkflow(stage, activeRole);

  const [enjoyed, setEnjoyed] = useState<EnjoymentChoice>(
    currentAssessment?.reflection?.enjoyed ?? 'yes'
  );
  const [feltDifficult, setFeltDifficult] = useState(
    currentAssessment?.reflection?.feltDifficult ?? ''
  );
  const [reflectionNotes, setReflectionNotes] = useState(
    currentAssessment?.reflection?.notes ?? ''
  );
  const [savingReflection, setSavingReflection] = useState(false);
  const [reflectionError, setReflectionError] = useState<string | null>(null);

  useEffect(() => {
    const nextRef = experiments[activeRole]?.reflection;
    setEnjoyed(nextRef?.enjoyed ?? 'yes');
    setFeltDifficult(nextRef?.feltDifficult ?? '');
    setReflectionNotes(nextRef?.notes ?? '');
  }, [activeRole, experiments]);

  const handleRoleSwitch = (role: RoleId) => {
    setFormError(null);
    setReflectionError(null);
    onSelectRole(role);
  };

  const loadAnalystSample = () => {
    setLargestDropoffStage('Step 3 Mandatory Account Gate to Step 4 Dietary Form');
    setLargestDropoffPercent('58.0%');
    setOverallConversionPercent('14.25%');
    setMobileConversionPercent('9.0%');
    setAnalystExplanation(
      'The biggest drop-off happens between Step 3 (Mandatory Account Gate) and Step 4 (Dietary & Club Form), losing 684 of 1,180 users (58.0%). Overall conversion is 14.25%, and mobile users convert at just 9.0% vs 24.4% on desktop. Even though Instagram looks weakest at 8.8%, 92% of Instagram traffic arrives on mobile—so we should not assume Instagram leads are low quality until we fix mobile account friction.'
    );
    setFormError(null);
  };

  const loadUxSample = () => {
    setUxTopIssues(['forced_sso', 'nine_fields', 'vague_errors']);
    setUxPrioritizedChange(
      'Remove the mandatory SSO account gate before registration and cut the form down to Name, Campus Email, and 1 dietary checkbox.'
    );
    setUxReasoning(
      'Students tapping from Instagram or dining hall QR posters are on mobile and only want to reserve a seat in 20 seconds. Forcing a password check plus 9 fields causes abandonment before they even confirm event timing.'
    );
    setUxTradeoff(
      'Deferring SSO verification means a student could mistype their email or register twice, and organizers lose club-advisor fields upfront unless collected later in a post-RSVP confirmation screen.'
    );
    setFormError(null);
  };

  const loadSweSample = () => {
    setSweRootCauses(['generic_402', 'state_wiped', 'no_idempotency', 'blocking_sso']);
    setSweApiFix(
      'Move SSO verification out of the pre-flight RSVP path, validate only name + campus email, and return HTTP 422 with structured { fieldErrors: { email: "..." } } plus an idempotencyKey header checked against a unique (eventId, email) index.'
    );
    setSweStateFix(
      'Remove form.reset() from the catch block, bind controlled values in React state + sessionStorage draft backup, and disable the submit button while the request is in flight.'
    );
    setSweTradeoff(
      'Deferring SSO means we rely on post-RSVP email verification links to prevent fake RSVPs, and adding an idempotency table adds slight write latency (~10ms) in exchange for zero duplicate seats.'
    );
    setFormError(null);
  };

  const loadPmSample = () => {
    setPmInitiatives(['trim_to_3_fields', 'preserve_form_errors', 'show_schedule_above_fold']);
    setPmSprintDecision(
      'In 48 hours we can ship all three under-1-day fixes (9 hours total dev): cut to 3 fields, show date/seats above the fold, and preserve form values on HTTP 422 errors. Defer SSO removal to Sprint 2 after Friday mixer if conversion stays below 20%.'
    );
    setPmSuccessMetric(
      'Primary metric: Mobile landing-to-RSVP completion rate (baseline 9.0%, Friday target >= 18.0%).'
    );
    setPmGuardrail(
      'Guardrail: Duplicate or bounced campus email rate stays under 3%, and organizer check-in headcount matches RSVPs. Tradeoff: Student Activities waits until post-RSVP survey to gather club advisor emails.'
    );
    setFormError(null);
  };

  const handleCheckNumbersOnly = () => {
    setFormError(null);
    if (
      !largestDropoffStage.trim() ||
      !largestDropoffPercent.trim() ||
      !overallConversionPercent.trim() ||
      !mobileConversionPercent.trim()
    ) {
      setFormError('Fill in all four calculation fields to verify your numbers.');
      return;
    }
    setQuickMathResult(
      evaluateAnalystNumbers({
        largestDropoffStage,
        largestDropoffPercent,
        overallConversionPercent,
        mobileConversionPercent,
        explanation: analystExplanation,
      })
    );
  };

  const handleAnalystSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (
      !largestDropoffStage.trim() ||
      !largestDropoffPercent.trim() ||
      !overallConversionPercent.trim() ||
      !mobileConversionPercent.trim() ||
      !analystExplanation.trim()
    ) {
      setFormError('Please fill in every numerical answer and write your explanation before submitting.');
      return;
    }
    const payload = {
      largestDropoffStage,
      largestDropoffPercent,
      overallConversionPercent,
      mobileConversionPercent,
      explanation: analystExplanation,
    };
    setQuickMathResult(evaluateAnalystNumbers(payload));
    setSubmitting(true);
    try {
      await onSubmitAnalyst(payload);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (
      uxTopIssues.length === 0 ||
      !uxPrioritizedChange.trim() ||
      !uxReasoning.trim() ||
      !uxTradeoff.trim()
    ) {
      setFormError('Select at least one screen issue and complete all three UX critique fields.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitUx({
        topIssues: uxTopIssues,
        prioritizedChange: uxPrioritizedChange,
        usabilityReasoning: uxReasoning,
        tradeoffAnalysis: uxTradeoff,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSweSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (
      sweRootCauses.length === 0 ||
      !sweApiFix.trim() ||
      !sweStateFix.trim() ||
      !sweTradeoff.trim()
    ) {
      setFormError('Select at least one root cause and complete all three engineering fields.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitSwe({
        selectedRootCauses: sweRootCauses,
        apiFixPlan: sweApiFix,
        statePreservationFix: sweStateFix,
        tradeoffAnalysis: sweTradeoff,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (
      pmInitiatives.length === 0 ||
      !pmSprintDecision.trim() ||
      !pmSuccessMetric.trim() ||
      !pmGuardrail.trim()
    ) {
      setFormError('Select initiatives and complete your sprint plan, metric, and guardrail tradeoff.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitPm({
        selectedInitiatives: pmInitiatives,
        sprintDecision: pmSprintDecision,
        successMetric: pmSuccessMetric,
        guardrailAndTradeoff: pmGuardrail,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReflectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReflectionError(null);
    setSavingReflection(true);
    try {
      await onSubmitReflection(activeRole, {
        enjoyed,
        feltDifficult,
        notes: reflectionNotes,
      });
    } catch (err) {
      setReflectionError(err instanceof Error ? err.message : 'Could not save reflection.');
    } finally {
      setSavingReflection(false);
    }
  };

  const toggleItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    setter((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-8">
      {/* Shared Scenario Header + 4-Role Segmented Control */}
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 flex flex-col gap-5">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
            {stageWorkflow.stageTitle} · {ROLES[activeRole].experimentDuration}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-white leading-tight text-balance">
            {stageWorkflow.experimentTitle}
          </h1>
          <p className="text-sm text-zinc-300">
            {stageWorkflow.goal} {stageWorkflow.experimentFocus}
          </p>
          <p className="text-xs font-medium text-[#D8F7B1]">
            Stage focus: {stageWorkflow.experimentInstruction}
          </p>
          <p className="text-xs text-zinc-400">
            The CampusFest scenario stays consistent for a fair comparison; the challenge framing and AI feedback adapt to your stage.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Choose career experiment"
          className="inline-flex flex-wrap items-center p-1 bg-[#1A1A1A] rounded-xl border border-white/15 self-start gap-1"
        >
          {ROLE_TABS.map((roleId) => {
            const active = activeRole === roleId;
            return (
              <button
                key={roleId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleRoleSwitch(roleId)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-[#A0F532] text-[#0B0B0B]' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {ROLES[roleId].shortTitle} {experiments[roleId] ? '· Done' : ''}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#1A1A1A] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A0F532]">
              Your stage workflow
            </p>
            <ol className="mt-3 space-y-2">
              {stageWorkflow.steps.map((step, index) => (
                <li key={step} className="flex items-start gap-2.5 text-xs text-zinc-200">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A0F532] text-[10px] font-bold text-[#0B0B0B]">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#1A1A1A] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A0F532]">
              What this experiment tests
            </p>
            <p className="mt-2 text-sm text-zinc-200">{stageWorkflow.experimentFocus}</p>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              Success at this stage: {stageWorkflow.successSignal}
            </p>
          </div>
        </div>
      </section>

      {/* Main Experiment Workspace */}
      {activeRole === 'data_analyst' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Dataset */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white">{ANALYST_SCENARIO_DATA.title}</h2>
                <span className="text-xs font-mono text-[#A0F532]">
                  {ANALYST_SCENARIO_DATA.dateRange}
                </span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {ANALYST_SCENARIO_DATA.context}
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/15 text-xs font-semibold text-zinc-400">
                      <th className="py-2 pr-3">Funnel Stage</th>
                      <th className="py-2 px-2 text-right">Students</th>
                      <th className="py-2 px-2 text-right">Lost vs. Prev</th>
                      <th className="py-2 pl-2 text-right">Step Drop %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-mono text-xs tabular-nums">
                    {ANALYST_SCENARIO_DATA.funnelStages.map((row) => (
                      <tr key={row.stage} className="hover:bg-white/5">
                        <td className="py-2.5 pr-3 font-sans text-xs font-medium text-white">
                          {row.stage}
                        </td>
                        <td className="py-2.5 px-2 text-right text-zinc-200">
                          {row.users.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2 text-right text-zinc-400">
                          {row.lostFromPrev === 0 ? '—' : `-${row.lostFromPrev.toLocaleString()}`}
                        </td>
                        <td className="py-2.5 pl-2 text-right text-[#A0F532] font-semibold">
                          {row.stepDropPct === 0 ? '—' : `${row.stepDropPct.toFixed(1)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Device Breakdown</h3>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/15 text-zinc-400 font-semibold">
                      <th className="py-2 pr-2">Device</th>
                      <th className="py-2 px-2 text-right">Landing</th>
                      <th className="py-2 px-2 text-right">Completed</th>
                      <th className="py-2 pl-2 text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                    {ANALYST_SCENARIO_DATA.deviceBreakdown.map((d) => (
                      <tr key={d.device}>
                        <td className="py-2 pr-2 font-sans font-medium text-white">{d.device}</td>
                        <td className="py-2 px-2 text-right text-zinc-200">
                          {d.landingUsers.toLocaleString()}
                        </td>
                        <td className="py-2 px-2 text-right text-zinc-200">
                          {d.completedUsers.toLocaleString()}
                        </td>
                        <td className="py-2 pl-2 text-right text-zinc-400">Compute</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-white/10">
                <h3 className="text-sm font-bold text-white mb-2">Traffic Channel Breakdown</h3>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/15 text-zinc-400 font-semibold">
                      <th className="py-2 pr-2">Channel</th>
                      <th className="py-2 px-2 text-right">Landing</th>
                      <th className="py-2 px-2 text-right">Completed</th>
                      <th className="py-2 px-2 text-right">Conv.</th>
                      <th className="py-2 pl-2 text-right">Mobile Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                    {ANALYST_SCENARIO_DATA.channelBreakdown.map((c) => (
                      <tr key={c.channel}>
                        <td className="py-2 pr-2 font-sans font-medium text-white">{c.channel}</td>
                        <td className="py-2 px-2 text-right text-zinc-200">
                          {c.landingUsers.toLocaleString()}
                        </td>
                        <td className="py-2 px-2 text-right text-zinc-200">{c.completedUsers}</td>
                        <td className="py-2 px-2 text-right text-zinc-200">
                          {c.completionPct.toFixed(1)}%
                        </td>
                        <td className="py-2 pl-2 text-right text-[#A0F532]">{c.mobileSharePct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Analyst Form */}
          <div className="lg:col-span-6 space-y-6">
            <form
              onSubmit={handleAnalystSubmit}
              className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Your Funnel Analysis</h2>
                  <p className="text-xs text-zinc-400">
                    Math is verified deterministically; your explanation is reviewed against your numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadAnalystSample}
                  className="text-xs font-semibold text-[#A0F532] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Load sample draft
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="da-stage" className="block text-xs font-semibold text-zinc-200 mb-1">
                    1. Which transition has the largest single-step drop-off?
                  </label>
                  <input
                    id="da-stage"
                    type="text"
                    value={largestDropoffStage}
                    onChange={(e) => setLargestDropoffStage(e.target.value)}
                    placeholder="e.g., Step 3 Account Gate to Step 4 Dietary Form"
                    className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="da-drop-pct" className="block text-xs font-semibold text-zinc-200 mb-1">
                      2. Step drop-off %
                    </label>
                    <input
                      id="da-drop-pct"
                      type="text"
                      value={largestDropoffPercent}
                      onChange={(e) => setLargestDropoffPercent(e.target.value)}
                      placeholder="e.g., 58.0%"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
                    />
                  </div>
                  <div>
                    <label htmlFor="da-overall-pct" className="block text-xs font-semibold text-zinc-200 mb-1">
                      3. Overall conv. %
                    </label>
                    <input
                      id="da-overall-pct"
                      type="text"
                      value={overallConversionPercent}
                      onChange={(e) => setOverallConversionPercent(e.target.value)}
                      placeholder="e.g., 14.3%"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
                    />
                  </div>
                  <div>
                    <label htmlFor="da-mobile-pct" className="block text-xs font-semibold text-zinc-200 mb-1">
                      4. Mobile conv. %
                    </label>
                    <input
                      id="da-mobile-pct"
                      type="text"
                      value={mobileConversionPercent}
                      onChange={(e) => setMobileConversionPercent(e.target.value)}
                      placeholder="e.g., 9.0%"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="da-explanation" className="block text-xs font-semibold text-zinc-200 mb-1">
                    5. Explain where users drop off, why it happens, and what assumption to avoid:
                  </label>
                  <textarea
                    id="da-explanation"
                    rows={5}
                    value={analystExplanation}
                    onChange={(e) => setAnalystExplanation(e.target.value)}
                    placeholder="Compare funnel numbers, mobile vs. desktop rates, and why channel differences may be confounded..."
                    className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
                  />
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 text-xs text-red-200 bg-red-950/60 border border-red-400/40 rounded-xl"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleCheckNumbersOnly}
                  className="sm:w-auto px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white bg-[#1A1A1A] hover:bg-[#242424] border border-white/20 rounded-full transition-colors whitespace-nowrap cursor-pointer"
                >
                  Check calculations
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[3px_3px_0px_0px_#5A9414] rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Verifying math & reviewing...' : 'Submit Data Analyst experiment'}
                </button>
              </div>
            </form>

            {quickMathResult && !experiments.data_analyst && (
              <div className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Deterministic Calculation Check</h3>
                  <span className="text-xs font-mono font-bold tabular-nums">
                    {quickMathResult.passedCount} / {quickMathResult.totalCount} passed
                  </span>
                </div>
                <div className="space-y-2">
                  {quickMathResult.checks.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl border border-[#0B0B0B]/20 bg-white space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0B0B0B]">{c.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            c.passed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {c.passed ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Correct
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Needs fix
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-zinc-700">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeRole === 'ux_designer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Interactive Broken Campus Registration Screen */}
          <div className="lg:col-span-6 bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Current Screen Under Review: CampusFest Registration
                </h2>
                <p className="text-xs text-zinc-400">
                  Interact with this reproduction to spot usability friction.
                </p>
              </div>
              <div className="inline-flex items-center p-0.5 bg-[#1A1A1A] rounded-lg border border-white/15">
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    previewMode === 'mobile' ? 'bg-[#A0F532] text-[#0B0B0B]' : 'text-zinc-300'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    previewMode === 'desktop' ? 'bg-[#A0F532] text-[#0B0B0B]' : 'text-zinc-300'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                  Desktop
                </button>
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-4 flex justify-center">
              <div
                className={`bg-white border-2 border-zinc-300 rounded-lg p-4 space-y-3 transition-all text-slate-900 ${
                  previewMode === 'mobile' ? 'w-full max-w-[330px]' : 'w-full'
                }`}
              >
                <div className="border-b border-slate-200 pb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">CampusFest Fall Mixer RSVP</span>
                  <button
                    type="button"
                    onClick={() => setShowSchedule((s) => !s)}
                    className="text-[11px] text-blue-700 underline cursor-pointer"
                  >
                    {showSchedule ? 'Hide schedule' : 'Read More'}
                  </button>
                </div>

                {showSchedule && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-200">
                    Friday Oct 24 · 6:30 PM · North Quad Pavilion · 42 seats left.
                  </p>
                )}

                {simulatedError && (
                  <div className="p-2 bg-red-50 border border-red-200 text-red-800 text-[11px] rounded">
                    Invalid submission (Err 402). Please re-enter all fields below.
                  </div>
                )}

                <div className="bg-amber-50 border border-amber-200 p-2.5 rounded space-y-1.5">
                  <p className="text-[11px] font-semibold text-amber-900">
                    Required: Create Campus Portal Account Before Continuing
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value="NetID / Email"
                      aria-label="Preview NetID"
                      className="px-2 py-1 text-[11px] bg-white border border-amber-300 rounded text-slate-500"
                    />
                    <input
                      type="text"
                      readOnly
                      value="14-char Password"
                      aria-label="Preview Password"
                      className="px-2 py-1 text-[11px] bg-white border border-amber-300 rounded text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {[
                    '1. Full Legal Name *',
                    '2. 9-Digit Student ID *',
                    '3. Class Year *',
                    '4. Academic Major *',
                    '5. Advisor Email *',
                    '6. Emergency Phone *',
                    '7. Dietary Restrictions *',
                    '8. Club Affiliation *',
                  ].map((field) => (
                    <div key={field} className="border border-slate-200 rounded px-2 py-1 text-slate-500">
                      {field}
                    </div>
                  ))}
                </div>
                <div className="border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-500">
                  9. How did you hear about us? (Essay) *
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-400">* All 9 fields required</span>
                  <button
                    type="button"
                    onClick={() => setSimulatedError(true)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-slate-900 text-white rounded cursor-pointer"
                  >
                    Submit RSVP
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: UX Critique Form */}
          <form
            onSubmit={handleUxSubmit}
            className="lg:col-span-6 bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your UX Audit &amp; Proposal</h2>
                <p className="text-xs text-zinc-400">
                  Evaluated on usability reasoning, clear prioritization, and realistic tradeoffs.
                </p>
              </div>
              <button
                type="button"
                onClick={loadUxSample}
                className="text-xs font-semibold text-[#A0F532] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load sample draft
              </button>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-zinc-200">
                1. Which usability issues hurt student completion most?
              </legend>
              <div className="space-y-2">
                {UX_FRICTION_POINTS.map((point) => {
                  const checked = uxTopIssues.includes(point.id);
                  return (
                    <label
                      key={point.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B] font-medium'
                          : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(setUxTopIssues, point.id)}
                        className="mt-0.5 rounded border-zinc-400 accent-[#0B0B0B]"
                      />
                      <span>{point.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="ux-priority" className="block text-xs font-semibold text-zinc-200 mb-1">
                2. If engineering can only ship ONE fix before Friday, what do you prioritize first?
              </label>
              <input
                id="ux-priority"
                type="text"
                value={uxPrioritizedChange}
                onChange={(e) => setUxPrioritizedChange(e.target.value)}
                placeholder="e.g., Remove mandatory SSO gate before ticket selection and trim form to 3 fields"
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            <div>
              <label htmlFor="ux-reasoning" className="block text-xs font-semibold text-zinc-200 mb-1">
                3. Usability reasoning (why does this help stressed mobile students?):
              </label>
              <textarea
                id="ux-reasoning"
                rows={3}
                value={uxReasoning}
                onChange={(e) => setUxReasoning(e.target.value)}
                placeholder="Explain cognitive load, timing of authentication, or mobile tap friction..."
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            <div>
              <label htmlFor="ux-tradeoff" className="block text-xs font-semibold text-zinc-200 mb-1">
                4. Tradeoff check (what risk or sacrifice does your change create for event organizers?):
              </label>
              <textarea
                id="ux-tradeoff"
                rows={3}
                value={uxTradeoff}
                onChange={(e) => setUxTradeoff(e.target.value)}
                placeholder="e.g., Guest RSVP could allow duplicate emails or delay collecting advisor details..."
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 text-xs text-red-200 bg-red-950/60 border border-red-400/40 rounded-xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-5 py-3 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[3px_3px_0px_0px_#5A9414] rounded-full transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Evaluating UX reasoning & tradeoffs...' : 'Submit UX Designer experiment'}
            </button>
          </form>
        </div>
      )}

      {activeRole === 'software_engineer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Buggy Handler Code */}
          <div className="lg:col-span-6 bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4">
            <div className="border-b border-white/10 pb-3 space-y-1">
              <h2 className="text-base font-bold text-white">
                Buggy Production Code: CampusFest RSVP Endpoint &amp; Form
              </h2>
              <p className="text-xs text-zinc-400">
                Students on campus 3G are hitting generic Err 402s and losing all typed inputs. Spot the bugs below.
              </p>
            </div>
            <pre className="bg-[#0B0B0B] border border-white/10 rounded-xl p-4 text-xs font-mono text-[#E9FFCF] overflow-x-auto leading-relaxed">
              <code>{SWE_CODE_SNIPPET}</code>
            </pre>
          </div>

          {/* Right: SWE Diagnosis Form */}
          <form
            onSubmit={handleSweSubmit}
            className="lg:col-span-6 bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your Engineering Fix Plan</h2>
                <p className="text-xs text-zinc-400">
                  Evaluated on API error contracts, client state resilience, and engineering tradeoffs.
                </p>
              </div>
              <button
                type="button"
                onClick={loadSweSample}
                className="text-xs font-semibold text-[#A0F532] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load sample draft
              </button>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-zinc-200">
                1. Which technical root causes exist in the code above?
              </legend>
              <div className="space-y-2">
                {SWE_SCENARIO_ISSUES.map((issue) => {
                  const checked = sweRootCauses.includes(issue.id);
                  return (
                    <label
                      key={issue.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B] font-medium'
                          : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(setSweRootCauses, issue.id)}
                        className="mt-0.5 rounded border-zinc-400 accent-[#0B0B0B]"
                      />
                      <span>{issue.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="swe-api" className="block text-xs font-semibold text-zinc-200 mb-1">
                2. How will you fix the backend API contract &amp; duplicate submissions?
              </label>
              <textarea
                id="swe-api"
                rows={3}
                value={sweApiFix}
                onChange={(e) => setSweApiFix(e.target.value)}
                placeholder="Describe HTTP status codes, field-level error JSON, and idempotency..."
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            <div>
              <label htmlFor="swe-state" className="block text-xs font-semibold text-zinc-200 mb-1">
                3. How will you preserve client form state on failed mobile requests?
              </label>
              <textarea
                id="swe-state"
                rows={3}
                value={sweStateFix}
                onChange={(e) => setSweStateFix(e.target.value)}
                placeholder="Explain error recovery, draft persistence, and double-submit locking..."
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            <div>
              <label htmlFor="swe-tradeoff" className="block text-xs font-semibold text-zinc-200 mb-1">
                4. What architectural or security tradeoff does your fix introduce?
              </label>
              <textarea
                id="swe-tradeoff"
                rows={2}
                value={sweTradeoff}
                onChange={(e) => setSweTradeoff(e.target.value)}
                placeholder="e.g., Deferring SSO means verifying email asynchronously..."
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 text-xs text-red-200 bg-red-950/60 border border-red-400/40 rounded-xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-5 py-3 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[3px_3px_0px_0px_#5A9414] rounded-full transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Reviewing engineering plan...' : 'Submit Software Engineer experiment'}
            </button>
          </form>
        </div>
      )}

      {activeRole === 'product_manager' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Context Briefing */}
          <div className="lg:col-span-6 bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4">
            <div className="border-b border-white/10 pb-3 space-y-1">
              <h2 className="text-base font-bold text-white">
                48-Hour CampusFest War Room Brief
              </h2>
              <p className="text-xs text-zinc-400">
                It&rsquo;s Wednesday afternoon. The event starts Friday at 6:30 PM. You have 1 student engineer (10 hours available) and 1 organizer stakeholder.
              </p>
            </div>
            <div className="space-y-3 text-xs text-zinc-300 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-[#1A1A1A] border border-white/10">
                <p className="font-bold text-white mb-1">Analytics Signal</p>
                <p>Overall conversion is 14.25%. Mobile converts at 9.0% vs Desktop 24.4%. Biggest drop (58.0%) is at the Account Gate -&gt; 9-field form.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#1A1A1A] border border-white/10">
                <p className="font-bold text-white mb-1">Engineering &amp; Stakeholder Constraints</p>
                <p>Student Activities wants accurate headcount and dietary info. Engineering only has ~10 dev hours before Friday evening.</p>
              </div>
            </div>
          </div>

          {/* Right: PM Turnaround Form */}
          <form
            onSubmit={handlePmSubmit}
            className="lg:col-span-6 bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your Friday Turnaround Plan</h2>
                <p className="text-xs text-zinc-400">
                  Evaluated on 48-hour sprint scoping, success + guardrail metrics, and stakeholder tradeoffs.
                </p>
              </div>
              <button
                type="button"
                onClick={loadPmSample}
                className="text-xs font-semibold text-[#A0F532] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load sample draft
              </button>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-zinc-200">
                1. Pick the initiatives you will ship inside the 10-hour engineering budget:
              </legend>
              <div className="space-y-2">
                {PM_INITIATIVES.map((item) => {
                  const checked = pmInitiatives.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#E9FFCF] border-[#0B0B0B] text-[#0B0B0B] font-medium'
                          : 'bg-[#1A1A1A] border-white/15 text-zinc-200 hover:bg-[#242424]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(setPmInitiatives, item.id)}
                        className="mt-0.5 rounded border-zinc-400 accent-[#0B0B0B]"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="pm-sprint" className="block text-xs font-semibold text-zinc-200 mb-1">
                2. Explain what ships before Friday vs. what gets deferred to Sprint 2:
              </label>
              <textarea
                id="pm-sprint"
                rows={3}
                value={pmSprintDecision}
                onChange={(e) => setPmSprintDecision(e.target.value)}
                placeholder="Summarize your sequencing decision and total engineering hours..."
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            <div>
              <label htmlFor="pm-metric" className="block text-xs font-semibold text-zinc-200 mb-1">
                3. Primary success metric &amp; Friday target:
              </label>
              <input
                id="pm-metric"
                type="text"
                value={pmSuccessMetric}
                onChange={(e) => setPmSuccessMetric(e.target.value)}
                placeholder="e.g., Raise mobile RSVP completion from 9.0% to >= 18%"
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            <div>
              <label htmlFor="pm-guardrail" className="block text-xs font-semibold text-zinc-200 mb-1">
                4. Guardrail metric &amp; organizer tradeoff:
              </label>
              <textarea
                id="pm-guardrail"
                rows={2}
                value={pmGuardrail}
                onChange={(e) => setPmGuardrail(e.target.value)}
                placeholder="What prevents fake/duplicate RSVPs, and what do organizers give up temporarily?"
                className="w-full px-3 py-2 text-sm bg-[#1A1A1A] border border-white/15 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A0F532]"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 text-xs text-red-200 bg-red-950/60 border border-red-400/40 rounded-xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-5 py-3 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[3px_3px_0px_0px_#5A9414] rounded-full transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Evaluating sprint plan...' : 'Submit Product Manager experiment'}
            </button>
          </form>
        </div>
      )}

      {/* Feedback & Reflection Section */}
      {currentAssessment && (
        <section className="space-y-6 pt-2">
          <div className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A0F532]">
                  Assessed in this task · {ROLES[activeRole].title}
                  {currentAssessment.stage
                    ? ` · ${CAREER_STAGES.find((item) => item.id === currentAssessment.stage)?.label ?? 'Career stage'}`
                    : ''}
                </p>
                <h2 className="text-xl font-bold text-white">
                  Experiment Feedback &amp; Verifiable Evidence
                </h2>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {currentAssessment.aiSummary}
                </p>
              </div>
              {currentAssessment.deterministicResult && (
                <div className="bg-[#A0F532] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-xl px-4 py-3 text-right shrink-0">
                  <p className="text-xs font-semibold">Deterministic math checks</p>
                  <p className="text-lg font-mono font-bold tabular-nums">
                    {currentAssessment.deterministicResult.passedCount} /{' '}
                    {currentAssessment.deterministicResult.totalCount} passed
                  </p>
                </div>
              )}
            </div>

            {currentAssessment.deterministicResult && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-white">Numerical Check Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentAssessment.deterministicResult.checks.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl border border-white/15 bg-[#1A1A1A] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{c.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            c.passed ? 'text-[#A0F532]' : 'text-amber-300'
                          }`}
                        >
                          {c.passed ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Correct
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Needs fix
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-zinc-300 tabular-nums">
                        Your answer: {c.submitted} · Expected: {c.expected}
                      </p>
                      <p className="text-xs text-zinc-400">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">
                Rubric Feedback Grounded in Your Response
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {currentAssessment.rubricFeedback.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-white/15 bg-[#1A1A1A] space-y-2.5"
                  >
                    <h4 className="text-sm font-bold text-[#A0F532]">{item.criterion}</h4>
                    <div className="bg-[#0B0B0B] border border-white/10 rounded-lg p-2.5 text-xs text-zinc-200 italic flex gap-1.5">
                      <Quote className="w-3.5 h-3.5 text-[#A0F532] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>&ldquo;{item.evidence_quote}&rdquo;</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{item.feedback}</p>
                    <p className="text-xs text-white pt-1 border-t border-white/10">
                      <span className="font-semibold text-[#A0F532]">Next action:</span>{' '}
                      {item.next_action}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Reflection Card */}
          <div className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form onSubmit={handleReflectionSubmit} className="lg:col-span-7 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-xl uppercase tracking-tight text-[#0B0B0B]">
                  Reflect: Did you enjoy this work?
                </h3>
                <p className="text-xs text-zinc-700">
                  FORK keeps interest separate from performance. Being good at something you hate is useful signal, not a mandate.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['yes', 'somewhat', 'no'] as EnjoymentChoice[]).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => setEnjoyed(choice)}
                    className={`px-4 py-2 text-xs font-bold rounded-full border-2 transition-colors cursor-pointer ${
                      enjoyed === choice
                        ? 'bg-[#0B0B0B] text-[#A0F532] border-[#0B0B0B]'
                        : 'bg-white text-[#0B0B0B] border-[#0B0B0B] hover:bg-zinc-100'
                    }`}
                  >
                    {ENJOYMENT_LABELS[choice]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reflect-difficult" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                    What felt difficult or tedious?
                  </label>
                  <input
                    id="reflect-difficult"
                    type="text"
                    value={feltDifficult}
                    onChange={(e) => setFeltDifficult(e.target.value)}
                    placeholder="e.g., Remembering which denominator to use"
                    className="w-full px-3 py-2 text-xs bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                  />
                </div>
                <div>
                  <label htmlFor="reflect-notes" className="block text-xs font-semibold text-[#0B0B0B] mb-1">
                    Personal takeaway (optional)
                  </label>
                  <input
                    id="reflect-notes"
                    type="text"
                    value={reflectionNotes}
                    onChange={(e) => setReflectionNotes(e.target.value)}
                    placeholder="e.g., Liked spotting the mobile trap"
                    className="w-full px-3 py-2 text-xs bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                  />
                </div>
              </div>

              {reflectionError && <p className="text-xs text-red-800">{reflectionError}</p>}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={savingReflection}
                  className="px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-white hover:bg-zinc-100 border-2 border-[#0B0B0B] rounded-full transition-colors cursor-pointer"
                >
                  {savingReflection ? 'Saving...' : 'Save reflection'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onChooseDirectionAndViewMap(activeRole).catch((err) => {
                      setReflectionError(
                        err instanceof Error ? err.message : 'Unable to switch Career Map.'
                      );
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                >
                  Choose {ROLES[activeRole].title} &amp; open Career Map
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </form>

            <div className="lg:col-span-5 bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                Performance vs. Interest (Kept Separate)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#A0F532] border-2 border-[#0B0B0B] rounded-xl p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-[#0B0B0B]/80">Demonstrated skill</p>
                  <p className="text-sm font-bold text-[#0B0B0B]">
                    {currentAssessment.deterministicResult
                      ? `${currentAssessment.deterministicResult.passedCount}/${currentAssessment.deterministicResult.totalCount} math checks`
                      : `${currentAssessment.assessedSkills.length} skills assessed`}
                  </p>
                  <p className="text-[11px] font-bold text-[#0B0B0B]">Assessed in this task</p>
                </div>
                <div className="bg-zinc-100 border-2 border-[#0B0B0B] rounded-xl p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-zinc-600">Reported enjoyment</p>
                  <p className="text-sm font-bold text-[#0B0B0B]">
                    {currentAssessment.reflection
                      ? ENJOYMENT_LABELS[currentAssessment.reflection.enjoyed]
                      : 'Not recorded yet'}
                  </p>
                  <p className="text-[11px] text-zinc-600">
                    {currentAssessment.reflection?.feltDifficult
                      ? `Friction: ${currentAssessment.reflection.feltDifficult}`
                      : 'Self-reported'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
