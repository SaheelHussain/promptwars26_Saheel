import type { EnjoymentChoice, EvidenceLevel, RoleId } from './types';

const ROLE_ORDER: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

interface ExperimentSignal {
  reflection?: { enjoyed: EnjoymentChoice };
}

interface SkillEvidenceSignal {
  level: EvidenceLevel;
}

export function buildCareerClaritySnapshot(
  experiments: Partial<Record<RoleId, ExperimentSignal>>,
  skillEvidence: Record<string, SkillEvidenceSignal>
) {
  const testedRoleIds = ROLE_ORDER.filter((roleId) => Boolean(experiments[roleId]));

  return {
    testedRoleIds,
    nextRoleId: ROLE_ORDER.find((roleId) => !experiments[roleId]) ?? null,
    evidencedSkillCount: Object.values(skillEvidence).filter(
      ({ level }) => level === 'assessed_in_task' || level === 'practised'
    ).length,
    enjoymentSignals: testedRoleIds.map((roleId) => ({
      roleId,
      enjoyed: experiments[roleId]?.reflection?.enjoyed ?? null,
    })),
  };
}
