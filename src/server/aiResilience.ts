const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
] as const;

const MAX_ATTEMPTS_PER_MODEL = 2;
const RETRY_DELAY_MS = 500;
const MAX_RETRY_DELAY_MS = 2000;

export class AiServiceBusyError extends Error {
  constructor(public readonly providerError: unknown) {
    super('The AI service is temporarily busy. Please try again in a few seconds.');
    this.name = 'AiServiceBusyError';
  }
}

function getErrorSignals(error: unknown): string {
  const signals: string[] = [];
  let current = error;

  for (let depth = 0; depth < 3 && current && typeof current === 'object'; depth++) {
    const record = current as Record<string, unknown>;
    for (const key of ['message', 'status', 'statusCode', 'code']) {
      if (record[key] !== undefined) signals.push(String(record[key]));
    }
    current = record.cause;
  }

  if (error instanceof Error) signals.push(error.message);
  else signals.push(String(error));

  return signals.join(' ').toUpperCase();
}

function isModelUnavailable(signals: string): boolean {
  return /\b404\b|NOT_FOUND|MODEL_NOT_FOUND/.test(signals);
}

function isRateLimited(signals: string): boolean {
  return /\b429\b|RESOURCE_EXHAUSTED|RATE_LIMIT|QUOTA_EXCEEDED/.test(signals);
}

function isTransientFailure(signals: string): boolean {
  return (
    /\b(408|500|502|503|504)\b/.test(signals) ||
    /UNAVAILABLE|OVERLOADED|HIGH DEMAND|DEADLINE_EXCEEDED|TIMEOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|FETCH FAILED|NETWORK ERROR/.test(
      signals
    )
  );
}

export async function generateWithResilience<T>(
  generate: (model: string) => Promise<T>,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds))
): Promise<T> {
  let lastError: unknown;
  let lastTransientError: unknown;
  let retryCount = 0;

  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_MODEL; attempt++) {
      try {
        return await generate(model);
      } catch (error) {
        lastError = error;
        const signals = getErrorSignals(error);

        if (isRateLimited(signals)) {
          lastTransientError = error;
          break;
        }

        if (isTransientFailure(signals)) {
          lastTransientError = error;
          if (attempt + 1 < MAX_ATTEMPTS_PER_MODEL) {
            const delay = Math.min(RETRY_DELAY_MS * 2 ** retryCount, MAX_RETRY_DELAY_MS);
            retryCount++;
            await wait(delay);
          }
          continue;
        }

        if (isModelUnavailable(signals)) break;
        throw error;
      }
    }
  }

  if (lastTransientError !== undefined) {
    throw new AiServiceBusyError(lastTransientError);
  }
  throw lastError ?? new Error('No Gemini models are available.');
}
