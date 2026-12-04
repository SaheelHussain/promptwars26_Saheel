import {
  PM_INITIATIVES,
  SWE_SCENARIO_ISSUES,
  UX_FRICTION_POINTS,
} from '../lib/catalog.ts';
import type {
  AgentConversationMessage,
  ExperimentAssessment,
  WorkspaceState,
} from '../lib/types.ts';

const MAX_HISTORY_MESSAGES = 8;
const MAX_HISTORY_MESSAGE_LENGTH = 1200;
const MAX_ANSWER_LENGTH = 500;
const MAX_ROLE_FEEDBACK_LENGTH = 1600;
const MAX_EXPERIMENT_CONTEXT_LENGTH = 9000;

function compact(value: string, limit = MAX_ANSWER_LENGTH): string {
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized.length > limit
    ? `${normalized.slice(0, limit - 1).trimEnd()}…`
    : normalized;
}

function selectedLabels(ids: string[], choices: { id: string; label: string }[]): string {
  const labels = ids.map((id) => choices.find((choice) => choice.id === id)?.label ?? id);
  return labels.join(', ') || '(none selected)';
}

function formatAnswers(assessment: ExperimentAssessment): string[] {
  const input = assessment.rawInput;

  if ('largestDropoffStage' in input) {
    return [
      `Largest drop-off: ${input.largestDropoffStage} (${input.largestDropoffPercent})`,
      `Overall conversion: ${input.overallConversionPercent}; mobile conversion: ${input.mobileConversionPercent}`,
      `Explanation: ${input.explanation}`,
    ].map((line) => compact(line));
  }

  if ('topIssues' in input) {
    return [
      `Selected issues: ${selectedLabels(input.topIssues, UX_FRICTION_POINTS)}`,
      `Prioritized change: ${input.prioritizedChange}`,
      `Usability reasoning: ${input.usabilityReasoning}`,
      `Tradeoff: ${input.tradeoffAnalysis}`,
    ].map((line) => compact(line));
  }

  if ('selectedRootCauses' in input) {
    return [
      `Selected root causes: ${selectedLabels(input.selectedRootCauses, SWE_SCENARIO_ISSUES)}`,
      `API fix: ${input.apiFixPlan}`,
      `State preservation: ${input.statePreservationFix}`,
      `Tradeoff: ${input.tradeoffAnalysis}`,
    ].map((line) => compact(line));
  }

  return [
    `Selected initiatives: ${selectedLabels(input.selectedInitiatives, PM_INITIATIVES)}`,
    `Sprint decision: ${input.sprintDecision}`,
    `Success metric: ${input.successMetric}`,
    `Guardrail and tradeoff: ${input.guardrailAndTradeoff}`,
  ].map((line) => compact(line));
}

export function sanitizeAgentConversationHistory(raw: unknown): AgentConversationMessage[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(
      (item): item is { role: 'user' | 'agent'; text: string } =>
        typeof item === 'object' &&
        item !== null &&
        ((item as Record<string, unknown>).role === 'user' ||
          (item as Record<string, unknown>).role === 'agent') &&
        typeof (item as Record<string, unknown>).text === 'string'
    )
    .filter((item) => item.text.trim().length > 0)
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => ({
      role: item.role,
      text: compact(item.text, MAX_HISTORY_MESSAGE_LENGTH),
    }));
}

export function formatExperimentAnswerContext(
  experiments: WorkspaceState['experiments']
): string {
  const sections = (Object.keys(experiments) as Array<keyof typeof experiments>)
    .map((roleId) => {
      const assessment = experiments[roleId];
      if (!assessment) return null;

      const feedback = assessment.rubricFeedback
        .map(
          (item) =>
            `${item.criterion}: answer evidence "${compact(item.evidence_quote, 120)}"; ${compact(item.feedback, 220)} Next: ${compact(item.next_action, 160)}`
        )
        .join('\n');
      const section = [
        `${roleId} experiment (stage: ${assessment.stage ?? 'not recorded'}):`,
        ...formatAnswers(assessment).map((answer) => `- ${answer}`),
        `Reviewer summary: ${compact(assessment.aiSummary, MAX_ROLE_FEEDBACK_LENGTH)}`,
        feedback ? `Answer-specific feedback:\n${compact(feedback, MAX_ROLE_FEEDBACK_LENGTH)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      return section;
    })
    .filter((section): section is string => Boolean(section));

  return compact(sections.join('\n\n'), MAX_EXPERIMENT_CONTEXT_LENGTH);
}
