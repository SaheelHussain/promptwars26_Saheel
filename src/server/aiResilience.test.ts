import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AiServiceBusyError, generateWithResilience } from './aiResilience.ts';

function providerError(status: number): Error & { status: number } {
  return Object.assign(new Error(`Gemini request failed with status ${status}`), {
    status,
  });
}

test('retries transient server errors before falling back to the next model', async () => {
  const models: string[] = [];
  const delays: number[] = [];

  const result = await generateWithResilience(
    async (model) => {
      models.push(model);
      if (models.length === 1) throw providerError(503);
      return 'generated';
    },
    async (milliseconds) => {
      delays.push(milliseconds);
    }
  );

  assert.equal(result, 'generated');
  assert.deepEqual(models, ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite']);
  assert.deepEqual(delays, [500]);
});

test('switches models immediately on rate limits', async () => {
  const models: string[] = [];
  const delays: number[] = [];

  const result = await generateWithResilience(
    async (model) => {
      models.push(model);
      if (models.length === 1) throw providerError(429);
      return 'generated';
    },
    async (milliseconds) => {
      delays.push(milliseconds);
    }
  );

  assert.equal(result, 'generated');
  assert.deepEqual(models, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
  assert.deepEqual(delays, []);
});

test('returns a clear temporary error when all configured models remain unavailable', async () => {
  const models: string[] = [];
  const delays: number[] = [];

  await assert.rejects(
    generateWithResilience(
      async (model) => {
        models.push(model);
        throw providerError(503);
      },
      async (milliseconds) => {
        delays.push(milliseconds);
      }
    ),
    (error: unknown) => {
      assert.ok(error instanceof AiServiceBusyError);
      assert.match(error.message, /temporarily busy/i);
      assert.equal((error.providerError as Error).message, 'Gemini request failed with status 503');
      return true;
    }
  );

  assert.deepEqual(models, [
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.1-flash-lite',
  ]);
  assert.deepEqual(delays, [500, 1000]);
});

test('does not retry or fall back for permanent request errors', async () => {
  const models: string[] = [];
  const invalidRequest = providerError(400);

  await assert.rejects(
    generateWithResilience(async (model) => {
      models.push(model);
      throw invalidRequest;
    }),
    (error: unknown) => error === invalidRequest
  );

  assert.deepEqual(models, ['gemini-3.5-flash-lite']);
});

test('falls through when a configured model is not available', async () => {
  const models: string[] = [];

  const result = await generateWithResilience(async (model) => {
    models.push(model);
    if (models.length === 1) throw providerError(404);
    return 'generated';
  });

  assert.equal(result, 'generated');
  assert.deepEqual(models, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
});
