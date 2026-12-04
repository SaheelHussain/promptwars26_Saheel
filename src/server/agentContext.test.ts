import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ExperimentAssessment, WorkspaceState } from '../lib/types.ts';
import {
  formatExperimentAnswerContext,
  sanitizeAgentConversationHistory,
} from './agentContext.ts';

function analystAssessment(explanation: string): ExperimentAssessment {
  return {
    roleId: 'data_analyst',
    stage: 'college',
    submittedAt: '2026-12-04T00:00:00.000Z',
    rawInput: {
      largestDropoffStage: 'Account gate to dietary form',
      largestDropoffPercent: '58%',
      overallConversionPercent: '14.25%',
      mobileConversionPercent: '9%',
      explanation,
    },
    aiSummary: 'A role-specific review.',
    rubricFeedback: [
      {
        criterion: 'Interpretation',
        evidence_quote: explanation.slice(0, 20),
        feedback: 'Feedback tied to this answer.',
        next_action: 'Check the mobile conversion rate.',
      },
    ],
    assessedSkills: [],
  };
}

test('career agent experiment context changes with submitted answers and includes review evidence', () => {
  const firstExperiments: WorkspaceState['experiments'] = {
    data_analyst: analystAssessment('Mobile signups fall at the account gate.'),
  };
  const secondExperiments: WorkspaceState['experiments'] = {
    data_analyst: analystAssessment('Instagram is the only problem to fix.'),
  };
  const first = formatExperimentAnswerContext(firstExperiments);
  const second = formatExperimentAnswerContext(secondExperiments);

  assert.notEqual(first, second);
  assert.match(first, /Mobile signups fall at the account gate/);
  assert.match(first, /Feedback tied to this answer/);
  assert.match(second, /Instagram is the only problem to fix/);
});

test('career agent context includes answers from every experiment role', () => {
  const experiments: WorkspaceState['experiments'] = {
    ux_designer: {
      ...analystAssessment('ignored'),
      roleId: 'ux_designer',
      rawInput: {
        topIssues: ['forced_sso'],
        prioritizedChange: 'Move sign-in after the RSVP',
        usabilityReasoning: 'Students leave at the forced SSO step',
        tradeoffAnalysis: 'We need email verification later',
      },
    },
    software_engineer: {
      ...analystAssessment('ignored'),
      roleId: 'software_engineer',
      rawInput: {
        selectedRootCauses: ['state_wiped'],
        apiFixPlan: 'Return field-level validation errors',
        statePreservationFix: 'Keep the typed RSVP on retry',
        tradeoffAnalysis: 'Persist drafts only on this device',
      },
    },
    product_manager: {
      ...analystAssessment('ignored'),
      roleId: 'product_manager',
      rawInput: {
        selectedInitiatives: ['trim_to_3_fields'],
        sprintDecision: 'Ship the smaller form this week',
        successMetric: 'Measure mobile RSVP completion',
        guardrailAndTradeoff: 'Track invalid email rate',
      },
    },
  };
  const context = formatExperimentAnswerContext(experiments);

  assert.match(context, /Move sign-in after the RSVP/);
  assert.match(context, /Keep the typed RSVP on retry/);
  assert.match(context, /Ship the smaller form this week/);
});

test('conversation history keeps only recent valid turns and bounds their length', () => {
  const history = sanitizeAgentConversationHistory([
    ...Array.from({ length: 10 }, (_, index) => ({
      role: index % 2 === 0 ? 'user' : 'agent',
      text: `Turn ${index}`,
    })),
    { role: 'system', text: 'not a supported turn' },
    { role: 'user', text: '   ' },
    { role: 'user', text: 'x'.repeat(1400) },
  ]);

  assert.equal(history.length, 8);
  assert.equal(history[0].text, 'Turn 3');
  assert.equal(history[history.length - 1].text.length, 1200);
});
