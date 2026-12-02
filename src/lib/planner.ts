import { ACTIVITIES, ROLES, SKILL_BY_ID, SKILLS } from './catalog.ts';
import type {
  EvidenceLevel,
  LearningActivity,
  PlanDiff,
  PlanSnapshot,
  RoleId,
  ScheduledActivity,
  SkillEvidenceRecord,
} from './types';

function hasDemonstratedEvidence(record?: SkillEvidenceRecord): boolean {
  if (!record) return false;
  return record.level === 'assessed_in_task' || record.level === 'practised';
}

export function getRequiredSkillsForRole(roleId: RoleId): string[] {
  return SKILLS.filter((s) => s.roles.includes(roleId)).map((s) => s.id);
}

/**
 * Rule 3: Topological ordering by prerequisites, prioritizing core items before stretch electives.
 */
export function orderActivitiesByPrerequisites(activities: LearningActivity[]): LearningActivity[] {
  const byId = new Map(activities.map((a) => [a.id, a]));
  const visited = new Set<string>();
  const ordered: LearningActivity[] = [];

  // Sort core items before stretch items so topological walk visits core path first
  const sortedCandidates = [...activities].sort((a, b) => {
    if (a.isCore !== b.isCore) return a.isCore ? -1 : 1;
    return 0;
  });

  function visit(activity: LearningActivity) {
    if (visited.has(activity.id)) return;
    for (const prereqId of activity.prerequisites) {
      const prereq = byId.get(prereqId);
      if (prereq) visit(prereq);
    }
    visited.add(activity.id);
    ordered.push(activity);
  }

  for (const act of sortedCandidates) {
    visit(act);
  }

  return ordered;
}

/**
 * Adaptive career planner implementing 4 deterministic rules:
 * 1. Select the destination's required skills.
 * 2. Carry forward only evidence relevant to those skills.
 * 3. Order remaining activities by prerequisites.
 * 4. Fit activities into the weekly time budget (reducing hours/week extends weeks or explicitly trims optional scope; never shrinks task hours).
 */
export function buildCareerPlan(params: {
  targetRole: RoleId;
  weeklyHours: number;
  scopeMode: 'full' | 'focused';
  completedActivityIds: string[];
  skillEvidence: Record<string, SkillEvidenceRecord>;
}): PlanSnapshot {
  const safeWeeklyHours = Math.max(1, Math.round(params.weeklyHours));
  const requiredSkillIds = getRequiredSkillsForRole(params.targetRole);

  // Rule 2: Carry forward only evidence relevant to the destination's required skills
  const carriedSkillIds = requiredSkillIds.filter((skillId) =>
    hasDemonstratedEvidence(params.skillEvidence[skillId])
  );

  // Filter activities for target role; in 'focused' scope mode, exclude optional non-core stretch activities
  const roleActivities = ACTIVITIES.filter((a) => {
    if (a.roleId !== params.targetRole) return false;
    if (params.scopeMode === 'focused' && !a.isCore) return false;
    return true;
  });

  // Rule 3: Order by prerequisites
  const orderedActivities = orderActivitiesByPrerequisites(roleActivities);

  // Rule 4: Fit into weekly time budget week-by-week (never shrinking hours required)
  const completedSet = new Set(params.completedActivityIds);
  let cumulativeHours = 0;
  let firstActiveAssigned = false;

  const scheduled: ScheduledActivity[] = orderedActivities.map((act) => {
    const isCompleted = completedSet.has(act.id);
    if (isCompleted) {
      return {
        ...act,
        status: 'completed',
        startWeek: 0,
        endWeek: 0,
        hoursRemaining: 0,
      };
    }

    const startWeek = Math.floor(cumulativeHours / safeWeeklyHours) + 1;
    cumulativeHours += act.estimatedHours;
    const endWeek = Math.max(startWeek, Math.ceil(cumulativeHours / safeWeeklyHours));

    const status = !firstActiveAssigned ? 'active' : 'queued';
    if (!firstActiveAssigned) {
      firstActiveAssigned = true;
    }

    return {
      ...act,
      status,
      startWeek,
      endWeek,
      hoursRemaining: act.estimatedHours,
    };
  });

  const totalHoursRemaining = scheduled.reduce((sum, a) => sum + a.hoursRemaining, 0);
  const totalWeeks = totalHoursRemaining === 0 ? 0 : Math.ceil(totalHoursRemaining / safeWeeklyHours);

  return {
    id: `plan_${params.targetRole}_${safeWeeklyHours}h_${params.scopeMode}_${Date.now()}`,
    targetRole: params.targetRole,
    weeklyHours: safeWeeklyHours,
    scopeMode: params.scopeMode,
    createdAt: new Date().toISOString(),
    totalHoursRemaining,
    totalWeeks,
    activities: scheduled,
    carriedSkillIds,
    requiredSkillIds,
  };
}

/**
 * Computes an explainable diff between an original plan and a revised plan when constraints change.
 */
export function diffPlans(
  original: PlanSnapshot,
  revised: PlanSnapshot,
  skillEvidence: Record<string, SkillEvidenceRecord>
): PlanDiff {
  const originalSkillSet = new Set(original.requiredSkillIds);
  const revisedActivityIds = new Set(revised.activities.map((a) => a.id));

  // Skills carried forward that already have demonstrated evidence
  const carriedForwardSkills = revised.carriedSkillIds.map((skillId) => {
    const def = SKILL_BY_ID[skillId];
    const rec = skillEvidence[skillId];
    return {
      skillId,
      name: def ? def.name : skillId,
      level: (rec?.level ?? 'not_evidenced') as EvidenceLevel,
    };
  });

  // New skills introduced by switching destination (or un-evidenced skills newly emphasized)
  const newSkillsRequired = revised.requiredSkillIds
    .filter((skillId) => !originalSkillSet.has(skillId) && !revised.carriedSkillIds.includes(skillId))
    .map((skillId) => ({
      skillId,
      name: SKILL_BY_ID[skillId]?.name ?? skillId,
    }));

  // Unfinished activities from original plan that leave the active revised plan (remain saved!)
  const savedPausedActivities = original.activities
    .filter((a) => a.status !== 'completed' && !revisedActivityIds.has(a.id))
    .map((a) => ({
      id: a.id,
      title: a.title,
      skillName: SKILL_BY_ID[a.skillId]?.name ?? a.skillId,
      roleId: a.roleId,
    }));

  let scheduleImpact = `${revised.totalWeeks} week${revised.totalWeeks === 1 ? '' : 's'} at ${revised.weeklyHours} hrs/week (${revised.totalHoursRemaining} hrs remaining)`;
  if (original.weeklyHours !== revised.weeklyHours || original.totalWeeks !== revised.totalWeeks) {
    if (revised.totalWeeks > original.totalWeeks) {
      scheduleImpact = `Extended from ${original.totalWeeks} to ${revised.totalWeeks} weeks (${revised.weeklyHours} hrs/week for ${revised.totalHoursRemaining} hrs of work)`;
    } else if (revised.totalWeeks < original.totalWeeks) {
      scheduleImpact = `Compressed from ${original.totalWeeks} to ${revised.totalWeeks} weeks (${revised.weeklyHours} hrs/week for ${revised.totalHoursRemaining} hrs of work)`;
    }
  }

  const explanationLines: string[] = [];

  if (original.targetRole !== revised.targetRole) {
    if (carriedForwardSkills.length > 0) {
      explanationLines.push(
        `Your ${carriedForwardSkills.map((s) => s.name.toLowerCase()).join(' and ')} evidence carries forward.`
      );
    } else {
      explanationLines.push('No prior task evidence overlaps yet, so your new path starts cleanly from the first experiment.');
    }

    if (newSkillsRequired.length > 0) {
      const preview = newSkillsRequired.slice(0, 2).map((s) => s.name).join(' & ');
      const roleLabel = ROLES[revised.targetRole]?.shortTitle ?? 'target';
      explanationLines.push(`${preview} ${newSkillsRequired.length > 2 ? `and related ${roleLabel} skills are` : 'is'} now prioritized.`);
    }

    if (savedPausedActivities.length > 0) {
      const pausedTitle = savedPausedActivities[0].title;
      explanationLines.push(
        `Your unfinished "${pausedTitle}" task${savedPausedActivities.length > 1 ? ` (+${savedPausedActivities.length - 1} more)` : ''} stays saved, but leaves the active plan.`
      );
    }
  }

  if (original.weeklyHours !== revised.weeklyHours) {
    explanationLines.push(
      `Changing weekly availability to ${revised.weeklyHours} hrs/week keeps the ${revised.totalHoursRemaining}-hour workload honest by adjusting the timeline to ${revised.totalWeeks} week${revised.totalWeeks === 1 ? '' : 's'}.`
    );
  }

  if (original.scopeMode !== revised.scopeMode) {
    if (revised.scopeMode === 'focused') {
      explanationLines.push(
        'Focused scope trims optional stretch projects from the active schedule while keeping your core skills intact.'
      );
    } else {
      explanationLines.push(
        'Full path includes stretch validation projects alongside core skill activities.'
      );
    }
  }

  if (explanationLines.length === 0) {
    explanationLines.push('Plan recalculated based on your current evidence and weekly hours.');
  }

  return {
    original,
    revised,
    carriedForwardSkills,
    newSkillsRequired,
    savedPausedActivities,
    scheduleImpact,
    explanationLines,
  };
}
