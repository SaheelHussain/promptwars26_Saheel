import React, { useState } from 'react';
import { ROLES, SKILLS } from '../lib/catalog';
import type { RoleId, WorkspaceState } from '../lib/types';
import { EVIDENCE_LEVEL_META, SkillEvidenceDetail } from './SkillEvidenceDrawer';

interface EvidenceProfileViewProps {
  state: WorkspaceState;
  onStartExperiment: (roleId: RoleId) => void;
  onSelfReportSkill: (skillId: string, note: string) => Promise<void>;
}

type FilterMode = 'all' | 'data_analyst' | 'ux_designer' | 'evidenced';

export const EvidenceProfileView: React.FC<EvidenceProfileViewProps> = ({
  state,
  onStartExperiment,
  onSelfReportSkill,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(SKILLS[0].id);

  const filteredSkills = SKILLS.filter((skill) => {
    const rec = state.skillEvidence[skill.id];
    if (filter === 'data_analyst') return skill.roles.includes('data_analyst');
    if (filter === 'ux_designer') return skill.roles.includes('ux_designer');
    if (filter === 'evidenced') return rec && rec.level !== 'not_evidenced';
    return true;
  });

  const assessedCount = Object.values(state.skillEvidence).filter(
    (r) => r.level === 'assessed_in_task'
  ).length;
  const practisedCount = Object.values(state.skillEvidence).filter(
    (r) => r.level === 'practised'
  ).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-[#141414] border border-white/15 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
            Verifiable skill ledger · Every claim opens the actual work behind it
          </p>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-white">
            Evidence Profile
          </h1>
          <p className="text-sm text-zinc-300">
            FORK separates verified task assessments from practice, self-reported familiarity, and personal enjoyment.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border border-white/15 rounded-xl px-4 py-3 bg-[#1A1A1A] shrink-0">
          <div>
            <p className="text-[11px] text-zinc-400">Assessed in task</p>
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
            <p className="text-[11px] text-zinc-400">Total tracked</p>
            <p className="text-base font-mono font-bold text-white tabular-nums">
              {SKILLS.length} skills
            </p>
          </div>
        </div>
      </section>

      {/* Performance vs. Interest Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(['data_analyst', 'ux_designer'] as RoleId[]).map((roleId) => {
          const exp = state.experiments[roleId];
          return (
            <div key={roleId} className="bg-[#141414] border border-white/15 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">{ROLES[roleId].title} Signal</h2>
                <span className="text-xs text-zinc-400">
                  {exp ? 'Experiment completed' : 'Not tested yet'}
                </span>
              </div>

              {exp ? (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-3 space-y-1">
                    <p className="text-zinc-400">Performance</p>
                    <p className="font-semibold text-white">
                      {exp.deterministicResult
                        ? `${exp.deterministicResult.passedCount}/${exp.deterministicResult.totalCount} calculations verified`
                        : `${exp.assessedSkills.length} rubric criteria assessed`}
                    </p>
                  </div>
                  <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-3 space-y-1">
                    <p className="text-zinc-400">Enjoyment</p>
                    <p className="font-semibold text-[#A0F532] capitalize">
                      {exp.reflection ? exp.reflection.enjoyed : 'Not reflected yet'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[#1A1A1A] border border-white/10 rounded-xl p-3">
                  <span className="text-xs text-zinc-300">
                    Run the {ROLES[roleId].experimentDuration} test drive to record real evidence.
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

      {/* Filter Bar + Master-Detail Skill Evidence */}
      <section className="space-y-4">
        <div className="inline-flex items-center p-1 bg-[#141414] rounded-xl border border-white/15">
          {(
            [
              { id: 'all', label: 'All 10 Skills' },
              { id: 'data_analyst', label: 'Data Analyst' },
              { id: 'ux_designer', label: 'UX Designer' },
              { id: 'evidenced', label: 'With Evidence' },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#A0F532] text-[#0B0B0B]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Skill Claim List */}
          <div className="lg:col-span-5 bg-[#141414] border border-white/15 rounded-2xl divide-y divide-white/10 overflow-hidden">
            {filteredSkills.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-white">No evidenced skills yet</p>
                <p className="text-xs text-zinc-400">
                  Complete either career experiment to attach real calculations or design audits.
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

          {/* Right: Supporting Work Detail */}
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
    </div>
  );
};
