import React, { useState } from 'react';
import {
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { OPPORTUNITIES, ROLES, SKILL_BY_ID } from '../lib/catalog';
import type {
  RoleId,
  SelectionPrepCritique,
  SelectionPrepQuestion,
  SkillEvidenceRecord,
} from '../lib/types';

interface OpportunitiesViewProps {
  targetRole: RoleId;
  weeklyHours: number;
  skillEvidence: Record<string, SkillEvidenceRecord>;
  onOpenCareerMapForRole: (roleId: RoleId) => Promise<void>;
  onGenerateSelectionQuestion: (opportunityId: string) => Promise<SelectionPrepQuestion>;
  onCritiqueSelectionAnswer: (params: {
    opportunityId: string;
    question: string;
    answer: string;
  }) => Promise<SelectionPrepCritique>;
}

type CategoryTab = 'participation' | 'internship_job';

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  targetRole,
  weeklyHours,
  skillEvidence,
  onOpenCareerMapForRole,
  onGenerateSelectionQuestion,
  onCritiqueSelectionAnswer,
}) => {
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('participation');
  const [roleFilter, setRoleFilter] = useState<'all' | RoleId>('all');

  // #7 Selection Prep Coach state
  const [activeOppId, setActiveOppId] = useState<string | null>(null);
  const [prepQuestion, setPrepQuestion] = useState<SelectionPrepQuestion | null>(null);
  const [prepAnswer, setPrepAnswer] = useState('');
  const [prepCritique, setPrepCritique] = useState<SelectionPrepCritique | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);

  const items = OPPORTUNITIES.filter(
    (o) => o.category === categoryTab && (roleFilter === 'all' || o.roleId === roleFilter)
  );

  const handleStartSelectionPrep = async (opportunityId: string) => {
    setPrepError(null);
    setActiveOppId(opportunityId);
    setPrepQuestion(null);
    setPrepCritique(null);
    setPrepAnswer('');
    setLoadingQuestion(true);
    try {
      const q = await onGenerateSelectionQuestion(opportunityId);
      setPrepQuestion(q);
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : 'Unable to generate question.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  const handleSubmitPrepAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOppId || !prepQuestion || !prepAnswer.trim()) return;
    setPrepError(null);
    setSubmittingAnswer(true);
    try {
      const critique = await onCritiqueSelectionAnswer({
        opportunityId: activeOppId,
        question: prepQuestion.question,
        answer: prepAnswer.trim(),
      });
      setPrepCritique(critique);
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : 'Unable to critique answer.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
              {categoryTab === 'participation'
                ? 'Opportunities · Where can I participate?'
                : 'Internships & Jobs · How do I get selected?'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-white">
              {categoryTab === 'participation'
                ? 'Sprints, Clinics & Participation'
                : 'Internships & Selection Readiness'}
            </h1>
            <p className="text-sm text-zinc-300">
              {categoryTab === 'participation'
                ? 'Hands-on sprints and open simulations matched against your verified skills and weekly time budget.'
                : 'See exact skill gaps for target roles and practice answering gap-targeted selection questions.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Opportunities category"
            className="inline-flex items-center p-1 bg-[#1A1A1A] rounded-xl border border-white/15 self-start shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={categoryTab === 'participation'}
              onClick={() => setCategoryTab('participation')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                categoryTab === 'participation'
                  ? 'bg-[#A0F532] text-[#0B0B0B]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Opportunities
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={categoryTab === 'internship_job'}
              onClick={() => setCategoryTab('internship_job')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                categoryTab === 'internship_job'
                  ? 'bg-[#A0F532] text-[#0B0B0B]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Internships &amp; Selection Prep
            </button>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#1A1A1A] rounded-xl border border-white/15">
          {(['all', 'data_analyst', 'ux_designer', 'software_engineer', 'product_manager'] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  roleFilter === tab
                    ? 'bg-[#A0F532] text-[#0B0B0B]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All Roles' : ROLES[tab].shortTitle}
              </button>
            )
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5">
        {items.map((opp) => {
          const matchedSkills = opp.requiredSkillIds.filter((id) => {
            const level = skillEvidence[id]?.level;
            return level === 'assessed_in_task' || level === 'practised';
          });
          const gapSkills = opp.requiredSkillIds.filter((id) => !matchedSkills.includes(id));
          const fitsBudget = opp.weeklyHoursNeeded <= weeklyHours;
          const isPrepping = activeOppId === opp.id;

          return (
            <article
              key={opp.id}
              className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="font-bold text-white">{opp.listingType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ROLES[opp.roleId].title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.locationOrFormat}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{opp.timeCommitment}</span>
                    {opp.roleId === targetRole && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#A0F532] font-semibold">Active destination</span>
                      </>
                    )}
                    {categoryTab === 'participation' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={fitsBudget ? 'text-[#A0F532]' : 'text-amber-300'}>
                          {fitsBudget
                            ? `Fits your ${weeklyHours}h/wk budget`
                            : `Needs ${opp.weeklyHoursNeeded}h/wk`}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-white">{opp.title}</h2>
                  <p className="text-xs text-zinc-400">{opp.organization}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {opp.category === 'internship_job' && (
                    <button
                      type="button"
                      onClick={() => handleStartSelectionPrep(opp.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/20 rounded-full transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#A0F532]" aria-hidden="true" />
                      Practice selection question
                    </button>
                  )}
                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full transition-colors"
                  >
                    Open resource
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <p className="text-sm text-zinc-300">{opp.summary}</p>
              {opp.selectionFocus && (
                <p className="text-xs text-zinc-400">
                  <span className="font-semibold text-white">Selection focus:</span>{' '}
                  {opp.selectionFocus}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Matched by your evidence ({matchedSkills.length}/{opp.requiredSkillIds.length})
                    </span>
                  </div>
                  {matchedSkills.length > 0 ? (
                    <ul className="space-y-1 text-xs font-medium">
                      {matchedSkills.map((id) => (
                        <li key={id}>
                          {SKILL_BY_ID[id]?.name ?? id} —{' '}
                          <span className="font-bold">
                            {skillEvidence[id]?.level === 'assessed_in_task'
                              ? 'Assessed in task'
                              : 'Practised'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#0B0B0B]/80">
                      No verified evidence matched yet — run the {ROLES[opp.roleId].title} experiment to verify your first skills.
                    </p>
                  )}
                </div>

                <div className="bg-[#1A1A1A] border border-white/15 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>Remaining gaps ({gapSkills.length})</span>
                    </div>
                    {gapSkills.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenCareerMapForRole(opp.roleId)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#A0F532] hover:underline cursor-pointer"
                      >
                        Close gaps in Career Map
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {gapSkills.length > 0 ? (
                    <ul className="space-y-1 text-xs text-zinc-300">
                      {gapSkills.map((id) => (
                        <li key={id}>
                          {SKILL_BY_ID[id]?.name ?? id}
                          {skillEvidence[id]?.level === 'self_reported'
                            ? ' (Self-reported only)'
                            : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-zinc-300">
                      All listed skill requirements have task or practice evidence attached.
                    </p>
                  )}
                </div>
              </div>

              {/* #7 Interactive AI Selection Prep Coach */}
              {isPrepping && (
                <div className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                      Selection Readiness Drill · {opp.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveOppId(null)}
                      className="text-xs font-semibold underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {loadingQuestion && (
                    <p className="text-xs font-medium text-zinc-700 animate-pulse">
                      Generating an interview question targeting your remaining gaps...
                    </p>
                  )}

                  {prepQuestion && (
                    <div className="space-y-4">
                      <div className="bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                          Target gap: {prepQuestion.targetGap}
                        </p>
                        <p className="text-sm font-bold text-[#0B0B0B]">{prepQuestion.question}</p>
                        <p className="text-xs text-zinc-600">{prepQuestion.whyInterviewersAskThis}</p>
                      </div>

                      <form onSubmit={handleSubmitPrepAnswer} className="space-y-3">
                        <label
                          htmlFor={`prep-answer-${opp.id}`}
                          className="block text-xs font-semibold text-[#0B0B0B]"
                        >
                          Draft your answer (reference real numbers, tradeoffs, or CampusFest deliverables):
                        </label>
                        <textarea
                          id={`prep-answer-${opp.id}`}
                          rows={4}
                          value={prepAnswer}
                          onChange={(e) => setPrepAnswer(e.target.value)}
                          placeholder="Explain how you approached the problem, what you measured or changed, and what tradeoff you managed..."
                          className="w-full px-3 py-2 text-xs bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                        />
                        <button
                          type="submit"
                          disabled={submittingAnswer || !prepAnswer.trim()}
                          className="px-5 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {submittingAnswer ? 'Evaluating answer...' : 'Get interviewer feedback'}
                        </button>
                      </form>
                    </div>
                  )}

                  {prepCritique && (
                    <div className="bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-2.5 text-xs">
                      <p className="font-bold text-sm text-[#0B0B0B]">Interviewer Feedback</p>
                      <p className="text-zinc-800 leading-relaxed">{prepCritique.summary}</p>
                      <div>
                        <p className="font-bold text-emerald-800">What worked:</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-zinc-800">
                          {prepCritique.strengths.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                      <p className="text-zinc-800">
                        <span className="font-bold">Highlight next time:</span>{' '}
                        {prepCritique.missingEvidenceToHighlight}
                      </p>
                      <div className="bg-[#E9FFCF] border border-[#0B0B0B]/25 rounded-lg p-3">
                        <p className="font-bold mb-1">Sharper 3-step structure:</p>
                        <p className="whitespace-pre-line text-zinc-900">
                          {prepCritique.improvedAnswerOutline}
                        </p>
                      </div>
                    </div>
                  )}

                  {prepError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 text-xs text-red-900 bg-red-100 border border-red-300 rounded-xl"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{prepError}</span>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
