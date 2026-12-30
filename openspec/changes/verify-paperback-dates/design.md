# Design

## Context

The legacy importer maps book.year to edition publication. Both disputed dates have active imported observations. The importer also supplies a reproducible catalog graph used for promotion checks. Changing that input would leave existing databases out of sync.

## Goals / Non-Goals

Keep public facts consistent across SQLite and PostgreSQL while preserving both works in unfiltered results. Leave work facts, unrelated editions, imports, resolution history and production data untouched. Adding an editorial write path is separate work.

## Decisions

- Scope the rule to normalized ISBN-13 identifiers in the repository. Title matching could suppress other books or editions.
- Require a current curated publication observation for that edition, with a reviewer and reason, eligible source evidence and a matching projected date and precision. This follows the resolver's curated correction path. Never derive a replacement from the on-sale dates in the issue.
- Apply the same decision to the display date and the preferred edition's sort key before filtering, counting, ordering and cursor selection. Unknown dates retain the existing null ordering. Book details, API responses and JSON-LD consume the resulting projection.
- Exercise the reviewed case with a temporary local SQLite fixture and restore it even if assertions fail. Fixture values are test inputs only.

## Risks / Trade-offs

The two-ISBN exception adds a lookup to catalog reads. Keep it bounded to those identifiers and avoid per-book queries. Check an unrelated title with the same year, reviewed precision, a mismatched projection and pagination across undated entries. Revisit this rule when edition review becomes a general catalog feature.

## PostgreSQL verification

The [isolated rebuild test](https://github.com/amalv/bukie/actions/runs/52748784642/job/163260172403) reached the added-date cursor and failed before it could complete the publication-order checks. The shared query bound a JavaScript Date against the bigint cataloged_at column. Bind the existing numeric cursor value on both engines. The cursor format and sort order stay the same.
