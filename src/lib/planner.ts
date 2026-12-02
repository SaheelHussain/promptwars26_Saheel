import { ACTIVITIES, ROLES, SKILLS } from "@/data/catalogue";
import {
  CareerPlan,
  LearningActivity,
  PlannedActivity,
  RoleId,
  SkillEvidence,
} from "@/lib/types";

/**
 * Deterministic 4-rule career planner:
 * 1. Select the destination's required skills.
 * 2. Carry forward only evidence relevant to those skills.
 * 3. Order remaining activities by prerequisites.
 * 4. Fit activities into the weekly time budget and explain the changes.
 */
export function buildCareerPlan(params: {
  roleId: RoleId;
  weeklyHours: number;
  evidenceBySkill: Record<string, SkillEvidence>;
  startedActivityIds?: string[];
  previousRoleId?: RoleId | null;
  previousWeeklyHours?: number | null;
}): CareerPlan {
  const {
    roleId,
    weeklyHours,
    evidenceBySkill,
    startedActivityIds = [],
    previousRoleId = null,
    previousWeeklyHours = null,
  } = params;

  const safeWeeklyHours = Math.max(1, Math.min(40, weeklyHours));
  const role = ROLES[roleId];

  // Rule 1: Select destination's required skills
  const requiredSkillIds = role.requiredSkillIds;

  // Rule 2: Carry forward only evidence relevant to those skills
  const carriedForwardSkills: string[] = [];
  const newSkillsRequired: string[] = [];

  for (const skillId of requiredSkillIds) {
    const ev = evidenceBySkill[skillId];
    if (ev && (ev.level === "assessed" || ev.level === "practised")) {
      carriedForwardSkills.push(skillId);
    } else {
      newSkillsRequired.push(skillId);
    }
  }

  // Filter activities relevant to this role (shared + destination role)
  const roleActivities = ACTIVITIES.filter(
    (act) => act.role === "shared" || act.role === roleId
  );

  // Rule 3: Topological sort by prerequisites
  const orderedActivities: LearningActivity[] = [];
  const visited = new Set<string>();

  function visit(act: LearningActivity) {
    if (visited.has(act.id)) return;
    for (const prereqId of act.prerequisites) {
      const prereq = roleActivities.find((a) => a.id === prereqId);
      if (prereq) visit(prereq);
    }
    visited.add(act.id);
    orderedActivities.push(act);
  }
  for (const act of roleActivities) {
    visit(act);
  }

  // Rule 4: Fit activities into weekly time budget (never magically shrinking hours)
  let cumulativeHours = 0;
  const plannedActivities: PlannedActivity[] = orderedActivities.map((act) => {
    const allSkillsDemonstrated = act.skillIds.every((sid) => {
      const ev = evidenceBySkill[sid];
      return ev && ev.level === "assessed";
    });

    if (allSkillsDemonstrated) {
      return {
        ...act,
        status: "completed-via-evidence",
        startWeek: 0,
        endWeek: 0,
        reason: "Satisfied by assessed task evidence — carries forward.",
      };
    }

    const startWeek = Math.floor(cumulativeHours / safeWeeklyHours) + 1;
    cumulativeHours += act.hours;
    const endWeek = Math.ceil(cumulativeHours / safeWeeklyHours);

    return {
      ...act,
      status: "active",
      startWeek,
      endWeek,
      reason: `Scheduled for ${act.hours}h at ${safeWeeklyHours}h/week.`,
    };
  });

  const totalRemainingHours = plannedActivities
    .filter((a) => a.status === "active")
    .reduce((sum, a) => sum + a.hours, 0);

  const estimatedWeeks =
    totalRemainingHours === 0
      ? 0
      : Math.ceil(totalRemainingHours / safeWeeklyHours);

  // Identify any started/unfinished activities from the other role that leave the active plan
  const pausedActivities = ACTIVITIES.filter(
    (act) =>
      act.role !== "shared" &&
      act.role !== roleId &&
      startedActivityIds.includes(act.id)
  );

  // Build human-readable explanations
  const explanations: string[] = [];

  if (carriedForwardSkills.length > 0) {
    const names = carriedForwardSkills
      .map((id) => SKILLS.find((s) => s.id === id)?.name ?? id)
      .slice(0, 3);
    explanations.push(
      `Carries forward ${carriedForwardSkills.length} demonstrated skill${
        carriedForwardSkills.length > 1 ? "s" : ""
      } (${names.join(", ")}).`
    );
  } else {
    explanations.push(
      "No assessed evidence yet — complete an introductory experiment to unlock carry-forward credits."
    );
  }

  if (previousRoleId && previousRoleId !== roleId) {
    const newRoleOnlySkills = newSkillsRequired
      .map((id) => SKILLS.find((s) => s.id === id))
      .filter((s) => s && s.category === roleId)
      .map((s) => s!.name);

    if (newRoleOnlySkills.length > 0) {
      explanations.push(
        `New for ${role.title}: ${newRoleOnlySkills.slice(0, 2).join(" and ")}.`
      );
    }

    if (pausedActivities.length > 0) {
      explanations.push(
        `${pausedActivities
          .map((a) => a.title)
          .join(", ")} stays saved in your history, but leaves the active plan.`
      );
    } else {
      const otherRoleTitle = ROLES[previousRoleId].title;
      explanations.push(
        `Role-specific ${otherRoleTitle} tasks stay saved in your history, but leave the active plan.`
      );
    }
  }

  if (previousWeeklyHours && previousWeeklyHours !== safeWeeklyHours) {
    const prevWeeks =
      totalRemainingHours === 0
        ? 0
        : Math.ceil(totalRemainingHours / Math.max(1, previousWeeklyHours));
    if (safeWeeklyHours < previousWeeklyHours) {
      explanations.push(
        `Reducing study time from ${previousWeeklyHours}h to ${safeWeeklyHours}h/week keeps all ${totalRemainingHours}h of real work and extends the timeline from ${prevWeeks} to ${estimatedWeeks} weeks.`
      );
    } else {
      explanations.push(
        `Increasing study time from ${previousWeeklyHours}h to ${safeWeeklyHours}h/week compresses the ${totalRemainingHours}h workload from ${prevWeeks} to ${estimatedWeeks} weeks.`
      );
    }
  } else {
    explanations.push(
      `At ${safeWeeklyHours}h/week, the ${totalRemainingHours}h remaining plan takes ${estimatedWeeks} week${
        estimatedWeeks === 1 ? "" : "s"
      }.`
    );
  }

  return {
    roleId,
    weeklyHours: safeWeeklyHours,
    totalRemainingHours,
    estimatedWeeks,
    activities: plannedActivities,
    carriedForwardSkills,
    newSkillsRequired,
    pausedActivities,
    explanations,
  };
}

export function getSkillName(skillId: string): string {
  return SKILLS.find((s) => s.id === skillId)?.name ?? skillId;
}
