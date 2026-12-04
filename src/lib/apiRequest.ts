export class ApiRequestError extends Error {
  status?: number;
  code: string;

  constructor(message: string, options?: { status?: number; code?: string }) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = options?.status;
    this.code = options?.code ?? 'API_ERROR';
  }
}

function getFriendlyStatusMessage(status: number): string {
  if (status === 400) {
    return 'Some submitted details could not be processed. Please review your input and try again.';
  }
  if (status === 401 || status === 403) {
    return 'You do not have permission for this action. Please sign in or refresh and try again.';
  }
  if (status === 404) {
    return 'This service endpoint could not be reached. Please refresh the page or try again shortly.';
  }
  if (status === 429) {
    return 'Too many requests were sent at once. Please wait a few seconds and try again.';
  }
  if (status >= 500) {
    return 'The server ran into a temporary issue while processing your request. Please try again in a moment.';
  }
  return `Unable to complete that request right now (HTTP ${status}).`;
}

function isServerStartingSplash(contentType: string, rawText: string): boolean {
  return (
    contentType.includes('text/html') &&
    rawText.includes('<title>Starting Server...</title>')
  );
}

function getFriendlyNonJsonMessage(status: number, contentType: string, rawText: string): string {
  const trimmed = rawText.trim();
  const isHtml = contentType.includes('text/html') || /^\s*</.test(trimmed);

  if (isServerStartingSplash(contentType, rawText)) {
    return 'The server is still starting up. Please try again in a few seconds.';
  }
  if (status === 404 || trimmed.includes('The page could not be found')) {
    return 'This feature could not reach the server route right now. Please refresh the page or try again shortly.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'The server took too long to respond or is temporarily unavailable. Please try again in a moment.';
  }
  if (isHtml) {
    return 'The server returned an unexpected web page instead of structured data. Please refresh and try again.';
  }
  if (status >= 400) {
    return getFriendlyStatusMessage(status);
  }
  return 'We received an unreadable response from the server. Please refresh and try again.';
}

function normalizeServerErrorMessage(rawMessage: string, status: number): string {
  const cleaned = rawMessage.trim();
  if (!cleaned) {
    return getFriendlyStatusMessage(status);
  }
  if (cleaned.includes('GEMINI_API_KEY is not configured')) {
    return 'Gemini is not configured on this server. For local preview, copy .env.example to .env, add GEMINI_API_KEY, and restart npm run dev. For a published app, add GEMINI_API_KEY in Settings > Secrets (or your hosting provider’s environment variables) and redeploy.';
  }
  if (/Unexpected token|is not valid JSON|JSON\.parse/i.test(cleaned)) {
    return 'We received an unreadable response from the server. Please try again in a moment.';
  }
  return cleaned;
}

const STARTING_RETRY_DELAYS_MS = [800, 1200];

let sessionAuthToken: string | null = null;

export function setApiAuthToken(token: string | null): void {
  sessionAuthToken = token;
}

export function getApiAuthToken(): string | null {
  return sessionAuthToken;
}

export async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const method = (options?.method ?? 'GET').toUpperCase();

  for (let attempt = 0; attempt <= STARTING_RETRY_DELAYS_MS.length; attempt++) {
    let res: Response;
    try {
      const mergedHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(sessionAuthToken ? { Authorization: `Bearer ${sessionAuthToken}` } : {}),
        ...(options?.headers && !Array.isArray(options.headers) && !(options.headers instanceof Headers)
          ? (options.headers as Record<string, string>)
          : {}),
      };
      res = await fetch(url, {
        ...options,
        headers: mergedHeaders,
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      console.warn('[apiRequest] Network request failed', {
        url,
        method,
        error: err instanceof Error ? err.message : String(err),
      });
      throw new ApiRequestError(
        isAbort
          ? 'The request timed out before finishing. Please try again.'
          : 'Could not connect to the server. Check your internet connection and try again.',
        { code: isAbort ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR' }
      );
    }

    const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
    let rawText = '';
    try {
      rawText = await res.text();
    } catch (err) {
      console.warn('[apiRequest] Failed reading response body', {
        url,
        method,
        status: res.status,
        error: err instanceof Error ? err.message : String(err),
      });
      throw new ApiRequestError(getFriendlyStatusMessage(res.status), {
        status: res.status,
        code: 'RESPONSE_READ_ERROR',
      });
    }

    if (
      isServerStartingSplash(contentType, rawText) &&
      attempt < STARTING_RETRY_DELAYS_MS.length
    ) {
      console.info('[apiRequest] Server is starting, retrying shortly', {
        url,
        method,
        attempt: attempt + 1,
      });
      await new Promise((resolve) => setTimeout(resolve, STARTING_RETRY_DELAYS_MS[attempt]));
      continue;
    }

    let data: unknown = null;
    if (rawText.trim().length > 0) {
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 240);
        console.warn('[apiRequest] Non-JSON or malformed JSON response', {
          url,
          method,
          status: res.status,
          contentType: contentType || 'unknown',
          bodySnippet: snippet,
          parseError: parseErr instanceof Error ? parseErr.message : String(parseErr),
        });
        const isStarting = isServerStartingSplash(contentType, rawText);
        throw new ApiRequestError(getFriendlyNonJsonMessage(res.status, contentType, rawText), {
          status: isStarting ? 503 : res.status,
          code: isStarting ? 'SERVER_STARTING' : 'INVALID_JSON_RESPONSE',
        });
      }
    } else if (res.ok && res.status !== 204) {
      console.warn('[apiRequest] Empty response body on HTTP success', {
        url,
        method,
        status: res.status,
      });
      throw new ApiRequestError(
        'The server returned an empty response. Please refresh and try again.',
        { status: res.status, code: 'EMPTY_RESPONSE' }
      );
    }

    if (!res.ok) {
      const serverMsg =
        data &&
        typeof data === 'object' &&
        'error' in data &&
        typeof (data as { error?: unknown }).error === 'string'
          ? (data as { error: string }).error
          : data &&
              typeof data === 'object' &&
              'message' in data &&
              typeof (data as { message?: unknown }).message === 'string'
            ? (data as { message: string }).message
            : '';

      const friendlyMsg = normalizeServerErrorMessage(serverMsg, res.status);
      console.warn('[apiRequest] HTTP error response', {
        url,
        method,
        status: res.status,
        message: friendlyMsg,
      });

      throw new ApiRequestError(friendlyMsg, {
        status: res.status,
        code: `HTTP_${res.status}`,
      });
    }

    return data as T;
  }

  throw new ApiRequestError(
    'The server is still starting up. Please try again in a few seconds.',
    { status: 503, code: 'SERVER_STARTING' }
  );
}
