import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { randomUUID } from 'crypto';
import { evaluateAnalystNumbers } from './src/lib/analystCheck.ts';
import { SKILL_BY_ID } from './src/lib/catalog.ts';
import { buildCareerPlan, diffPlans } from './src/lib/planner.ts';
import type {
  AnalystSubmissionInput,
  DiscoverProfile,
  ExperimentAssessment,
  ReflectionInput,
  RoleId,
  UxSubmissionInput,
} from './src/lib/types.ts';
import {
  evaluateAnalystSubmissionWithAI,
  evaluateUxSubmissionWithAI,
  generateDiscoverReasons,
} from './src/server/ai.ts';
import { loadWorkspaceState, resetWorkspaceState, saveWorkspaceState } from './src/server/store.ts';

dotenv.config();

export const app = express();
app.use(express.json({ limit: '1mb' }));

function getWorkspaceId(req: express.Request, res: express.Response): string {
  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('fork_workspace='))
    ?.slice('fork_workspace='.length);

  const workspaceId = cookie && /^[a-zA-Z0-9_-]{16,128}$/.test(cookie)
    ? cookie
    : randomUUID();

  if (workspaceId !== cookie) {
    res.setHeader(
      'Set-Cookie',
      `fork_workspace=${workspaceId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
    );
  }
  return workspaceId;
}

app.use('/api', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

  // Load workspace state
  app.get('/api/state', (req, res) => {
    const state = loadWorkspaceState(getWorkspaceId(req, res));
    res.json(state);
  });

  // Reset workspace state cleanly for demo/testing
  app.post('/api/reset', (req, res) => {
    const state = resetWorkspaceState(getWorkspaceId(req, res));
    res.json(state);
  });

  // Discover: save student constraints & generate experiment recommendations with Gemini
  app.post('/api/discover', async (req, res) => {
    try {
      const body = req.body as Partial<DiscoverProfile>;
      const weeklyHours = Number(body.weeklyHours);
      if (!Number.isFinite(weeklyHours) || weeklyHours < 1 || weeklyHours > 40) {
        res.status(400).json({ error: 'Weekly hours must be between 1 and 40.' });
        return;
      }

      const state = loadWorkspaceState(getWorkspaceId(req, res));
      const updatedProfile: DiscoverProfile = {
        interests: Array.isArray(body.interests) ? body.interests.map(String) : state.profile.interests,
        experienceLevel: body.experienceLevel ?? state.profile.experienceLevel,
        weeklyHours,
        monthlyBudget: body.monthlyBudget ?? state.profile.monthlyBudget,
        goalStatement: String(body.goalStatement ?? '').trim(),
        updatedAt: new Date().toISOString(),
      };

      const recommendations = await generateDiscoverReasons(updatedProfile);
      updatedProfile.recommendations = recommendations;

      const originalPlan = state.currentPlan;
      const revisedPlan = buildCareerPlan({
        targetRole: state.targetRole,
        weeklyHours,
        scopeMode: state.scopeMode,
        completedActivityIds: state.completedActivityIds,
        skillEvidence: state.skillEvidence,
      });

      const nextState = {
        ...state,
        profile: updatedProfile,
        weeklyHours,
        previousPlan: originalPlan,
        currentPlan: revisedPlan,
        lastPlanDiff:
          originalPlan.weeklyHours !== revisedPlan.weeklyHours
            ? diffPlans(originalPlan, revisedPlan, state.skillEvidence)
            : state.lastPlanDiff,
      };

      saveWorkspaceState(getWorkspaceId(req, res), nextState);
      res.json(nextState);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate Discover recommendations.';
      console.error('POST /api/discover error:', err);
      res.status(502).json({ error: message });
    }
  });

  // Data Analyst Experiment submission (deterministic math + Gemini rubric feedback)
  app.post('/api/experiments/analyst/submit', async (req, res) => {
    try {
      const input = req.body as AnalystSubmissionInput;
      if (
        !input?.largestDropoffStage?.trim() ||
        !input?.largestDropoffPercent?.trim() ||
        !input?.overallConversionPercent?.trim() ||
        !input?.mobileConversionPercent?.trim() ||
        !input?.explanation?.trim()
      ) {
        res.status(400).json({ error: 'Please fill in all numerical answers and your written explanation.' });
        return;
      }

      const deterministic = evaluateAnalystNumbers(input);
      const aiEval = await evaluateAnalystSubmissionWithAI(input, deterministic);

      const state = loadWorkspaceState(getWorkspaceId(req, res));
      const now = new Date().toISOString();
      const completedIds = Array.from(new Set([...state.completedActivityIds, 'da_experiment_funnel']));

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
        evidenceNote: 'Transferable skill evidenced in Data Analyst experiment; carries forward to UX Design.',
        nextGap: SKILL_BY_ID.problem_framing.defaultNextGap,
        sourceRole: 'data_analyst',
        updatedAt: now,
        supportingQuotes: aiEval.rubricFeedback.slice(2, 3),
        rawSubmissionSummary: input.explanation,
      };

      const assessment: ExperimentAssessment = {
        roleId: 'data_analyst',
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

      const nextState = {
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
      const message = err instanceof Error ? err.message : 'Failed to evaluate Data Analyst submission.';
      console.error('POST /api/experiments/analyst/submit error:', err);
      res.status(502).json({ error: message });
    }
  });

  // UX Designer Experiment submission (Gemini structured usability/prioritization/tradeoff feedback)
  app.post('/api/experiments/ux/submit', async (req, res) => {
    try {
      const input = req.body as UxSubmissionInput;
      if (
        !Array.isArray(input?.topIssues) ||
        input.topIssues.length === 0 ||
        !input?.prioritizedChange?.trim() ||
        !input?.usabilityReasoning?.trim() ||
        !input?.tradeoffAnalysis?.trim()
      ) {
        res.status(400).json({
          error: 'Please select at least one screen issue and fill in your prioritization, reasoning, and tradeoff analysis.',
        });
        return;
      }

      const aiEval = await evaluateUxSubmissionWithAI(input);
      const state = loadWorkspaceState(getWorkspaceId(req, res));
      const now = new Date().toISOString();
      const completedIds = Array.from(new Set([...state.completedActivityIds, 'ux_experiment_audit']));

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
        evidenceNote: 'Evidenced across CampusFest UX screen audit; transfers to Data Analysis.',
        nextGap: SKILL_BY_ID.problem_framing.defaultNextGap,
        sourceRole: 'ux_designer',
        updatedAt: now,
        supportingQuotes: aiEval.rubricFeedback.slice(0, 1),
        rawSubmissionSummary: input.usabilityReasoning,
      };

      const assessment: ExperimentAssessment = {
        roleId: 'ux_designer',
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

      const nextState = {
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
      const message = err instanceof Error ? err.message : 'Failed to evaluate UX submission.';
      console.error('POST /api/experiments/ux/submit error:', err);
      res.status(502).json({ error: message });
    }
  });

  // Reflection: record enjoyment separately from performance
  app.post('/api/experiments/:roleId/reflect', (req, res) => {
    const roleId = req.params.roleId as RoleId;
    if (roleId !== 'data_analyst' && roleId !== 'ux_designer') {
      res.status(400).json({ error: 'Invalid role ID.' });
      return;
    }

    const body = req.body as ReflectionInput;
    if (!body?.enjoyed || !['yes', 'somewhat', 'no'].includes(body.enjoyed)) {
      res.status(400).json({ error: 'Please select whether you enjoyed this work.' });
      return;
    }

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const existing = state.experiments[roleId];
    if (!existing) {
      res.status(400).json({ error: 'Complete and submit the experiment before recording a reflection.' });
      return;
    }

    const updated = {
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

  // Career Map "What if?" Planner: change destination, weekly hours, or scope mode
  app.post('/api/plan/constraints', (req, res) => {
    const body = req.body as {
      targetRole?: RoleId;
      weeklyHours?: number;
      scopeMode?: 'full' | 'focused';
    };

    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const nextRole =
      body.targetRole === 'data_analyst' || body.targetRole === 'ux_designer'
        ? body.targetRole
        : state.targetRole;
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

    const nextState = {
      ...state,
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

  // Mark an activity in the Career Map as practised/completed or mark a skill self-reported
  app.post('/api/plan/toggle-activity', (req, res) => {
    const { activityId } = req.body as { activityId?: string };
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
        evidenceNote: `Completed ${activity.estimatedHours}-hour deliverable: ${activity.deliverable}`,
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

    const nextState = {
      ...state,
      completedActivityIds: completedIds,
      skillEvidence: updatedEvidence,
      currentPlan: revisedPlan,
    };

    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  });

  app.post('/api/skills/self-report', (req, res) => {
    const { skillId, note } = req.body as { skillId?: string; note?: string };
    if (!skillId || !SKILL_BY_ID[skillId]) {
      res.status(400).json({ error: 'Valid skillId is required.' });
      return;
    }
    const state = loadWorkspaceState(getWorkspaceId(req, res));
    const current = state.skillEvidence[skillId];
    if (current && (current.level === 'assessed_in_task' || current.level === 'practised')) {
      res.status(400).json({ error: 'This skill already has task-based evidence.' });
      return;
    }

    const nextState = {
      ...state,
      skillEvidence: {
        ...state.skillEvidence,
        [skillId]: {
          ...current,
          skillId,
          level: 'self_reported' as const,
          headline: 'Self-reported prior familiarity (not yet verified in a FORK task).',
          evidenceNote: note?.trim() || 'Student reported prior exposure in coursework or clubs.',
          nextGap: SKILL_BY_ID[skillId].defaultNextGap,
          updatedAt: new Date().toISOString(),
        },
      },
    };
    saveWorkspaceState(getWorkspaceId(req, res), nextState);
    res.json(nextState);
  });

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      immutable: true,
      maxAge: '1y',
    }));
    app.use(express.static(distPath, { index: false, maxAge: 0 }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`FORK server running on http://localhost:${port}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
