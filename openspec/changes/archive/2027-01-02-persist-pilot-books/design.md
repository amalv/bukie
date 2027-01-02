## Context

The #159 reader supplements cannot supply publication order or permanently populate an existing catalog. #150 correctly suppresses unsupported years. The [ISBN-specific publisher record](https://www.penguinrandomhouse.com/books/352036/dune-movie-tie-in-by-frank-herbert/9780441172719/) explicitly identifies publication, independently corroborated by [Porter Square Books](https://portersquarebooks.com/book/9780441172719).

## Goals / Non-Goals

Store both works and match the exact preferred editions without changing identifiers, earlier approvals or other works. No live database operation or general synchronization service.

## Decisions

- Share the release manifest and decision digests with the importer. Append evidence and resolutions after the pinned diagnostic and Hobbit imports. Preserve the active predecessor, the existing Dune identifier and the separate Hobbit jacket scope.
- Supersede only the known legacy Dune teaser and inherited date. Keep the work year independent. Preserve a safe fallback only for eligible prior text. Keep unsupported edition dates out of every publication query.
- Derive a two-work update from deterministic import rows. Accept the legacy baseline, the earlier Hobbit print review or the fully applied state. Check evidence, source permissions and identities before writing. Run inside one transaction with a dry run by default. Reject drift and partial states. Leave initialization of nonempty targets unchanged.
- Keep the #159 bridge for unpromoted databases. New data must work through the normalized repository without it.

## Risks / Trade-offs

The bridge remains necessary until a separate live rollout. Exercise this release on disposable targets only. Abort on changed data. Use a disposable snapshot to undo a rehearsal. Never treat a successful deployment or a passing test as live authorization.
