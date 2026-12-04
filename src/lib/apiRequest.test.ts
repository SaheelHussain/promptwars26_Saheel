import test from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, ApiRequestError } from './apiRequest';

function withMockFetch(
  mockFn: typeof fetch,
  run: () => Promise<void>
): Promise<void> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFn;
  return run().finally(() => {
    globalThis.fetch = originalFetch;
  });
}

test('converts Vercel plain-text 404 ("The page could not be found") into a friendly error without token syntax errors', async () => {
  await withMockFetch(
    async () =>
      new Response('The page could not be found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      }),
    async () => {
      await assert.rejects(
        () => apiRequest('/api/experiments/analyst/submit', { method: 'POST' }),
        (err: unknown) => {
          assert.ok(err instanceof ApiRequestError);
          assert.equal(err.status, 404);
          assert.equal(err.code, 'INVALID_JSON_RESPONSE');
          assert.ok(!err.message.includes('Unexpected token'));
          assert.ok(!err.message.includes('The page c'));
          return true;
        }
      );
    }
  );
});

test('converts HTML 502 responses into a friendly unavailable message without raw markup', async () => {
  await withMockFetch(
    async () =>
      new Response('<html><body><h1>502 Bad Gateway</h1></body></html>', {
        status: 502,
        headers: { 'Content-Type': 'text/html' },
      }),
    async () => {
      await assert.rejects(
        () => apiRequest('/api/discover', { method: 'POST' }),
        (err: unknown) => {
          assert.ok(err instanceof ApiRequestError);
          assert.equal(err.status, 502);
          assert.ok(!err.message.includes('<html>'));
          assert.ok(!err.message.includes('Unexpected token'));
          return true;
        }
      );
    }
  );
});

test('handles malformed JSON on HTTP 200 with a user-friendly message', async () => {
  await withMockFetch(
    async () =>
      new Response('{bad json', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      await assert.rejects(
        () => apiRequest('/api/state'),
        (err: unknown) => {
          assert.ok(err instanceof ApiRequestError);
          assert.equal(err.code, 'INVALID_JSON_RESPONSE');
          assert.ok(!err.message.includes('Unexpected'));
          return true;
        }
      );
    }
  );
});

test('preserves structured JSON validation error messages on HTTP 400', async () => {
  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ error: 'Please fill in all numerical answers.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      await assert.rejects(
        () => apiRequest('/api/experiments/analyst/submit', { method: 'POST' }),
        (err: unknown) => {
          assert.ok(err instanceof ApiRequestError);
          assert.equal(err.status, 400);
          assert.equal(err.message, 'Please fill in all numerical answers.');
          return true;
        }
      );
    }
  );
});

test('explains how to configure Gemini for local and published servers', async () => {
  await withMockFetch(
    async () =>
      new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY is not configured on the server.' }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        }
      ),
    async () => {
      await assert.rejects(
        () => apiRequest('/api/agent/assist', { method: 'POST' }),
        (err: unknown) => {
          assert.ok(err instanceof ApiRequestError);
          assert.equal(err.status, 503);
          assert.match(err.message, /copy \.env\.example to \.env/i);
          assert.match(err.message, /restart npm run dev/i);
          assert.match(err.message, /redeploy/i);
          return true;
        }
      );
    }
  );
});

test('maps network failures to a friendly offline/connection message', async () => {
  await withMockFetch(
    async () => {
      throw new TypeError('Failed to fetch');
    },
    async () => {
      await assert.rejects(
        () => apiRequest('/api/state'),
        (err: unknown) => {
          assert.ok(err instanceof ApiRequestError);
          assert.equal(err.code, 'NETWORK_ERROR');
          assert.ok(err.message.includes('Could not connect to the server'));
          return true;
        }
      );
    }
  );
});

test('parses valid JSON responses cleanly', async () => {
  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ ok: true, count: 4 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      const data = await apiRequest<{ ok: boolean; count: number }>('/api/state');
      assert.deepEqual(data, { ok: true, count: 4 });
    }
  );
});

test('includes same-origin cookies for persistent sign-in sessions', async () => {
  let credentials: RequestCredentials | undefined;
  await withMockFetch(
    async (_input, init) => {
      credentials = init?.credentials;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
    async () => {
      await apiRequest('/api/auth/session');
      assert.equal(credentials, 'same-origin');
    }
  );
});

test('retries automatically when preview proxy returns "Starting Server..." HTML splash', async () => {
  let calls = 0;
  await withMockFetch(
    async () => {
      calls += 1;
      if (calls === 1) {
        return new Response(
          '<!doctype html><html><head><title>Starting Server...</title></head><body>Starting...</body></html>',
          { status: 200, headers: { 'Content-Type': 'text/html' } }
        );
      }
      return new Response(JSON.stringify({ ready: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
    async () => {
      const data = await apiRequest<{ ready: boolean }>('/api/state');
      assert.equal(calls, 2);
      assert.deepEqual(data, { ready: true });
    }
  );
});

