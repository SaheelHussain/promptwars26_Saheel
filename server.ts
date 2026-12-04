import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { randomUUID } from 'crypto';
import { evaluateAnalystNumbers } from './src/lib/analystCheck.ts';
import { ACTIVITIES, OPPORTUNITIES, SKILL_BY_ID } from './src/lib/catalog.ts';
import { buildCareerPlan, diffPlans } from './src/lib/planner.ts';
import { AiServiceBusyError } from './src/server/aiResilience.ts';
import { sanitizeAgentConversationHistory } from './src/server/agentContext.ts';
import type {
  AnalystSubmissionInput,
  CareerStage,
  DiscoverProfile,
  ExperimentAssessment,
  PmSubmissionInput,
  ReflectionInput,
  RoleId,
  ShowcaseProject,
  SweSubmissionInput,
  UxSubmissionInput,
  WorkspaceState,
} from './src/lib/types.ts';
import {
  evaluateAnalystSubmissionWithAI,
  evaluatePmSubmissionWithAI,
  evaluateSelectionAnswerWithAI,
  evaluateShowcaseProjectWithAI,
  evaluateSweSubmissionWithAI,
  evaluateUxSubmissionWithAI,
  generateDiscoverReasons,
  generateIdentityNarrativeWithAI,
  generateSelectionQuestionWithAI,
  runCareerAgentWithAI,
} from './src/server/ai.ts';
import {
  hasWorkspaceState,
  loadWorkspaceState,
  normalizeWorkspaceState,
  resetWorkspaceState,
  saveWorkspaceState,
} from './src/server/store.ts';
import {
  AuthError,
  PERSONA_PRESETS,
  type IssuedAuthSession,
  extractBearerToken,
  loginEmailAccount,
  loginPersonaAccount,
  registerEmailAccount,
  verifySessionToken,
} from './src/server/auth.ts';

dotenv.config({ quiet: true });

function sendAiError(
  res: express.Response,
  context: string,
  err: unknown,
  fallbackMessage: string
) {
  const message = err instanceof Error ? err.message : fallbackMessage;
  if (err instanceof AiServiceBusyError) {
    console.error(`${context} error after Gemini retries:`, err.providerError);
    res.setHeader('Retry-After', '2');
    res.status(503).json({ error: message });
    return;
  }
  if (message.includes('GEMINI_API_KEY is not configured')) {
    res.status(503).json({ error: message });
    return;
  }
  console.error(`${context} error:`, err);
  res.status(502).json({ error: message });
}

const VALID_ROLES: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

const VALID_STAGES: CareerStage[] = [
  'class_10',
  'intermediate',
  'college',
  'internship',
  'dream_job',
];

function isValidRole(role: unknown): role is RoleId {
  return typeof role === 'string' && VALID_ROLES.includes(role as RoleId);
}

function isValidStage(stage: unknown): stage is CareerStage {
  return typeof stage === 'string' && VALID_STAGES.includes(stage as CareerStage);
}

function hasNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export const app = express();
app.use(express.json({ limit: '1mb' }));

function getSessionCookie(req: express.Request): string | null {
  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('fork_session='));
  return cookie ? cookie.slice('fork_session='.length) : null;
}

function setSessionCookie(res: express.Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `fork_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=315360000${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
  );
}

function clearSessionCookie(): string {
  return `fork_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

function sendAuthSession(res: express.Response, session: IssuedAuthSession): void {
  setSessionCookie(res, session.token);
  res.json({ account: session.account, workspace: session.workspace });
}

function getWorkspaceId(req: express.Request, res: express.Response): string {
  if (typeof res.locals.workspaceId === 'string') {
    return res.locals.workspaceId;
  }

  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('fork_workspace='))
    ?.slice('fork_workspace='.length);

  const workspaceId =
    cookie && /^[a-zA-Z0-9_-]{16,128}$/.test(cookie) ? cookie : randomUUID();

  if (workspaceId !== cookie) {
    res.setHeader(
      'Set-Cookie',
      `fork_workspace=${workspaceId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
    );
  }
  res.locals.workspaceId = workspaceId;
  return workspaceId;
}

app.use('/api', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');

  if (req.path.startsWith('/auth/') && req.path !== '/auth/session') {
    next();
    return;
  }

  const sessionCookie = getSessionCookie(req);
  if (req.headers.authorization || sessionCookie) {
    const token = req.headers.authorization
      ? extractBearerToken(req.headers.authorization)
      : sessionCookie;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      if (!req.headers.authorization && sessionCookie) {
        res.setHeader('Set-Cookie', clearSessionCookie());
      }
      res.status(401).json({ error: 'Your session expired. Please sign in again.' });
      return;
    }
    res.locals.workspaceId = session.workspaceId;
    res.locals.authSession = session;
  }

  if (
    req.method === 'POST' &&
    req.body &&
    typeof req.body === 'object' &&
    !Array.isArray(req.body) &&
    '_workspaceState' in req.body
  ) {
    const incomingWs = (req.body as Record<string, unknown>)._workspaceState as
      | Partial<WorkspaceState>
      | undefined;
    delete (req.body as Record<string, unknown>)._workspaceState;

    if (
      incomingWs &&
      typeof incomingWs === 'object' &&
      req.path !== '/reset' &&
      req.path !== '/workspace/hydrate' &&
      !req.path.startsWith('/auth/')
    ) {
      const wsId = getWorkspaceId(req, res);
      if (!hasWorkspaceState(wsId)) {
        saveWorkspaceState(wsId, normalizeWorkspaceState(incomingWs));
      }
    }
  }

  next();
});

// Multi-option account & learner profile auth routes
app.get('/api/auth/personas', (_req, res) => {
  res.json({ personas: PERSONA_PRESETS });
});

app.get('/api/auth/session', (_req, res) => {
  const session = res.locals.authSession as
    | {
        uid: string;
        displayName: string;
        email?: string;
        stage: CareerStage;
        provider: 'email' | 'persona';
        subtitle?: string;
      }
    | undefined;

  if (!session) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }

  res.json({
    account: {
      uid: session.uid,
      displayName: session.displayName,
      email: session.email,
      stage: session.stage,
      provider: session.provider,
      subtitle: session.subtitle,
    },
  });
});

app.post('/api/auth/register', (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = registerEmailAccount({
      email: body.email,
      password: body.password,
      displayName: body.displayName,
      stage: body.stage,
      targetRole: body.targetRole,
    });
    setSessionCookie(res, result.token);
    res.status(201).json({ account: result.account, workspace: result.workspace });
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = loginEmailAccount({
      email: body.email,
      password: body.password,
    });
    sendAuthSession(res, result);
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.post('/api/auth/persona', (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = loginPersonaAccount({
      presetId: body.presetId,
      displayName: body.displayName,
      stage: body.stage,
      targetRole: body.targetRole,
    });
    sendAuthSession(res, result);
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unable to open learner profile right now.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  res.setHeader('Set-Cookie', [
    `fork_workspace=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
    clearSessionCookie(),
  ]);
  res.json({ ok: true });
});

// Load workspace state
app.get('/api/state', (req, res) => {
  const state = loadWorkspaceState(getWorkspaceId(req, res));
  res.json(state);
});

// Hydrate server workspace from Firestore-synced client state
app.post('/api/workspace/hydrate', (req, res) => {
  const incoming = req.body as Partial<WorkspaceState>;
  const normalized = normalizeWorkspaceState(incoming ?? {});
  saveWorkspaceState(getWorkspaceId(req, res), normalized);
  res.json(normalized);
});

// Reset workspace state cleanly for demo/testing
app.post('/api/reset', (req, res) => {
  const state = resetWorkspaceState(getWorkspaceId(req, res));
  res.json(state);
});

// Discover: save stage & constraints & generate recommendations across all 4 roles
app.post('/api/discover', async (req, res) => {
  try {
    const body = (req.body ?? {}) as Partial<DiscoverProfile> & {
      targetRole?: RoleId | 'undecided';
    };
    const weeklyHours = Number(body.weeklyHours);
    if (!Number.isFinite(weeklyHours) || weeklyHours < 1 || weeklyHours > 40) {
      res.status(400).json({ error: 'Weekly hours must be between 1 and 40.' });
      return;
    }

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const nextStage = isValidStage(body.stage) ? body.stage : state.stage;
    const hasExplicitRole = isValidRole(body.targetRole);
    const nextRole = hasExplicitRole ? (body.targetRole as RoleId) : state.targetRole;
    const nextPathChosen =
      body.targetRole === 'undecided' || body.pathChosen === false
        ? false
        : hasExplicitRole
          ? true
          : Boolean(state.profile.pathChosen);

    const updatedProfile: DiscoverProfile = {
      stage: nextStage,
      interests: Array.isArray(body.interests)
        ? body.interests.map(String)
        : state.profile.interests,
      experienceLevel: body.experienceLevel ?? state.profile.experienceLevel,
      weeklyHours,
      monthlyBudget: body.monthlyBudget ?? state.profile.monthlyBudget,
      goalStatement: String(body.goalStatement ?? '').trim(),
      pathChosen: nextPathChosen,
      updatedAt: new Date().toISOString(),
    };

    const recommendations = await generateDiscoverReasons(updatedProfile);
    updatedProfile.recommendations = recommendations;

    const originalPlan = state.currentPlan;
    const revisedPlan = buildCareerPlan({
      targetRole: nextRole,
      weeklyHours,
      scopeMode: state.scopeMode,
      completedActivityIds: state.completedActivityIds,
      skillEvidence: state.skillEvidence,
    });

    const nextState: WorkspaceState = {
      ...state,
      stage: nextStage,
      targetRole: nextRole,
      profile: updatedProfile,
      weeklyHours,
      previousPlan: originalPlan,
      currentPlan: revisedPlan,
      lastPlanDiff:
        originalPlan.weeklyHours !== revisedPlan.weeklyHours ||
        originalPlan.targetRole !== revisedPlan.targetRole
          ? diffPlans(originalPlan, revisedPlan, state.skillEvidence)
          : state.lastPlanDiff,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(res, 'POST /api/discover', err, 'Failed to generate Discover recommendations.');
  }
});

// Data Analyst Experiment submission
app.post('/api/experiments/analyst/submit', async (req, res) => {
  try {
    const input = req.body as AnalystSubmissionInput;
    if (
      !hasNonEmptyText(input?.largestDropoffStage) ||
      !hasNonEmptyText(input?.largestDropoffPercent) ||
      !hasNonEmptyText(input?.overallConversionPercent) ||
      !hasNonEmptyText(input?.mobileConversionPercent) ||
      !hasNonEmptyText(input?.explanation)
    ) {
      res
        .status(400)
        .json({ error: 'Please fill in all numerical answers and your written explanation.' });
      return;
    }

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const deterministic = evaluateAnalystNumbers(input);
    const aiEval = await evaluateAnalystSubmissionWithAI(input, deterministic, state.stage);

    const now = new Date().toISOString();
    const completedIds = Array.from(
      new Set([...state.completedActivityIds, 'da_experiment_funnel'])
    );

    const funnelPassed =
      deterministic.checks.find((c) => c.id === 'largest_stage')?.passed &&
      deterministic.checks.find((c) => c.id === 'dropoff_pct')?.passed &&
      deterministic.checks.find((c) => c.id === 'overall_conversion')?.passed;

    const updatedEvidence = { ...state.skillEvidence };

    updatedEvidence.funnel_calculation = {
      skillId: 'funnel_calculation',
      level: deterministic.passedCount >= 3 ? 'assessed_in_task' : 'practised',
      headline: `Scored ${deterministic.passedCount}/${deterministic.totalCount} deterministic funnel checks.`,
      evidenceNote: `Submitted stage "${input.largestDropoffStage}", drop-off "${input.largestDropoffPercent}", overall "${input.overallConversionPercent}", mobile "${input.mobileConversionPercent}".`,
      nextGap:
        deterministic.passedCount === 4
          ? 'Segmenting multi-week retention cohorts in SQL'
          : 'Re-checking denominator selection for stage-to-stage vs. landing-page percentages',
      sourceRole: 'data_analyst',
      updatedAt: now,
      deterministicChecks: deterministic.checks,
    };

    updatedEvidence.data_interpretation = {
      skillId: 'data_interpretation',
      level: funnelPassed ? 'assessed_in_task' : 'practised',
      headline: aiEval.dataInterpretationHeadline,
      evidenceNote: 'Demonstrated in CampusFest funnel diagnosis calculation & written explanation.',
      nextGap: aiEval.dataInterpretationNextGap,
      sourceRole: 'data_analyst',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(0, 1),
      rawSubmissionSummary: input.explanation,
    };

    updatedEvidence.assumption_checking = {
      skillId: 'assumption_checking',
      level: 'assessed_in_task',
      headline: 'Evaluated on confounding variables (mobile vs. referral channel).',
      evidenceNote: 'Reviewed written explanation against channel/device breakdown.',
      nextGap: aiEval.assumptionNextGap,
      sourceRole: 'data_analyst',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(1, 2),
      rawSubmissionSummary: input.explanation,
    };

    updatedEvidence.problem_framing = {
      skillId: 'problem_framing',
      level: 'assessed_in_task',
      headline: aiEval.framingHeadline,
      evidenceNote:
        'Transferable skill evidenced in Data Analyst experiment; carries forward across all paths.',
      nextGap: SKILL_BY_ID.problem_framing.defaultNextGap,
      sourceRole: 'data_analyst',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(2, 3),
      rawSubmissionSummary: input.explanation,
    };

    const assessment: ExperimentAssessment = {
      roleId: 'data_analyst',
      stage: state.stage,
      submittedAt: now,
      rawInput: input,
      deterministicResult: deterministic,
      aiSummary: aiEval.summary,
      rubricFeedback: aiEval.rubricFeedback,
      assessedSkills: [
        {
          skillId: 'funnel_calculation',
          level: updatedEvidence.funnel_calculation.level,
          headline: updatedEvidence.funnel_calculation.headline,
          evidenceNote: updatedEvidence.funnel_calculation.evidenceNote,
          nextGap: updatedEvidence.funnel_calculation.nextGap,
        },
        {
          skillId: 'data_interpretation',
          level: updatedEvidence.data_interpretation.level,
          headline: updatedEvidence.data_interpretation.headline,
          evidenceNote: updatedEvidence.data_interpretation.evidenceNote,
          nextGap: updatedEvidence.data_interpretation.nextGap,
        },
        {
          skillId: 'problem_framing',
          level: updatedEvidence.problem_framing.level,
          headline: updatedEvidence.problem_framing.headline,
          evidenceNote: updatedEvidence.problem_framing.evidenceNote,
          nextGap: updatedEvidence.problem_framing.nextGap,
        },
      ],
      reflection: state.experiments.data_analyst?.reflection,
    };

    const updatedPlan = buildCareerPlan({
      targetRole: state.targetRole,
      weeklyHours: state.weeklyHours,
      scopeMode: state.scopeMode,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
    });

    const nextState: WorkspaceState = {
      ...state,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
      experiments: {
        ...state.experiments,
        data_analyst: assessment,
      },
      currentPlan: updatedPlan,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(
      res,
      'POST /api/experiments/analyst/submit',
      err,
      'Failed to evaluate Data Analyst submission.'
    );
  }
});

// UX Designer Experiment submission
app.post('/api/experiments/ux/submit', async (req, res) => {
  try {
    const input = req.body as UxSubmissionInput;
    if (
      !Array.isArray(input?.topIssues) ||
      input.topIssues.length === 0 ||
      !input.topIssues.every(hasNonEmptyText) ||
      !hasNonEmptyText(input?.prioritizedChange) ||
      !hasNonEmptyText(input?.usabilityReasoning) ||
      !hasNonEmptyText(input?.tradeoffAnalysis)
    ) {
      res.status(400).json({
        error:
          'Please select at least one screen issue and fill in your prioritization, reasoning, and tradeoff analysis.',
      });
      return;
    }

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const aiEval = await evaluateUxSubmissionWithAI(input, state.stage);
    const now = new Date().toISOString();
    const completedIds = Array.from(
      new Set([...state.completedActivityIds, 'ux_experiment_audit'])
    );

    const updatedEvidence = { ...state.skillEvidence };

    updatedEvidence.interface_evaluation = {
      skillId: 'interface_evaluation',
      level: 'assessed_in_task',
      headline: aiEval.interfaceEvalHeadline,
      evidenceNote: `Identified ${input.topIssues.length} screen friction points and proposed "${input.prioritizedChange.slice(0, 90)}".`,
      nextGap: aiEval.interfaceEvalNextGap,
      sourceRole: 'ux_designer',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(0, 2),
      rawSubmissionSummary: input.usabilityReasoning,
    };

    updatedEvidence.tradeoff_communication = {
      skillId: 'tradeoff_communication',
      level: 'assessed_in_task',
      headline: aiEval.tradeoffHeadline,
      evidenceNote: 'Transferable skill evidenced in UX prioritization & tradeoff evaluation.',
      nextGap: SKILL_BY_ID.tradeoff_communication.defaultNextGap,
      sourceRole: 'ux_designer',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(2, 3),
      rawSubmissionSummary: input.tradeoffAnalysis,
    };

    updatedEvidence.problem_framing = {
      skillId: 'problem_framing',
      level: 'assessed_in_task',
      headline: aiEval.framingHeadline,
      evidenceNote:
        'Evidenced across CampusFest UX screen audit; carries forward across roles.',
      nextGap: SKILL_BY_ID.problem_framing.defaultNextGap,
      sourceRole: 'ux_designer',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(0, 1),
      rawSubmissionSummary: input.usabilityReasoning,
    };

    const assessment: ExperimentAssessment = {
      roleId: 'ux_designer',
      stage: state.stage,
      submittedAt: now,
      rawInput: input,
      aiSummary: aiEval.summary,
      rubricFeedback: aiEval.rubricFeedback,
      assessedSkills: [
        {
          skillId: 'interface_evaluation',
          level: updatedEvidence.interface_evaluation.level,
          headline: updatedEvidence.interface_evaluation.headline,
          evidenceNote: updatedEvidence.interface_evaluation.evidenceNote,
          nextGap: updatedEvidence.interface_evaluation.nextGap,
        },
        {
          skillId: 'tradeoff_communication',
          level: updatedEvidence.tradeoff_communication.level,
          headline: updatedEvidence.tradeoff_communication.headline,
          evidenceNote: updatedEvidence.tradeoff_communication.evidenceNote,
          nextGap: updatedEvidence.tradeoff_communication.nextGap,
        },
        {
          skillId: 'problem_framing',
          level: updatedEvidence.problem_framing.level,
          headline: updatedEvidence.problem_framing.headline,
          evidenceNote: updatedEvidence.problem_framing.evidenceNote,
          nextGap: updatedEvidence.problem_framing.nextGap,
        },
      ],
      reflection: state.experiments.ux_designer?.reflection,
    };

    const updatedPlan = buildCareerPlan({
      targetRole: state.targetRole,
      weeklyHours: state.weeklyHours,
      scopeMode: state.scopeMode,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
    });

    const nextState: WorkspaceState = {
      ...state,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
      experiments: {
        ...state.experiments,
        ux_designer: assessment,
      },
      currentPlan: updatedPlan,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(
      res,
      'POST /api/experiments/ux/submit',
      err,
      'Failed to evaluate UX submission.'
    );
  }
});

// Software Engineer Experiment submission
app.post('/api/experiments/swe/submit', async (req, res) => {
  try {
    const input = req.body as SweSubmissionInput;
    if (
      !Array.isArray(input?.selectedRootCauses) ||
      input.selectedRootCauses.length === 0 ||
      !input.selectedRootCauses.every(hasNonEmptyText) ||
      !hasNonEmptyText(input?.apiFixPlan) ||
      !hasNonEmptyText(input?.statePreservationFix) ||
      !hasNonEmptyText(input?.tradeoffAnalysis)
    ) {
      res.status(400).json({
        error: 'Select at least one root cause and fill in your API fix, state preservation fix, and tradeoffs.',
      });
      return;
    }

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const aiEval = await evaluateSweSubmissionWithAI(input, state.stage);
    const now = new Date().toISOString();
    const completedIds = Array.from(
      new Set([...state.completedActivityIds, 'swe_experiment_debug'])
    );

    const updatedEvidence = { ...state.skillEvidence };

    updatedEvidence.api_debugging = {
      skillId: 'api_debugging',
      level: 'assessed_in_task',
      headline: aiEval.apiDebuggingHeadline,
      evidenceNote: `Identified ${input.selectedRootCauses.length} API/client root causes and proposed "${input.apiFixPlan.slice(0, 90)}".`,
      nextGap: aiEval.apiDebuggingNextGap,
      sourceRole: 'software_engineer',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(0, 1),
      rawSubmissionSummary: input.apiFixPlan,
    };

    updatedEvidence.form_state_resilience = {
      skillId: 'form_state_resilience',
      level: 'assessed_in_task',
      headline: aiEval.stateResilienceHeadline,
      evidenceNote: 'Proposed retry-safe client state preservation on CampusFest RSVP failure.',
      nextGap: SKILL_BY_ID.form_state_resilience.defaultNextGap,
      sourceRole: 'software_engineer',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(1, 2),
      rawSubmissionSummary: input.statePreservationFix,
    };

    updatedEvidence.problem_framing = {
      skillId: 'problem_framing',
      level: 'assessed_in_task',
      headline: aiEval.framingHeadline,
      evidenceNote: 'Transferable problem framing evidenced in Software Engineer debugging task.',
      nextGap: SKILL_BY_ID.problem_framing.defaultNextGap,
      sourceRole: 'software_engineer',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(2, 3),
      rawSubmissionSummary: input.tradeoffAnalysis,
    };

    const assessment: ExperimentAssessment = {
      roleId: 'software_engineer',
      stage: state.stage,
      submittedAt: now,
      rawInput: input,
      aiSummary: aiEval.summary,
      rubricFeedback: aiEval.rubricFeedback,
      assessedSkills: [
        {
          skillId: 'api_debugging',
          level: updatedEvidence.api_debugging.level,
          headline: updatedEvidence.api_debugging.headline,
          evidenceNote: updatedEvidence.api_debugging.evidenceNote,
          nextGap: updatedEvidence.api_debugging.nextGap,
        },
        {
          skillId: 'form_state_resilience',
          level: updatedEvidence.form_state_resilience.level,
          headline: updatedEvidence.form_state_resilience.headline,
          evidenceNote: updatedEvidence.form_state_resilience.evidenceNote,
          nextGap: updatedEvidence.form_state_resilience.nextGap,
        },
        {
          skillId: 'problem_framing',
          level: updatedEvidence.problem_framing.level,
          headline: updatedEvidence.problem_framing.headline,
          evidenceNote: updatedEvidence.problem_framing.evidenceNote,
          nextGap: updatedEvidence.problem_framing.nextGap,
        },
      ],
      reflection: state.experiments.software_engineer?.reflection,
    };

    const updatedPlan = buildCareerPlan({
      targetRole: state.targetRole,
      weeklyHours: state.weeklyHours,
      scopeMode: state.scopeMode,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
    });

    const nextState: WorkspaceState = {
      ...state,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
      experiments: {
        ...state.experiments,
        software_engineer: assessment,
      },
      currentPlan: updatedPlan,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(
      res,
      'POST /api/experiments/swe/submit',
      err,
      'Failed to evaluate Software Engineer submission.'
    );
  }
});

// Product Manager Experiment submission
app.post('/api/experiments/pm/submit', async (req, res) => {
  try {
    const input = req.body as PmSubmissionInput;
    if (
      !Array.isArray(input?.selectedInitiatives) ||
      input.selectedInitiatives.length === 0 ||
      !input.selectedInitiatives.every(hasNonEmptyText) ||
      !hasNonEmptyText(input?.sprintDecision) ||
      !hasNonEmptyText(input?.successMetric) ||
      !hasNonEmptyText(input?.guardrailAndTradeoff)
    ) {
      res.status(400).json({
        error: 'Select initiatives and complete your sprint decision, success metric, and guardrail tradeoff.',
      });
      return;
    }

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const aiEval = await evaluatePmSubmissionWithAI(input, state.stage);
    const now = new Date().toISOString();
    const completedIds = Array.from(
      new Set([...state.completedActivityIds, 'pm_experiment_turnaround'])
    );

    const updatedEvidence = { ...state.skillEvidence };

    updatedEvidence.sprint_prioritization = {
      skillId: 'sprint_prioritization',
      level: 'assessed_in_task',
      headline: aiEval.sprintHeadline,
      evidenceNote: `Scoped ${input.selectedInitiatives.length} initiatives for the 48-hour CampusFest turnaround.`,
      nextGap: aiEval.sprintNextGap,
      sourceRole: 'product_manager',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(0, 1),
      rawSubmissionSummary: input.sprintDecision,
    };

    updatedEvidence.metric_definition = {
      skillId: 'metric_definition',
      level: 'assessed_in_task',
      headline: aiEval.metricHeadline,
      evidenceNote: `Defined primary metric "${input.successMetric.slice(0, 90)}" with anti-abuse guardrails.`,
      nextGap: SKILL_BY_ID.metric_definition.defaultNextGap,
      sourceRole: 'product_manager',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(1, 2),
      rawSubmissionSummary: input.successMetric,
    };

    updatedEvidence.tradeoff_communication = {
      skillId: 'tradeoff_communication',
      level: 'assessed_in_task',
      headline: aiEval.tradeoffHeadline,
      evidenceNote: 'Transferable prioritization & tradeoff skill evidenced in Product Manager sprint plan.',
      nextGap: SKILL_BY_ID.tradeoff_communication.defaultNextGap,
      sourceRole: 'product_manager',
      updatedAt: now,
      supportingQuotes: aiEval.rubricFeedback.slice(2, 3),
      rawSubmissionSummary: input.guardrailAndTradeoff,
    };

    const assessment: ExperimentAssessment = {
      roleId: 'product_manager',
      stage: state.stage,
      submittedAt: now,
      rawInput: input,
      aiSummary: aiEval.summary,
      rubricFeedback: aiEval.rubricFeedback,
      assessedSkills: [
        {
          skillId: 'sprint_prioritization',
          level: updatedEvidence.sprint_prioritization.level,
          headline: updatedEvidence.sprint_prioritization.headline,
          evidenceNote: updatedEvidence.sprint_prioritization.evidenceNote,
          nextGap: updatedEvidence.sprint_prioritization.nextGap,
        },
        {
          skillId: 'metric_definition',
          level: updatedEvidence.metric_definition.level,
          headline: updatedEvidence.metric_definition.headline,
          evidenceNote: updatedEvidence.metric_definition.evidenceNote,
          nextGap: updatedEvidence.metric_definition.nextGap,
        },
        {
          skillId: 'tradeoff_communication',
          level: updatedEvidence.tradeoff_communication.level,
          headline: updatedEvidence.tradeoff_communication.headline,
          evidenceNote: updatedEvidence.tradeoff_communication.evidenceNote,
          nextGap: updatedEvidence.tradeoff_communication.nextGap,
        },
      ],
      reflection: state.experiments.product_manager?.reflection,
    };

    const updatedPlan = buildCareerPlan({
      targetRole: state.targetRole,
      weeklyHours: state.weeklyHours,
      scopeMode: state.scopeMode,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
    });

    const nextState: WorkspaceState = {
      ...state,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
      experiments: {
        ...state.experiments,
        product_manager: assessment,
      },
      currentPlan: updatedPlan,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(
      res,
      'POST /api/experiments/pm/submit',
      err,
      'Failed to evaluate Product Manager submission.'
    );
  }
});

// Reflection: record enjoyment separately from performance
app.post('/api/experiments/:roleId/reflect', (req, res) => {
  const roleId = req.params.roleId as RoleId;
  if (!isValidRole(roleId)) {
    res.status(400).json({ error: 'Invalid role ID.' });
    return;
  }

  const body = (req.body ?? {}) as ReflectionInput;
  if (!body?.enjoyed || !['yes', 'somewhat', 'no'].includes(body.enjoyed)) {
    res.status(400).json({ error: 'Please select whether you enjoyed this work.' });
    return;
  }

  const state = loadWorkspaceState(getWorkspaceId(req, res));
  const existing = state.experiments[roleId];
  if (!existing) {
    res
      .status(400)
      .json({ error: 'Complete and submit the experiment before recording a reflection.' });
    return;
  }

  const updated: WorkspaceState = {
    ...state,
    experiments: {
      ...state.experiments,
      [roleId]: {
        ...existing,
        reflection: {
          enjoyed: body.enjoyed,
          feltDifficult: String(body.feltDifficult ?? '').trim(),
          notes: String(body.notes ?? '').trim(),
          recordedAt: new Date().toISOString(),
        },
      },
    },
  };

  saveWorkspaceState(getWorkspaceId(req, res), updated);
  res.json(updated);
});

// Career Map "What if?" Planner: change destination, weekly hours, scope mode, or stage
app.post('/api/plan/constraints', (req, res) => {
  const body = (req.body ?? {}) as {
    targetRole?: RoleId | 'undecided';
    pathChosen?: boolean;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
    stage?: CareerStage;
  };

  const state = loadWorkspaceState(getWorkspaceId(req, res));
  const hasNewRole = isValidRole(body.targetRole);
  const nextRole = hasNewRole ? (body.targetRole as RoleId) : state.targetRole;
  const nextPathChosen =
    body.targetRole === 'undecided' || body.pathChosen === false
      ? false
      : hasNewRole
        ? true
        : Boolean(state.profile.pathChosen);
  const nextStage = isValidStage(body.stage) ? body.stage : state.stage;
  const nextHours =
    typeof body.weeklyHours === 'number' && Number.isFinite(body.weeklyHours)
      ? Math.max(1, Math.min(40, Math.round(body.weeklyHours)))
      : state.weeklyHours;
  const nextScope =
    body.scopeMode === 'full' || body.scopeMode === 'focused' ? body.scopeMode : state.scopeMode;

  const originalPlan = state.currentPlan;
  const revisedPlan = buildCareerPlan({
    targetRole: nextRole,
    weeklyHours: nextHours,
    scopeMode: nextScope,
    completedActivityIds: state.completedActivityIds,
    skillEvidence: state.skillEvidence,
  });

  const planDiff = diffPlans(originalPlan, revisedPlan, state.skillEvidence);
  const pausedIds = Array.from(
    new Set([
      ...state.savedPausedActivityIds,
      ...planDiff.savedPausedActivities.map((a) => a.id),
    ])
  ).filter((id) => !revisedPlan.activities.some((a) => a.id === id));

  const nextState: WorkspaceState = {
    ...state,
    stage: nextStage,
    profile: { ...state.profile, stage: nextStage, pathChosen: nextPathChosen },
    targetRole: nextRole,
    weeklyHours: nextHours,
    scopeMode: nextScope,
    savedPausedActivityIds: pausedIds,
    previousPlan: originalPlan,
    currentPlan: revisedPlan,
    lastPlanDiff: planDiff,
  };

  saveWorkspaceState(getWorkspaceId(req, res), nextState);
  res.json(nextState);
});

// #3 Learn & Upskill: verify practice check or toggle activity completion
app.post('/api/plan/toggle-activity', (req, res) => {
  const { activityId, selectedOptionIndex } = (req.body ?? {}) as {
    activityId?: string;
    selectedOptionIndex?: number;
  };
  if (!activityId) {
    res.status(400).json({ error: 'activityId is required.' });
    return;
  }

  const state = loadWorkspaceState(getWorkspaceId(req, res));
  const activity = state.currentPlan.activities.find((a) => a.id === activityId);
  if (!activity) {
    res.status(404).json({ error: 'Activity not found in active plan.' });
    return;
  }

  const isDone = state.completedActivityIds.includes(activityId);

  if (!isDone && activity.knowledgeCheck && typeof selectedOptionIndex === 'number') {
    if (selectedOptionIndex !== activity.knowledgeCheck.correctIndex) {
      res.status(400).json({
        error: `Not quite right yet. ${activity.knowledgeCheck.explanation}`,
      });
      return;
    }
  }

  const completedIds = isDone
    ? state.completedActivityIds.filter((id) => id !== activityId)
    : [...state.completedActivityIds, activityId];

  const updatedEvidence = { ...state.skillEvidence };
  const existingSkill = updatedEvidence[activity.skillId];

  if (!isDone && existingSkill && existingSkill.level !== 'assessed_in_task') {
    updatedEvidence[activity.skillId] = {
      ...existingSkill,
      level: 'practised',
      headline: `Practised via "${activity.title}"`,
      evidenceNote: activity.knowledgeCheck
        ? `Passed knowledge verification and completed ${activity.estimatedHours}-hour drill: ${activity.deliverable}`
        : `Completed ${activity.estimatedHours}-hour deliverable: ${activity.deliverable}`,
      sourceRole: activity.roleId,
      updatedAt: new Date().toISOString(),
    };
  }

  const revisedPlan = buildCareerPlan({
    targetRole: state.targetRole,
    weeklyHours: state.weeklyHours,
    scopeMode: state.scopeMode,
    completedActivityIds: completedIds,
    skillEvidence: updatedEvidence,
  });

  const nextState: WorkspaceState = {
    ...state,
    completedActivityIds: completedIds,
    skillEvidence: updatedEvidence,
    currentPlan: revisedPlan,
  };

  saveWorkspaceState(getWorkspaceId(req, res), nextState);
  res.json(nextState);
});

// #4 Build & Showcase: submit a real deliverable artifact for Gemini rubric review
app.post('/api/showcase/submit', async (req, res) => {
  try {
    const { activityId, artifactUrl, summary } = (req.body ?? {}) as {
      activityId?: string;
      artifactUrl?: string;
      summary?: string;
    };

    if (
      !hasNonEmptyText(activityId) ||
      !hasNonEmptyText(summary) ||
      (artifactUrl !== undefined && typeof artifactUrl !== 'string')
    ) {
      res.status(400).json({ error: 'Select a project and describe what you built.' });
      return;
    }

    const activity = ACTIVITIES.find((a) => a.id === activityId);
    if (!activity) {
      res.status(404).json({ error: 'Project activity not found.' });
      return;
    }

    const aiEval = await evaluateShowcaseProjectWithAI({
      activity,
      artifactUrl,
      summary: summary.trim(),
    });

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const now = new Date().toISOString();
    const completedIds = Array.from(new Set([...state.completedActivityIds, activity.id]));

    const project: ShowcaseProject = {
      id: `proj_${activity.id}_${Date.now()}`,
      activityId: activity.id,
      roleId: activity.roleId,
      skillId: activity.skillId,
      title: activity.title,
      artifactUrl: artifactUrl?.trim() || undefined,
      summary: summary.trim(),
      submittedAt: now,
      aiHeadline: aiEval.aiHeadline,
      aiFeedback: aiEval.aiFeedback,
      strengths: aiEval.strengths,
      nextImprovement: aiEval.nextImprovement,
    };

    const updatedEvidence = { ...state.skillEvidence };
    const existingSkill = updatedEvidence[activity.skillId];
    if (existingSkill) {
      updatedEvidence[activity.skillId] = {
        ...existingSkill,
        level: 'assessed_in_task',
        headline: aiEval.aiHeadline,
        evidenceNote: `Verified Build & Showcase artifact: "${activity.title}"${artifactUrl?.trim() ? ` (${artifactUrl.trim()})` : ''}.`,
        nextGap: aiEval.nextImprovement,
        sourceRole: activity.roleId,
        updatedAt: now,
        rawSubmissionSummary: summary.trim(),
      };
    }

    const updatedProjects = [
      project,
      ...state.showcaseProjects.filter((p) => p.activityId !== activity.id),
    ];

    const revisedPlan = buildCareerPlan({
      targetRole: state.targetRole,
      weeklyHours: state.weeklyHours,
      scopeMode: state.scopeMode,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
    });

    const nextState: WorkspaceState = {
      ...state,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
      showcaseProjects: updatedProjects,
      currentPlan: revisedPlan,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(res, 'POST /api/showcase/submit', err, 'Failed to review project deliverable.');
  }
});

// #6 Professional Identity: generate evidence-backed narrative
app.post('/api/identity/narrative', async (req, res) => {
  try {
    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const narrative = await generateIdentityNarrativeWithAI(state);
    const nextState: WorkspaceState = {
      ...state,
      identityNarrative: narrative,
    };
    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  } catch (err) {
    sendAiError(res, 'POST /api/identity/narrative', err, 'Failed to generate identity narrative.');
  }
});

// #7 Internships & Jobs: generate tailored interview / selection question
app.post('/api/selection/question', async (req, res) => {
  try {
    const { opportunityId } = (req.body ?? {}) as { opportunityId?: string };
    const opportunity = OPPORTUNITIES.find((o) => o.id === opportunityId);
    if (!opportunity) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const question = await generateSelectionQuestionWithAI(opportunity, state);
    res.json(question);
  } catch (err) {
    sendAiError(
      res,
      'POST /api/selection/question',
      err,
      'Failed to generate selection prep question.'
    );
  }
});

// #7 Internships & Jobs: evaluate candidate practice answer
app.post('/api/selection/critique', async (req, res) => {
  try {
    const { opportunityId, question, answer } = (req.body ?? {}) as {
      opportunityId?: string;
      question?: string;
      answer?: string;
    };
    const opportunity = OPPORTUNITIES.find((o) => o.id === opportunityId);
    if (
      !opportunity ||
      !hasNonEmptyText(question) ||
      !hasNonEmptyText(answer)
    ) {
      res.status(400).json({ error: 'Opportunity, question, and answer are required.' });
      return;
    }
    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const critique = await evaluateSelectionAnswerWithAI({
      opportunity,
      question: question.trim(),
      answer: answer.trim(),
      state,
    });
    res.json(critique);
  } catch (err) {
    sendAiError(res, 'POST /api/selection/critique', err, 'Failed to evaluate practice answer.');
  }
});

// #8 Your AI Career Agent: connected cross-module orchestration
app.post('/api/agent/assist', async (req, res) => {
  try {
    const { message, conversationHistory: rawConversationHistory } = (req.body ?? {}) as {
      message?: string;
      conversationHistory?: unknown;
    };
    if (!hasNonEmptyText(message)) {
      res.status(400).json({ error: 'Ask your Career Agent a question or constraint update.' });
      return;
    }
    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const conversationHistory = sanitizeAgentConversationHistory(rawConversationHistory);
    const result = await runCareerAgentWithAI(message.trim(), state, conversationHistory);
    res.json(result);
  } catch (err) {
    sendAiError(res, 'POST /api/agent/assist', err, 'Career Agent failed to respond.');
  }
});

app.post('/api/skills/self-report', (req, res) => {
  const { skillId, note } = (req.body ?? {}) as { skillId?: string; note?: string };
  if (
    !hasNonEmptyText(skillId) ||
    !SKILL_BY_ID[skillId] ||
    (note !== undefined && typeof note !== 'string')
  ) {
    res.status(400).json({ error: 'Valid skillId is required.' });
    return;
  }
  const state = loadWorkspaceState(getWorkspaceId(req, res));
  const current = state.skillEvidence[skillId];
  if (current && (current.level === 'assessed_in_task' || current.level === 'practised')) {
    res.status(400).json({ error: 'This skill already has task-based evidence.' });
    return;
  }

  const nextState: WorkspaceState = {
    ...state,
    skillEvidence: {
      ...state.skillEvidence,
      [skillId]: {
        ...current,
        skillId,
        level: 'self_reported' as const,
        headline: 'Self-reported prior familiarity (not yet verified in a FORK task).',
        evidenceNote:
          note?.trim() || 'Student reported prior exposure in coursework or clubs.',
        nextGap: SKILL_BY_ID[skillId].defaultNextGap,
        updatedAt: new Date().toISOString(),
      },
    },
  };
  saveWorkspaceState(getWorkspaceId(req, res), nextState);
  res.json(nextState);
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (req.path.startsWith('/api')) {
      if (err instanceof Error && 'status' in err && typeof err.status === 'number') {
        const status = err.status;
        if (status >= 400 && status < 500) {
          const errorType = 'type' in err ? err.type : undefined;
          const message =
            errorType === 'entity.parse.failed'
              ? 'Request body must be a JSON object or array.'
              : status === 413
                ? 'Request body is too large.'
                : 'Invalid API request.';
          res.status(status).json({ error: message });
          return;
        }
      }

      console.error('Unhandled API error:', err);
      res.status(500).json({ error: 'Internal server error.' });
      return;
    }
    next(err);
  }
);

async function startServer() {
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        immutable: true,
        maxAge: '1y',
      })
    );
    app.use(express.static(distPath, { index: false, maxAge: 0 }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    if (process.env.GOOGLE_RUNTIME && process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port,
        allowedHosts: true,
        hmr: disableHmr ? false : true,
        ws: { server: httpServer },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`FORK server running on http://localhost:${port}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
