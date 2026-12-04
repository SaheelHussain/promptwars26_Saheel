import { ROLES } from './catalog.ts';
import type { CareerStage, RoleId } from './types';

const STAGE_WORKFLOWS: Record<
  CareerStage,
  {
    experimentLabel: string;
    goal: string;
    experimentInstruction: string;
    successSignal: string;
    evaluationGuidance: string;
    steps: [string, string, string, string];
  }
> = {
  class_10: {
    experimentLabel: 'Curiosity work sample',
    goal: 'Explore what this kind of work feels like before choosing a subject or career direction.',
    experimentInstruction:
      'Use the guided prompts and sample evidence. Focus on what you notice and why; you do not need professional terminology.',
    successSignal:
      'You can explain one thing you noticed, one thing you enjoyed, and one question you still have.',
    evaluationGuidance:
      'Class 10: prioritize clear observations, basic reasoning, and curiosity. Explain unfamiliar terms simply. Do not expect professional jargon, advanced tools, or polished portfolio work.',
    steps: [
      'Read the short scenario and identify who needs help.',
      'Try the {{role}} work sample using the guided prompts; focus on your reasoning, not speed.',
      'Save one observation and reflect on which part felt interesting or difficult.',
      'Try a second role before making a longer-term choice.',
    ],
  },
  intermediate: {
    experimentLabel: 'Career-fit challenge',
    goal: 'Compare real role tasks and connect your interests to subjects and skills worth exploring next.',
    experimentInstruction:
      'Support your choices with evidence from the scenario, then name one assumption you would check.',
    successSignal:
      'You can compare two role experiments and name a skill or subject you want to explore further.',
    evaluationGuidance:
      'Intermediate (Classes 11–12): assess sound fundamentals, evidence-based explanations, and willingness to check assumptions. Do not require industry experience or advanced implementation detail.',
    steps: [
      'Choose a role connected to a subject or problem you already care about.',
      'Complete the {{role}} challenge and support your answer with evidence from the scenario.',
      'Try a related foundation activity in the Career Map and note what you learned.',
      'Compare this result with another role before narrowing your study direction.',
    ],
  },
  college: {
    experimentLabel: 'Applied role simulation',
    goal: 'Validate a target role through applied work, then turn feedback into practical evidence.',
    experimentInstruction:
      'Use the scenario evidence to make a practical recommendation, explain your tradeoffs, and choose a measurable next step.',
    successSignal:
      'You can explain your decisions, identify a skill gap, and complete a related practice activity.',
    evaluationGuidance:
      'College: use the current applied-work standard. Expect accurate reasoning, relevant evidence, clear tradeoffs, and a practical next action; give credit for sound work without requiring workplace experience.',
    steps: [
      'Select a target role and complete the {{role}} applied experiment.',
      'Review rubric feedback and choose the highest-impact skill gap.',
      'Complete the next prerequisite practice activity in your Career Map.',
      'Turn a project activity into a portfolio artifact and ask for feedback.',
    ],
  },
  internship: {
    experimentLabel: 'Internship readiness sprint',
    goal: 'Close role-specific gaps and produce clear proof that you can contribute in an internship.',
    experimentInstruction:
      'Treat this as a work sample: justify your approach, explain how you would validate it, and identify a portfolio-ready deliverable.',
    successSignal:
      'You have a role-relevant artifact, can defend key decisions, and know the next gap to close.',
    evaluationGuidance:
      'Internship Ready: expect specific evidence, execution-ready detail, realistic constraints, and meaningful validation (for example tests, usability checks, or metric guardrails). Keep feedback actionable and do not confuse polish with correctness.',
    steps: [
      'Compare your evidence profile with the skills expected in your target role.',
      'Complete the {{role}} readiness challenge and address feedback on your weakest skill.',
      'Finish a role-relevant project and document your decisions and results.',
      'Use your evidence to prepare an interview story and target suitable opportunities.',
    ],
  },
  dream_job: {
    experimentLabel: 'Target-role readiness simulation',
    goal: 'Build a defensible, role-specific case for a target job and prepare to explain your impact.',
    experimentInstruction:
      'Defend your recommendation as if to a hiring panel: explain impact, risks, alternatives, and the next action.',
    successSignal:
      'You can present verified work, defend tradeoffs, and identify a concrete interview or application next step.',
    evaluationGuidance:
      'Dream Job Launch: assess role-ready judgment, quantified or testable impact, risks and tradeoffs, and a defensible rollout or recommendation. Give precise feedback on gaps without inventing evidence.',
    steps: [
      'Pick a target job and identify the capabilities its description asks you to demonstrate.',
      'Complete the {{role}} simulation as if explaining your decisions to a hiring panel.',
      'Strengthen the closest matching portfolio artifact with evidence, outcomes, and tradeoffs.',
      'Practise defending that work, then take a focused interview or application step.',
    ],
  },
};

const ROLE_EXPERIMENT_FOCUS: Record<RoleId, string> = {
  data_analyst:
    'Use funnel evidence to explain where registrations fail and recommend the next data check.',
  ux_designer:
    'Find the highest-impact user friction and prioritize a usable, accessible improvement.',
  software_engineer:
    'Trace the API and form-state failures, then propose a safe, retry-ready fix.',
  product_manager:
    'Prioritize a realistic launch plan and define success and quality guardrail metrics.',
};

export interface StageWorkflow {
  stage: CareerStage;
  stageTitle: string;
  experimentTitle: string;
  goal: string;
  experimentInstruction: string;
  experimentFocus: string;
  successSignal: string;
  evaluationGuidance: string;
  steps: string[];
}

export function getStageWorkflow(stage: CareerStage, role: RoleId): StageWorkflow {
  const stageWorkflow = STAGE_WORKFLOWS[stage];
  const roleTitle = ROLES[role].title;

  return {
    stage,
    stageTitle: `${stageWorkflow.experimentLabel} · ${roleTitle}`,
    experimentTitle: `${stageWorkflow.experimentLabel}: ${roleTitle}`,
    goal: stageWorkflow.goal,
    experimentInstruction: stageWorkflow.experimentInstruction,
    experimentFocus: ROLE_EXPERIMENT_FOCUS[role],
    successSignal: stageWorkflow.successSignal,
    evaluationGuidance: stageWorkflow.evaluationGuidance,
    steps: stageWorkflow.steps.map((step) => step.replaceAll('{{role}}', roleTitle)),
  };
}

export function getStageEvaluationGuidance(stage: CareerStage): string {
  return STAGE_WORKFLOWS[stage].evaluationGuidance;
}
