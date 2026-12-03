import React, { useState } from 'react';
import { Check, Copy, ExternalLink, FolderGit2, Sparkles, AlertCircle } from 'lucide-react';
import { CAREER_STAGES, ROLES, SKILLS } from '../lib/catalog';
import type { RoleId, WorkspaceState } from '../lib/types';
import { EVIDENCE_LEVEL_META, SkillEvidenceDetail } from './SkillEvidenceDrawer';

interface EvidenceProfileViewProps {
  state: WorkspaceState;
  onStartExperiment: (roleId: RoleId) => void;
  onSelfReportSkill: (skillId: string, note: string) => Promise<void>;
  onGenerateIdentity: () => Promise<void>;
  onOpenCareerMap: () => void;
}

type ViewTab = 'identity_showcase' | 'skill_ledger';
type FilterMode = 'all' | RoleId | 'evidenced';

const ALL_ROLES: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

export const EvidenceProfileView: React.FC<EvidenceProfileViewProps> = ({
  state,
  onStartExperiment,
  onSelfReportSkill,
  onGenerateIdentity,
  onOpenCareerMap,
}) => {
  const [tab, setTab] = useState<ViewTab>('identity_showcase');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(SKILLS[0].id);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const filteredSkills = SKILLS.filter((skill) => {
    const rec = state.skillEvidence[skill.id];
    if (filter === 'evidenced') return rec && rec.level !== 'not_evidenced';
    if (filter !== 'all') return skill.roles.includes(filter);
    return true;
  });

  const assessedCount = Object.values(state.skillEvidence).filter(
    (r) => r.level === 'assessed_in_task'
  ).length;
  const practisedCount = Object.values(state.skillEvidence).filter(
    (r) => r.level === 'practised'
  ).length;

  const stageLabel = CAREER_STAGES.find((s) => s.id === state.stage)?.label ?? 'College';

  const handleGenerateNarrative = async () => {
    setGenError(null);
    setGenerating(true);
    try {
      await onGenerateIdentity();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate narrative.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyMarkdown = async () => {
    const narrative = state.identityNarrative;
    const verified = Object.values(state.skillEvidence)
      .filter((s) => s.level === 'assessed_in_task' || s.level === 'practised')
      .map((s) => `- **${SKILLS.find((k) => k.id === s.skillId)?.name ?? s.skillId}**: ${s.headline}`)
      .join('\n');

    const projects = state.showcaseProjects
      .map(
        (p) =>
          `- **${p.title}** (${ROLES[p.roleId].title}): ${p.aiHeadline}${p.artifactUrl ? ` — ${p.artifactUrl}` : ''}`
      )
      .join('\n');

    const md = [
      `# ${ROLES[state.targetRole].title} · ${stageLabel}`,
      narrative ? `**${narrative.headline}**\n\n${narrative.bio}` : '',
      narrative?.proofBullets?.length
        ? `## Proof-of-Work Highlights\n${narrative.proofBullets.map((b) => `- ${b}`).join('\n')}`
        : '',
      projects ? `## Verified Showcase Deliverables\n${projects}` : '',
      verified ? `## Verified Skill Ledger\n${verified}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
            Professional Identity &amp; Showcase · Proof over resume buzzwords
          </p>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-white">
            Your Evidence &amp; Identity
          </h1>
          <p className="text-sm text-zinc-300">
            Turn assessed tasks and verified project deliverables into a shareable, authentic narrative.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border border-white/15 rounded-xl px-4 py-3 bg-[#1A1A1A] shrink-0">
          <div>
            <p className="text-[11px] text-zinc-400">Assessed</p>
            <p className="text-base font-mono font-bold text-[#A0F532] tabular-nums">
              {assessedCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-400">Practised</p>
            <p className="text-base font-mono font-bold text-[#E9FFCF] tabular-nums">
              {practisedCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-400">Showcase</p>
            <p className="text-base font-mono font-bold text-white tabular-nums">
              {state.showcaseProjects.length} built
            </p>
          </div>
        </div>
      </section>

      {/* Primary View Switch: Identity & Showcase vs. Skill Ledger */}
      <div
        role="tablist"
        aria-label="Identity and evidence sections"
        className="inline-flex items-center p-1 bg-[#141414] rounded-xl border border-white/15"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'identity_showcase'}
          onClick={() => setTab('identity_showcase')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'identity_showcase'
              ? 'bg-[#A0F532] text-[#0B0B0B]'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          Professional Identity &amp; Showcase
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'skill_ledger'}
          onClick={() => setTab('skill_ledger')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'skill_ledger'
              ? 'bg-[#A0F532] text-[#0B0B0B]'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          Verifiable Skill Ledger ({SKILLS.length})
        </button>
      </div>

      {tab === 'identity_showcase' ? (
        <div className="space-y-8">
          {/* #6 Professional Identity Narrative Card */}
          <section className="bg-[#E9FFCF] text-[#0B0B0B] border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#5A9414] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0B0B0B]/15 pb-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                  {stageLabel} ·{' '}
                  {state.profile.pathChosen
                    ? `Target: ${ROLES[state.targetRole].title}`
                    : 'Exploring all 4 paths'}
                </p>
                <h2 className="font-display text-2xl uppercase tracking-tight text-[#0B0B0B]">
                  {state.identityNarrative?.headline ||
                    'Evidence-Backed Positioning Statement'}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateNarrative}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#A0F532]" aria-hidden="true" />
                  {generating
                    ? 'Synthesizing...'
                    : state.identityNarrative
                      ? 'Refresh narrative'
                      : 'Generate from verified work'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-white hover:bg-zinc-100 border-2 border-[#0B0B0B] rounded-full transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Markdown profile
                    </>
                  )}
                </button>
              </div>
            </div>

            {genError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 text-xs text-red-900 bg-red-100 border border-red-300 rounded-xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{genError}</span>
              </div>
            )}

            {state.identityNarrative ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Bio for GitHub / LinkedIn / Introductions
                  </p>
                  <p className="text-sm text-[#0B0B0B] leading-relaxed">
                    {state.identityNarrative.bio}
                  </p>
                </div>
                <div className="lg:col-span-6 bg-white border-2 border-[#0B0B0B] rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Evidence-Cited Proof Bullets
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#0B0B0B] font-medium list-disc pl-4">
                    {state.identityNarrative.proofBullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#0B0B0B]/80">
                Click <strong>Generate from verified work</strong> to synthesize your actual assessed calculations, experiments, and project artifacts into a grounded bio and portfolio bullets—with zero fabricated claims.
              </p>
            )}
          </section>

          {/* #4 Build & Showcase Gallery */}
          <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Build &amp; Showcase Gallery</h2>
                <p className="text-xs text-zinc-400">
                  Real deliverables submitted from your Career Map and reviewed against their project rubric.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCareerMap}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full transition-colors cursor-pointer"
              >
                <FolderGit2 className="w-3.5 h-3.5" aria-hidden="true" />
                Submit a project in Career Map
              </button>
            </div>

            {state.showcaseProjects.length === 0 ? (
              <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-white">No showcase deliverables submitted yet</p>
                <p className="text-xs text-zinc-400 max-w-lg mx-auto">
                  Open your Career Map and click <strong>Submit project</strong> on any deliverable (such as the 1-Page Stakeholder Brief, Mobile Form Redesign, or API Refactor) to attach real proof of work here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.showcaseProjects.map((proj) => (
                  <article
                    key={proj.id}
                    className="bg-[#1A1A1A] border border-white/15 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#A0F532]">
                          {ROLES[proj.roleId].title} · Verified Artifact
                        </p>
                        <h3 className="text-base font-bold text-white">{proj.title}</h3>
                      </div>
                      {proj.artifactUrl && (
                        <a
                          href={proj.artifactUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#A0F532] hover:underline shrink-0"
                        >
                          Link
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <p className="text-sm font-medium text-white">{proj.aiHeadline}</p>
                    <p className="text-xs text-zinc-300 leading-relaxed">{proj.aiFeedback}</p>
                    {proj.strengths.length > 0 && (
                      <ul className="text-xs text-zinc-300 list-disc pl-4 space-y-0.5">
                        {proj.strengths.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    )}
                    <p className="text-[11px] text-zinc-400 pt-2 border-t border-white/10">
                      <span className="text-[#A0F532] font-semibold">Next upgrade:</span>{' '}
                      {proj.nextImprovement}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* 4-Role Performance vs. Enjoyment Comparison */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ALL_ROLES.map((roleId) => {
              const exp = state.experiments[roleId];
              return (
                <div
                  key={roleId}
                  className="bg-[#141414] border border-white/15 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-white">{ROLES[roleId].title} Signal</h2>
                    <span className="text-xs text-zinc-400">
                      {exp ? 'Completed' : 'Not tested yet'}
                    </span>
                  </div>

                  {exp ? (
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-3 space-y-1">
                        <p className="text-zinc-400">Performance</p>
                        <p className="font-semibold text-white">
                          {exp.deterministicResult
                            ? `${exp.deterministicResult.passedCount}/${exp.deterministicResult.totalCount} verified`
                            : `${exp.assessedSkills.length} criteria assessed`}
                        </p>
                      </div>
                      <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-3 space-y-1">
                        <p className="text-zinc-400">Enjoyment</p>
                        <p className="font-semibold text-[#A0F532] capitalize">
                          {exp.reflection ? exp.reflection.enjoyed : 'Not reflected'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-[#1A1A1A] border border-white/10 rounded-xl p-3">
                      <span className="text-xs text-zinc-300">
                        Run the {ROLES[roleId].experimentDuration} task to record signal.
                      </span>
                      <button
                        type="button"
                        onClick={() => onStartExperiment(roleId)}
                        className="text-xs font-bold text-[#A0F532] hover:underline cursor-pointer whitespace-nowrap ml-2"
                      >
                        Try now
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      ) : (
        /* Skill Ledger Tab */
        <section className="space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#141414] rounded-xl border border-white/15">
            {(
              [
                { id: 'all', label: `All ${SKILLS.length} Skills` },
                { id: 'data_analyst', label: 'Data Analyst' },
                { id: 'ux_designer', label: 'UX Designer' },
                { id: 'software_engineer', label: 'Software Eng' },
                { id: 'product_manager', label: 'Product Mgr' },
                { id: 'evidenced', label: 'With Evidence' },
              ] as { id: FilterMode; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  filter === item.id
                    ? 'bg-[#A0F532] text-[#0B0B0B]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-[#141414] border border-white/15 rounded-2xl divide-y divide-white/10 overflow-hidden">
              {filteredSkills.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">No evidenced skills yet</p>
                  <p className="text-xs text-zinc-400">
                    Complete any career experiment or showcase deliverable to attach verified work.
                  </p>
                </div>
              ) : (
                filteredSkills.map((skill) => {
                  const rec = state.skillEvidence[skill.id];
                  const meta = EVIDENCE_LEVEL_META[rec?.level ?? 'not_evidenced'];
                  const active = selectedSkillId === skill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => setSelectedSkillId(skill.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer space-y-1.5 ${
                        active ? 'bg-[#1F1F1F]' : 'hover:bg-[#1A1A1A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{skill.name}</span>
                        <span
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border shrink-0 ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 line-clamp-2">{rec?.headline}</p>
                      <p className="text-[11px] text-zinc-500">
                        Next gap: {rec?.nextGap ?? skill.defaultNextGap}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-7">
              {state.skillEvidence[selectedSkillId] && (
                <SkillEvidenceDetail
                  skillId={selectedSkillId}
                  record={state.skillEvidence[selectedSkillId]}
                  onStartExperiment={onStartExperiment}
                  onSelfReport={onSelfReportSkill}
                />
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
