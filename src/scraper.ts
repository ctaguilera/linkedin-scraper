import "dotenv/config";
import FirecrawlApp from "@mendable/firecrawl-js";
import { ZodError } from "zod";
import { LinkedInProfileSchema, type LinkedInProfile } from "./schema.js";
import {
  FirecrawlTimeoutError,
  FirecrawlRateLimitError,
  LinkedInParseError,
} from "./errors.js";

const DEFAULT_TIMEOUT_MS = 30_000;

const EXTRACT_PROMPT = `
Extract the LinkedIn profile information with these fields:
- fullName: the person's full name
- currentTitle: their current job title
- company: their current employer
- profileImage: the absolute URL of their profile photo (if present)
- location: city and region
- experiences: an array of past and present roles, each with title, company, startDate, endDate (or null if current), and description
`.trim();

function buildClient(): FirecrawlApp {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    throw new Error("FIRECRAWL_API_KEY environment variable is not set");
  }
  return new FirecrawlApp({ apiKey });
}

function withTimeout<T>(promise: Promise<T>, ms: number, url: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new FirecrawlTimeoutError(url, ms)), ms)
    ),
  ]);
}

function interpretFirecrawlError(err: unknown): never {
  const message = err instanceof Error ? err.message : String(err);

  if (/rate.?limit|429|too many/i.test(message)) {
    const retryAfter = /retry.?after[:\s]+(\d+)/i.exec(message);
    throw new FirecrawlRateLimitError(
      retryAfter ? Number(retryAfter[1]) * 1000 : 60_000
    );
  }

  throw err;
}

export async function scrapeLinkedInProfile(
  url: string,
  options: { timeoutMs?: number } = {}
): Promise<LinkedInProfile> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const client = buildClient();

  let raw: unknown;

  try {
    const scrapePromise = client.scrapeUrl(url, {
      formats: ["extract"],
      extract: {
        prompt: EXTRACT_PROMPT,
        schema: {
          type: "object",
          properties: {
            fullName: { type: "string" },
            currentTitle: { type: "string" },
            company: { type: "string" },
            profileImage: { type: "string" },
            location: { type: "string" },
            experiences: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  company: { type: "string" },
                  startDate: { type: "string" },
                  endDate: { type: "string" },
                  description: { type: "string" },
                },
                required: ["title", "company"],
              },
            },
          },
          required: ["fullName", "currentTitle", "company", "location", "experiences"],
        },
      },
    });

    const result = await withTimeout(scrapePromise, timeoutMs, url);

    if (!result.success) {
      throw new LinkedInParseError(
        `Firecrawl returned an unsuccessful response for: ${url}`,
        result
      );
    }

    raw = (result as Record<string, unknown>).extract;
  } catch (err) {
    if (
      err instanceof FirecrawlTimeoutError ||
      err instanceof FirecrawlRateLimitError ||
      err instanceof LinkedInParseError
    ) {
      throw err;
    }
    interpretFirecrawlError(err);
  }

  try {
    return LinkedInProfileSchema.parse(raw);
  } catch (err) {
    if (err instanceof ZodError) {
      throw new LinkedInParseError(
        `Extracted data does not match the expected LinkedIn profile schema`,
        err
      );
    }
    throw err;
  }
}
