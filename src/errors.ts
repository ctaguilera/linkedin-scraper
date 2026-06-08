export class FirecrawlTimeoutError extends Error {
  constructor(url: string, timeoutMs: number) {
    super(`Firecrawl request timed out after ${timeoutMs}ms for: ${url}`);
    this.name = "FirecrawlTimeoutError";
  }
}

export class FirecrawlRateLimitError extends Error {
  readonly retryAfterMs: number;

  constructor(retryAfterMs = 60_000) {
    super(`Firecrawl rate limit hit. Retry after ${retryAfterMs}ms.`);
    this.name = "FirecrawlRateLimitError";
    this.retryAfterMs = retryAfterMs;
  }
}

export class LinkedInParseError extends Error {
  readonly cause: unknown;

  constructor(message: string, cause: unknown) {
    super(message);
    this.name = "LinkedInParseError";
    this.cause = cause;
  }
}
