## Context

The existing detail page receives work and edition dates separately. The
current Dune test finds 1965 anywhere on the page, so an incorrectly placed
date could pass. The Moby-Dick test checks for empty groups only.

## Decisions

- Pin the engineering preset at the same revision as OpenStay. Install
  OpenSpec as a development dependency, retaining Bukie's Node and Bun versions.
- Exercise the two seeded works with the existing isolated Playwright runner.
  Assert the labels in their own regions and the absence of the opposite
  label. Check the work and edition levels in the page's JSON-LD as well.
- Use matching Playwright tags and pass the JSON report to the harness
  checker. Keep the existing Next.js test build and SQLite isolation.
  Bind the test server to the same loopback address that the runner polls.
  This avoids network interface discovery on restricted hosts.
  The shared web workflow would invoke Bukie's database-initializing build.

## Risks and trade-offs

A future catalog correction could make a fixture unsuitable. Review the
new evidence and select a matching fixture if needed. Keep the distinction
between dates intact. The pilot measures these two scenarios only.
