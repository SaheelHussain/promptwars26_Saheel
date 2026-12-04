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

  const activityResponse = await fetch(`${baseUrl}/api/plan/toggle-activity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(activityResponse.status, 400);
  assert.equal((await activityResponse.json()).error, 'activityId is required.');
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
