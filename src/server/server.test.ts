import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const originalEnv = {
  forkDataDir: process.env.FORK_DATA_DIR,
  sessionSecret: process.env.SESSION_SECRET,
  vercel: process.env.VERCEL,
};
const testDataDir = mkdtempSync(path.join(tmpdir(), 'fork-api-test-'));

process.env.FORK_DATA_DIR = testDataDir;
process.env.SESSION_SECRET = 'test-only-session-secret';
process.env.VERCEL = '1';

const { app } = await import('../../server.ts');

let server: Server;
let baseUrl: string;

before(async () => {
  server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  rmSync(testDataDir, { recursive: true, force: true });

  if (originalEnv.forkDataDir === undefined) delete process.env.FORK_DATA_DIR;
  else process.env.FORK_DATA_DIR = originalEnv.forkDataDir;

  if (originalEnv.sessionSecret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = originalEnv.sessionSecret;

  if (originalEnv.vercel === undefined) delete process.env.VERCEL;
  else process.env.VERCEL = originalEnv.vercel;
});

function workspaceCookie(response: Response): string {
  const cookie = response.headers
    .get('set-cookie')
    ?.match(/fork_workspace=[^;]+/)?.[0];
  assert.ok(cookie, 'expected a workspace cookie');
  return cookie;
}

function sessionCookie(response: Response): string {
  const cookie = response.headers
    .get('set-cookie')
    ?.match(/fork_session=[^;]+/)?.[0];
  assert.ok(cookie, 'expected a persistent session cookie');
  return cookie;
}

function postJson(pathname: string, body: unknown, cookie?: string): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  return fetch(`${baseUrl}${pathname}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

test('persona login issues a session accepted by the protected session endpoint', async () => {
  const personasResponse = await fetch(`${baseUrl}/api/auth/personas`);
  assert.equal(personasResponse.status, 200);
  const personas = (await personasResponse.json()) as {
    personas: Array<{ id: string }>;
  };
  assert.equal(personas.personas.length, 4);

  const loginResponse = await fetch(`${baseUrl}/api/auth/persona`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: 'fork_session=invalid.token',
    },
    body: JSON.stringify({ presetId: 'aarav_class10' }),
  });
  assert.equal(loginResponse.status, 200);
  const login = (await loginResponse.json()) as {
    account: { displayName: string; stage: string };
  };
  assert.equal(login.account.displayName, 'Aarav Mehta');
  assert.equal(login.account.stage, 'class_10');
  assert.equal('token' in login, false);
  const cookie = sessionCookie(loginResponse);
  assert.match(loginResponse.headers.get('set-cookie') ?? '', /HttpOnly/);
  assert.match(loginResponse.headers.get('set-cookie') ?? '', /Max-Age=315360000/);

  const sessionResponse = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { Cookie: cookie },
  });
  assert.equal(sessionResponse.status, 200);
  const session = (await sessionResponse.json()) as {
    account: { uid: string; displayName: string };
  };
  assert.equal(session.account.displayName, 'Aarav Mehta');
  assert.ok(session.account.uid);

  const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  assert.equal(logoutResponse.status, 200);
  assert.match(logoutResponse.headers.get('set-cookie') ?? '', /fork_session=;.*Max-Age=0/);

  const signedOutSession = await fetch(`${baseUrl}/api/auth/session`);
  assert.equal(signedOutSession.status, 401);
});

test('rejects invalid bearer tokens and invalid discover constraints', async () => {
  const sessionResponse = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { Authorization: 'Bearer invalid.token' },
  });
  assert.equal(sessionResponse.status, 401);
  assert.equal(
    (await sessionResponse.json()).error,
    'Your session expired. Please sign in again.'
  );
  assert.equal(sessionResponse.headers.get('x-content-type-options'), 'nosniff');

  const invalidCookieSession = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { Cookie: 'fork_session=invalid.token' },
  });
  assert.equal(invalidCookieSession.status, 401);
  assert.match(invalidCookieSession.headers.get('set-cookie') ?? '', /Max-Age=0/);

  const discoverResponse = await fetch(`${baseUrl}/api/discover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weeklyHours: 0 }),
  });
  assert.equal(discoverResponse.status, 400);
  assert.equal((await discoverResponse.json()).error, 'Weekly hours must be between 1 and 40.');

  const malformedJsonResponse = await fetch(`${baseUrl}/api/discover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: 'null',
  });
  assert.equal(malformedJsonResponse.status, 400);
  assert.equal(
    (await malformedJsonResponse.json()).error,
    'Request body must be a JSON object or array.'
  );

  const activityResponse = await fetch(`${baseUrl}/api/plan/toggle-activity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(activityResponse.status, 400);
  assert.equal((await activityResponse.json()).error, 'activityId is required.');

  const missingActivityResponse = await postJson('/api/plan/toggle-activity', {
    activityId: 'not-in-plan',
  });
  assert.equal(missingActivityResponse.status, 404);
});

test('hydrates, persists, and resets workspace state for one guest', async () => {
  const initialResponse = await fetch(`${baseUrl}/api/state`);
  assert.equal(initialResponse.status, 200);
  const cookie = workspaceCookie(initialResponse);
  const initial = (await initialResponse.json()) as { stage: string };
  assert.equal(initial.stage, 'college');

  const hydrateResponse = await postJson(
    '/api/workspace/hydrate',
    { stage: 'internship', targetRole: 'ux_designer', weeklyHours: 12 },
    cookie
  );
  assert.equal(hydrateResponse.status, 200);
  const hydrated = (await hydrateResponse.json()) as {
    stage: string;
    targetRole: string;
    weeklyHours: number;
  };
  assert.equal(hydrated.stage, 'internship');
  assert.equal(hydrated.targetRole, 'ux_designer');
  assert.equal(hydrated.weeklyHours, 12);

  const resetResponse = await postJson('/api/reset', {}, cookie);
  assert.equal(resetResponse.status, 200);
  const reset = (await resetResponse.json()) as {
    stage: string;
    weeklyHours: number;
    completedActivityIds: string[];
  };
  assert.equal(reset.stage, 'college');
  assert.equal(reset.weeklyHours, 6);
  assert.deepEqual(reset.completedActivityIds, []);
});

test('rejects malformed experiment and AI request fields before evaluation', async () => {
  const invalidRequests: Array<{ path: string; body: unknown }> = [
    {
      path: '/api/experiments/analyst/submit',
      body: {
        largestDropoffStage: 6,
        largestDropoffPercent: '20',
        overallConversionPercent: '40',
        mobileConversionPercent: '30',
        explanation: 'A comparison of mobile and desktop users.',
      },
    },
    {
      path: '/api/experiments/ux/submit',
      body: {
        topIssues: [42],
        prioritizedChange: 'Improve the registration form.',
        usabilityReasoning: 'Users miss the required fields.',
        tradeoffAnalysis: 'This keeps the change small.',
      },
    },
    {
      path: '/api/experiments/swe/submit',
      body: {
        selectedRootCauses: [null],
        apiFixPlan: 'Preserve the submitted form state.',
        statePreservationFix: 'Retry the same request safely.',
        tradeoffAnalysis: 'This avoids duplicate registrations.',
      },
    },
    {
      path: '/api/experiments/pm/submit',
      body: {
        selectedInitiatives: ['repair-form'],
        sprintDecision: 'Ship the form fix first.',
        successMetric: 1,
        guardrailAndTradeoff: 'Monitor duplicate registrations.',
      },
    },
    {
      path: '/api/showcase/submit',
      body: { activityId: 'da_interpretation_drill', summary: 12 },
    },
    {
      path: '/api/showcase/submit',
      body: {
        activityId: 'da_interpretation_drill',
        summary: 'A completed project summary.',
        artifactUrl: 12,
      },
    },
    {
      path: '/api/selection/critique',
      body: {
        opportunityId: 'opp_forage_data',
        question: 12,
        answer: 'I would compare conversion rates by device.',
      },
    },
    {
      path: '/api/agent/assist',
      body: { message: 12 },
    },
    {
      path: '/api/skills/self-report',
      body: { skillId: 'sql_querying', note: 12 },
    },
  ];

  for (const request of invalidRequests) {
    const response = await postJson(request.path, request.body);
    assert.equal(response.status, 400, `${request.path} should reject malformed input`);
    const result = (await response.json()) as { error?: string };
    assert.ok(result.error, `${request.path} should return a clear validation error`);
  }

  const missingOpportunityResponse = await postJson('/api/selection/question', {
    opportunityId: 'not-an-opportunity',
  });
  assert.equal(missingOpportunityResponse.status, 404);
});

test('reports missing Gemini configuration clearly without making a provider request', async () => {
  const originalKeys = {
    gemini: process.env.GEMINI_API_KEY,
    google: process.env.GOOGLE_API_KEY,
    api: process.env.API_KEY,
  };
  process.env.GEMINI_API_KEY = '';
  delete process.env.GOOGLE_API_KEY;
  delete process.env.API_KEY;

  try {
    const response = await postJson('/api/agent/assist', {
      message: 'Help me decide what to focus on next.',
    });
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /GEMINI_API_KEY is not configured/i);
  } finally {
    if (originalKeys.gemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKeys.gemini;

    if (originalKeys.google === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = originalKeys.google;

    if (originalKeys.api === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = originalKeys.api;
  }
});

test('records a reflection only after the experiment exists', async () => {
  const initialResponse = await fetch(`${baseUrl}/api/state`);
  const cookie = workspaceCookie(initialResponse);
  const initial = (await initialResponse.json()) as Record<string, unknown>;

  const hydrateResponse = await postJson(
    '/api/workspace/hydrate',
    { ...initial, experiments: { data_analyst: {} } },
    cookie
  );
  assert.equal(hydrateResponse.status, 200);

  const reflectionResponse = await postJson(
    '/api/experiments/data_analyst/reflect',
    { enjoyed: 'somewhat', feltDifficult: 'Interpreting the funnel', notes: 'Useful exercise.' },
    cookie
  );
  assert.equal(reflectionResponse.status, 200);
  const updated = (await reflectionResponse.json()) as {
    experiments: Record<string, { reflection?: { enjoyed: string; notes: string } }>;
  };
  assert.equal(updated.experiments.data_analyst.reflection?.enjoyed, 'somewhat');
  assert.equal(updated.experiments.data_analyst.reflection?.notes, 'Useful exercise.');
});

test('persists planner changes per workspace without leaking them to another guest', async () => {
  const firstResponse = await fetch(`${baseUrl}/api/state`);
  assert.equal(firstResponse.status, 200);
  const firstCookie = workspaceCookie(firstResponse);
  const firstInitial = (await firstResponse.json()) as {
    weeklyHours: number;
    currentPlan: { totalHoursRemaining: number; totalWeeks: number };
  };

  const secondResponse = await fetch(`${baseUrl}/api/state`);
  assert.equal(secondResponse.status, 200);
  const secondCookie = workspaceCookie(secondResponse);
  const secondInitial = (await secondResponse.json()) as {
    weeklyHours: number;
    stage: string;
  };
  assert.notEqual(firstCookie, secondCookie);

  const updateResponse = await fetch(`${baseUrl}/api/plan/constraints`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: firstCookie,
    },
    body: JSON.stringify({ weeklyHours: 3, stage: 'internship' }),
  });
  assert.equal(updateResponse.status, 200);
  const updated = (await updateResponse.json()) as {
    weeklyHours: number;
    stage: string;
    profile: { stage: string };
    currentPlan: { totalHoursRemaining: number; totalWeeks: number };
  };
  assert.equal(updated.weeklyHours, 3);
  assert.equal(updated.stage, 'internship');
  assert.equal(updated.profile.stage, 'internship');
  assert.equal(updated.currentPlan.totalHoursRemaining, firstInitial.currentPlan.totalHoursRemaining);
  assert.ok(updated.currentPlan.totalWeeks > firstInitial.currentPlan.totalWeeks);

  const firstReload = await fetch(`${baseUrl}/api/state`, {
    headers: { Cookie: firstCookie },
  });
  const firstReloadedState = (await firstReload.json()) as {
    weeklyHours: number;
    stage: string;
  };
  assert.equal(firstReloadedState.weeklyHours, 3);
  assert.equal(firstReloadedState.stage, 'internship');

  const secondReload = await fetch(`${baseUrl}/api/state`, {
    headers: { Cookie: secondCookie },
  });
  const secondReloadedState = (await secondReload.json()) as {
    weeklyHours: number;
    stage: string;
  };
  assert.equal(secondReloadedState.weeklyHours, secondInitial.weeklyHours);
  assert.equal(secondReloadedState.stage, secondInitial.stage);
});

test('requires a correct knowledge check before recording practice evidence', async () => {
  const initialResponse = await fetch(`${baseUrl}/api/state`);
  const cookie = workspaceCookie(initialResponse);
  const initial = (await initialResponse.json()) as {
    completedActivityIds: string[];
    currentPlan: {
      activities: Array<{
        id: string;
        knowledgeCheck?: { correctIndex: number; options: string[] };
      }>;
    };
  };
  const activity = initial.currentPlan.activities.find(
    (item) => item.id === 'da_interpretation_drill'
  );
  assert.ok(activity?.knowledgeCheck);

  const incorrectResponse = await fetch(`${baseUrl}/api/plan/toggle-activity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
    },
    body: JSON.stringify({
      activityId: activity.id,
      selectedOptionIndex:
        (activity.knowledgeCheck.correctIndex + 1) % activity.knowledgeCheck.options.length,
    }),
  });
  assert.equal(incorrectResponse.status, 400);

  const unchangedResponse = await fetch(`${baseUrl}/api/state`, {
    headers: { Cookie: cookie },
  });
  const unchanged = (await unchangedResponse.json()) as {
    completedActivityIds: string[];
  };
  assert.deepEqual(unchanged.completedActivityIds, initial.completedActivityIds);

  const correctResponse = await fetch(`${baseUrl}/api/plan/toggle-activity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
    },
    body: JSON.stringify({
      activityId: activity.id,
      selectedOptionIndex: activity.knowledgeCheck.correctIndex,
    }),
  });
  assert.equal(correctResponse.status, 200);
  const completed = (await correctResponse.json()) as {
    completedActivityIds: string[];
    skillEvidence: Record<string, { level: string }>;
  };
  assert.ok(completed.completedActivityIds.includes(activity.id));
  assert.equal(completed.skillEvidence.assumption_checking.level, 'practised');
});

test('records self-reported skills and rejects invalid or unearned reflections', async () => {
  const invalidSkillResponse = await fetch(`${baseUrl}/api/skills/self-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skillId: 'not-a-skill' }),
  });
  assert.equal(invalidSkillResponse.status, 400);

  const reportResponse = await fetch(`${baseUrl}/api/skills/self-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      skillId: 'sql_querying',
      note: '  Completed a SQL class project.  ',
    }),
  });
  assert.equal(reportResponse.status, 200);
  const reported = (await reportResponse.json()) as {
    skillEvidence: Record<string, { level: string; evidenceNote: string }>;
  };
  assert.equal(reported.skillEvidence.sql_querying.level, 'self_reported');
  assert.equal(reported.skillEvidence.sql_querying.evidenceNote, 'Completed a SQL class project.');

  const invalidRoleResponse = await fetch(`${baseUrl}/api/experiments/not-a-role/reflect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enjoyed: 'yes' }),
  });
  assert.equal(invalidRoleResponse.status, 400);

  const missingReflectionResponse = await fetch(
    `${baseUrl}/api/experiments/data_analyst/reflect`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enjoyed: 'yes' }),
    }
  );
  assert.equal(missingReflectionResponse.status, 400);
  assert.equal(
    (await missingReflectionResponse.json()).error,
    'Complete and submit the experiment before recording a reflection.'
  );
});
