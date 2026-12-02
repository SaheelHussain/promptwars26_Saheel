import React, { useState } from 'react';
import { ExternalLink, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { OPPORTUNITIES, ROLES, SKILL_BY_ID } from '../lib/catalog';
import type { RoleId, SkillEvidenceRecord } from '../lib/types';

interface OpportunitiesViewProps {
  targetRole: RoleId;
  skillEvidence: Record<string, SkillEvidenceRecord>;
  onOpenCareerMapForRole: (roleId: RoleId) => Promise<void>;
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  targetRole,
  skillEvidence,
  onOpenCareerMapForRole,
}) => {
  const [roleFilter, setRoleFilter] = useState<'all' | RoleId>('all');

  const items = OPPORTUNITIES.filter((o) => roleFilter === 'all' || o.roleId === roleFilter);

  return (
    <div className="space-y-8">
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
            Curated opportunities · Demo listings &amp; verified external resources
          </p>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-white">
            Matched to Your Evidence
          </h1>
          <p className="text-sm text-zinc-300">
            Requirements are checked directly against what you have demonstrated — clearly showing remaining gaps rather than inflated match scores.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter opportunities by role"
          className="inline-flex items-center p-1 bg-[#1A1A1A] rounded-xl border border-white/15 self-start sm:self-center shrink-0"
        >
          {(['all', 'data_analyst', 'ux_designer'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={roleFilter === tab}
              onClick={() => setRoleFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                roleFilter === tab
                  ? 'bg-[#A0F532] text-[#0B0B0B]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {tab === 'all' ? 'All Roles' : ROLES[tab].title}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5">
        {items.map((opp) => {
          const matchedSkills = opp.requiredSkillIds.filter((id) => {
            const level = skillEvidence[id]?.level;
            return level === 'assessed_in_task' || level === 'practised';
          });
          const gapSkills = opp.requiredSkillIds.filter((id) => !matchedSkills.includes(id));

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
                        <span className="text-[#A0F532] font-semibold">Matches active destination</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-white">{opp.title}</h2>
                  <p className="text-xs text-zinc-400">{opp.organization}</p>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${opp.listingType === 'Demo Listing' ? 'Preview' : 'Open'} ${opp.title} (opens in a new tab)`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full transition-colors"
                  >
                    {opp.listingType === 'Demo Listing' ? 'Preview reference' : 'Open resource'}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <p className="text-[11px] text-zinc-500">Link checked: {opp.linkCheckedAt}</p>
                </div>
              </div>

              <p className="text-sm text-zinc-300">{opp.summary}</p>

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
                          {skillEvidence[id]?.level === 'self_reported' ? ' (Self-reported only)' : ''}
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
            </article>
          );
        })}
      </div>
    </div>
  );
};
