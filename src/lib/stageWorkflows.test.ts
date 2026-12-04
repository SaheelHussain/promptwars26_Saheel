import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAREER_STAGES } from './catalog.ts';
import { getStageEvaluationGuidance, getStageWorkflow } from './stageWorkflows.ts';
import type { RoleId } from './types';

const roles: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

test('every career stage and role has a distinct, actionable work-sample workflow', () => {
  const titles = new Set<string>();

  for (const stage of CAREER_STAGES) {
    for (const role of roles) {
      const workflow = getStageWorkflow(stage.id, role);
      titles.add(workflow.experimentTitle);

      assert.equal(workflow.steps.length, 4);
      assert.ok(workflow.steps.every((step) => step.trim().length > 0));
      assert.ok(
        workflow.steps.some((step) =>
          ['work sample', 'challenge', 'experiment', 'simulation'].some((term) =>
            step.includes(term)
          )
        )
      );
      assert.ok(workflow.experimentFocus.length > 0);
      assert.ok(workflow.experimentInstruction.length > 0);
      assert.ok(workflow.successSignal.length > 0);
    }

    assert.ok(getStageEvaluationGuidance(stage.id).includes(stage.label.split(' ')[0]));
  }

  assert.equal(titles.size, CAREER_STAGES.length * roles.length);
});
