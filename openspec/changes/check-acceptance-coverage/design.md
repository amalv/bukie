## Context

Bukie builds a separate Next.js instance on isolated SQLite for Playwright.
The shared web workflow would invoke a build that initializes PostgreSQL.
Keep the existing browser job and use the shared acceptance checker directly.

## Decisions

- Re-include OpenSpec paths after excluding general documentation. Run
  strict validation and the shared structure check before the expensive build.
- Check out the public harness scripts at the revision in openspec/config.yaml
  with read-only permissions. Keep the two pins aligned when upgrading.
- Collect a JSON report alongside HTML from the same three-browser run.
  The checker matches each active criterion to an expected passing test in
  at least one browser. The full suite must also pass.
- Report coverage following a failed browser run if results exist. Keep
  report upload independent of the checker so failures remain debuggable.

## Risks and trade-offs

The checker can detect missing evidence but cannot judge the assertions.
Reviewers still need to compare each test with the approved behavior.
A missing or unreadable report must never produce a green coverage result.
