## Why

[Issue #147](https://github.com/amalv/bukie/issues/147) asks reviewers to spot
missing acceptance coverage even when all the browser tests pass. A change to
a requirement alone currently skips the browser workflow.

## What Changes

- Validate OpenSpec and scenario structure before starting browser tests.
- Report which criteria have passing tests and fail the job for missing IDs.
- Include specification-only changes and retain the existing HTML report.

## Capabilities

No reader behavior changes. This tooling change uses the existing book
scenarios as checks and adds no browser scenarios of its own.

## Impact

The Playwright pull request workflow and contributor guidance change.
The application, database, release process and deployment remain unchanged.
