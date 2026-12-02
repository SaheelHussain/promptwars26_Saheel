import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCareerPlan, diffPlans } from './planner';
import type { SkillEvidenceRecord } from './types';

test('reducing weekly hours extends schedule duration without shrinking total hours', () => {
  const baseline = buildCareerPlan({
    targetRole: 'data_analyst',
    weeklyHours: 6,
    scopeMode: 'full',
    completedActivityIds: ['da_experiment_funnel'],
    skillEvidence: {},
  });

  const constrained = buildCareerPlan({
    targetRole: 'data_analyst',
    weeklyHours: 3,
    scopeMode: 'full',
    completedActivityIds: ['da_experiment_funnel'],
    skillEvidence: {},
  });

  // Total work hours remaining must remain identical when only weekly hours change
  assert.equal(constrained.totalHoursRemaining, baseline.totalHoursRemaining);
  assert.ok(constrained.totalHoursRemaining > 0);
  // Weeks must strictly increase (extend) when weekly hours drop from 6 to 3
  assert.ok(constrained.totalWeeks > baseline.totalWeeks);
  assert.equal(constrained.totalWeeks, Math.ceil(constrained.totalHoursRemaining / 3));
});

test('pivoting from Data Analyst to UX Designer carries forward transferable evidence and saves unfinished SQL task', () => {
  const evidence: Record<string, SkillEvidenceRecord> = {
    problem_framing: {
      skillId: 'problem_framing',
      level: 'assessed_in_task',
      headline: 'Framed registration bottleneck around mobile SSO friction',
      evidenceNote: 'Demonstrated in Data Analyst experiment',
      nextGap: 'Quantifying expected uplift',
    },
    funnel_calculation: {
      skillId: 'funnel_calculation',
      level: 'assessed_in_task',
      headline: 'Correctly computed 58.0% drop-off and 14.25% overall conversion',
      evidenceNote: 'Verified numerically',
      nextGap: 'Cohort segmentation',
    },
  };

  const dataPlan = buildCareerPlan({
    targetRole: 'data_analyst',
    weeklyHours: 6,
    scopeMode: 'full',
    completedActivityIds: ['da_experiment_funnel'],
    skillEvidence: evidence,
  });

  const uxPlan = buildCareerPlan({
    targetRole: 'ux_designer',
    weeklyHours: 6,
    scopeMode: 'full',
    completedActivityIds: ['da_experiment_funnel'],
    skillEvidence: evidence,
  });

  const diff = diffPlans(dataPlan, uxPlan, evidence);

  // Only problem_framing transfers to UX Designer; funnel_calculation does not
  assert.deepEqual(
    diff.carriedForwardSkills.map((s) => s.skillId),
    ['problem_framing']
  );

  // interface_evaluation is newly required on UX path
  assert.ok(diff.newSkillsRequired.some((s) => s.skillId === 'interface_evaluation'));

  // Unfinished SQL activity stays saved out of active plan
  assert.ok(diff.savedPausedActivities.some((a) => a.id === 'da_sql_cohort'));
});

test('orders activities respecting prerequisites before dependents', () => {
  const plan = buildCareerPlan({
    targetRole: 'ux_designer',
    weeklyHours: 4,
    scopeMode: 'full',
    completedActivityIds: [],
    skillEvidence: {},
  });

  const indexOf = (id: string) => plan.activities.findIndex((a) => a.id === id);
  assert.ok(indexOf('ux_experiment_audit') < indexOf('ux_flow_restructure'));
  assert.ok(indexOf('ux_flow_restructure') < indexOf('ux_mobile_wireframe'));
  assert.ok(indexOf('ux_mobile_wireframe') < indexOf('ux_peer_test'));
});
