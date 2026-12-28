## Why

[Issue #145](https://github.com/amalv/bukie/issues/145) asks for a repeatable
way to connect a product requirement to a passing browser test. The two dates
in [#136](https://github.com/amalv/bukie/issues/136) make a useful example.
A year can be correct but misleading when shown under the wrong label.

## What Changes

- Link the shared engineering preset and document the local OpenSpec workflow.
- Capture the existing date labels and omissions for Moby-Dick and Dune.
- Trace BUK-145-AC01 and BUK-145-AC02 through the scenarios and browser report.
- Leave the wider book detail work in #136 and CI integration for separate changes.

## Capabilities

### New Capabilities

- `book-details` records how readers see work and edition dates.

## Impact

OpenSpec setup, contributor instructions and Playwright coverage only.
No changes to the page, stored data, catalog approvals or deployment.
