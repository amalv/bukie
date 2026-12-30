# Verify paperback publication dates

## Why

[Issue #150](https://github.com/amalv/bukie/issues/150) identifies two paperbacks with inherited publication years. Readers need to know which dates describe the edition they are looking at.

## What Changes

- Omit the unconfirmed years for Dune (9780441172719) and Foundation (9780553293357) from book details, catalog results and publication periods.
- Show a reviewed edition publication date at its confirmed precision. An on-sale date alone is insufficient.
- Keep first publication independent. The approved criteria replace BUK-145-AC02 and preserve BUK-145-AC01 and the archived pilot.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `book-details` applies the same verified edition date to reader-facing details and catalog selection.

## Impact

Catalog repository reads supply book pages, structured data and public APIs. No new dependencies, database changes or catalog promotion.
