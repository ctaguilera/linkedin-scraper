# linkedin-scraper

Extracts structured LinkedIn profile data using [Firecrawl](https://firecrawl.dev), validated against a strict [Zod](https://zod.dev) schema.

## Features

- Scrapes full name, current title, company, location, profile image, and work history
- Zod schema validation on all extracted data
- Typed error classes for timeouts and rate limits
- Configurable request timeout
- 28 unit tests covering schema validation and error handling

## Setup

```bash
npm install
cp .env.example .env
# add your FIRECRAWL_API_KEY to .env
```

Get a Firecrawl API key at [firecrawl.dev](https://firecrawl.dev).

## Usage

```ts
import { scrapeLinkedInProfile } from "./src/index.js";

const profile = await scrapeLinkedInProfile(
  "https://www.linkedin.com/in/username",
  { timeoutMs: 30_000 }
);

console.log(profile.fullName);       // "Jane Doe"
console.log(profile.currentTitle);   // "Staff Engineer"
console.log(profile.experiences);    // [{ title, company, startDate, ... }]
```

## Data shape

```ts
{
  fullName:     string;
  currentTitle: string;
  company:      string;
  location:     string;
  profileImage?: string;  // absolute URL
  experiences: {
    title:        string;
    company:      string;
    startDate?:   string;
    endDate?:     string;
    description?: string;
  }[];
}
```

## Error handling

| Error class | Thrown when |
|---|---|
| `FirecrawlTimeoutError` | Request exceeds `timeoutMs` |
| `FirecrawlRateLimitError` | API returns 429 / rate-limit message; exposes `retryAfterMs` |
| `LinkedInParseError` | Firecrawl returns `success: false`, or extracted data fails schema validation |

```ts
import {
  FirecrawlTimeoutError,
  FirecrawlRateLimitError,
  LinkedInParseError,
} from "./src/index.js";

try {
  const profile = await scrapeLinkedInProfile(url);
} catch (err) {
  if (err instanceof FirecrawlRateLimitError) {
    await sleep(err.retryAfterMs);
  } else if (err instanceof FirecrawlTimeoutError) {
    console.error("Request timed out");
  } else if (err instanceof LinkedInParseError) {
    console.error("Bad data:", err.cause);
  }
}
```

## Tests

```bash
npm test          # run once
npm run test:watch  # watch mode
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `FIRECRAWL_API_KEY` | Yes | Your Firecrawl API key |
