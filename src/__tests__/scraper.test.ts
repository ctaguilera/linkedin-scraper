import { describe, it, expect, vi, beforeEach } from "vitest";
import type { LinkedInProfile } from "../schema.js";
import {
  FirecrawlTimeoutError,
  FirecrawlRateLimitError,
  LinkedInParseError,
} from "../errors.js";

// ─── Mock Firecrawl ───────────────────────────────────────────────────────────

// vi.hoisted ensures this runs before vi.mock hoisting so the factory can
// capture the reference before module evaluation.
const mockScrapeUrl = vi.hoisted(() => vi.fn());

vi.mock("@mendable/firecrawl-js", () => ({
  default: vi.fn().mockImplementation(function (this: Record<string, unknown>) {
    this.scrapeUrl = mockScrapeUrl;
  }),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PROFILE_URL = "https://www.linkedin.com/in/janedoe";

const validExtract: LinkedInProfile = {
  fullName: "Jane Doe",
  currentTitle: "Staff Engineer",
  company: "Tech Co",
  profileImage: "https://media.licdn.com/dms/image/jane.jpg",
  location: "San Francisco, CA",
  experiences: [
    {
      title: "Senior Engineer",
      company: "Acme Corp",
      startDate: "2020-03",
      endDate: "2023-11",
      description: "Built distributed systems.",
    },
  ],
};

function mockSuccess(extract: unknown = validExtract) {
  mockScrapeUrl.mockResolvedValue({ success: true, extract });
}

function mockFailure(message: string) {
  mockScrapeUrl.mockRejectedValue(new Error(message));
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("scrapeLinkedInProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.FIRECRAWL_API_KEY = "test-key";
  });

  it("returns a validated profile on a successful scrape", async () => {
    mockSuccess();
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    const profile = await scrapeLinkedInProfile(PROFILE_URL);

    expect(profile.fullName).toBe("Jane Doe");
    expect(profile.currentTitle).toBe("Staff Engineer");
    expect(profile.experiences).toHaveLength(1);
  });

  it("returns a profile when profileImage is absent", async () => {
    const { profileImage: _, ...noImage } = validExtract;
    mockSuccess(noImage);
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    const profile = await scrapeLinkedInProfile(PROFILE_URL);
    expect(profile.profileImage).toBeUndefined();
  });

  it("returns a profile with an empty experiences array", async () => {
    mockSuccess({ ...validExtract, experiences: [] });
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    const profile = await scrapeLinkedInProfile(PROFILE_URL);
    expect(profile.experiences).toEqual([]);
  });

  it("throws LinkedInParseError when Firecrawl returns success: false", async () => {
    mockScrapeUrl.mockResolvedValue({ success: false, error: "blocked" });
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    await expect(scrapeLinkedInProfile(PROFILE_URL)).rejects.toThrow(LinkedInParseError);
  });

  it("throws LinkedInParseError when extracted data fails schema validation", async () => {
    mockSuccess({ fullName: "Jane", experiences: [] }); // missing required fields
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    await expect(scrapeLinkedInProfile(PROFILE_URL)).rejects.toThrow(LinkedInParseError);
  });

  it("throws FirecrawlRateLimitError on a 429 / rate-limit error", async () => {
    mockFailure("429 Too Many Requests – rate limit exceeded");
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    await expect(scrapeLinkedInProfile(PROFILE_URL)).rejects.toThrow(FirecrawlRateLimitError);
  });

  it("throws FirecrawlRateLimitError for 'too many requests' phrasing", async () => {
    mockFailure("too many requests from this IP");
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    await expect(scrapeLinkedInProfile(PROFILE_URL)).rejects.toThrow(FirecrawlRateLimitError);
  });

  it("throws FirecrawlTimeoutError when the request exceeds the timeout", async () => {
    mockScrapeUrl.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 5_000))
    );
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    await expect(
      scrapeLinkedInProfile(PROFILE_URL, { timeoutMs: 50 })
    ).rejects.toThrow(FirecrawlTimeoutError);
  }, 10_000);

  it("throws if FIRECRAWL_API_KEY is missing", async () => {
    delete process.env.FIRECRAWL_API_KEY;
    const { scrapeLinkedInProfile } = await import("../scraper.js");
    await expect(scrapeLinkedInProfile(PROFILE_URL)).rejects.toThrow(
      "FIRECRAWL_API_KEY environment variable is not set"
    );
  });
});
