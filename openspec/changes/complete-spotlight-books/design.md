## Context

The #143 date decisions and work jackets already exist. #162 supplies a reviewed paperback, introduction, immutable evidence chain and a transactional rehearsal for the first two books.

## Goals / Non-Goals

Bring the other three books through the same path. Preserve the six reviewed work dates and the earlier two-book release. Keep series context in prose for now. No author or series navigation, production writes, changes to cover rights or general provider jobs.

## Decisions

- Pin the three publisher products by ISBN and corroborate language separately. Map each original sentence to factual notes. Use the existing automatic decision and digest. Keep the 1851, 2010 and 2016 selections and their provenance intact.
- Apply the new entries as a group. Require the exact work, creator, edition, prior fields and original year. Store each introduction independently of its print source. Keep representative jackets separate from the paperback. Check publication eligibility for both filters and ordering.
- Reuse the disposable command and transaction for initial, Hobbit-only, two-book and complete states. Verify the selected rows against the existing evidence and reject drift. Do not write during normal startup of an initialized database.
- On older catalogs provide eligible copy and paperback details only for the exact empty edition. Reserve searchable publication dates for stored evidence. A conflict or withdrawal must never be treated as an empty slot.

## Risks / Trade-offs

Different territories and formats list different dates or lengths. Use the US product details block, not adjacent format selectors. Preserve the old #145 acceptance case with a withdrawn date and #156 with a genuinely unrelated title. The preview may use older data. Verify stored behavior on disposable SQLite and PostgreSQL instead of triggering a live update.
