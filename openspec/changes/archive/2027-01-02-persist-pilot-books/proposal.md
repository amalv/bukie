## Why

[Issue #161](https://github.com/amalv/bukie/issues/161) closes the gap between reader-only enrichment and durable catalog facts for Dune and The Hobbit.

## What Changes

- Store the eligible introductions and exact edition facts, preserving earlier evidence.
- Use the verified Ace publication in details, structured data, sorting and filtering.
- Rehearse a bounded update of existing disposable catalogs with repeat and refusal checks.

## Capabilities

### New Capabilities

### Modified Capabilities

- `book-details` adds persistent introductions and a verified edition period.

## Impact

Catalog importer, existing-target rehearsal, reader eligibility, isolated SQLite and PostgreSQL checks. No schema, layout, production or asset changes.
