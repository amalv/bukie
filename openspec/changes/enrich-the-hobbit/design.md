## Context

The earlier dry run and #143 promotion are pinned to five other titles. The Hobbit has an existing work ID, an empty bibliographic shell and a legacy jacket. Preview may share the production database.

## Goals / Non-Goals

Exercise one repeatable, evidence-backed change in the normalized catalog. Keep historical runs reproducible. Leave the other pilot works, UI redesign and live promotion to later decisions.

## Decisions

- Pin the internal work identity and check its title, ordered author and classification before accepting evidence. Keep the legacy payload immutable. Append curated source data, links, observations and resolutions with predecessor history using the existing import graph.
- Record a year for the work. Match the English Del Rey paperback by ISBN and publisher evidence. Keep its format, length, language, publisher and date together. An on-sale date alone is insufficient.
- Apply the existing description checks and bind the policy decision to the exact text. Unapproved material stays out of public data. Never copy publisher prose, invent a review or authorize a new live feed.
- Preserve the existing work artwork only at its supported scope. Do not assign the legacy scan to the selected ISBN. Fit portrait art without cropping. No new R2 writes or display-rights grants.
- Read through the existing repository for HTML, API and structured data. Exercise fresh SQLite and PostgreSQL imports. Leave initialized databases alone. Build and CI cannot authorize a live promotion.

## Risks / Trade-offs

Content drift requires another review. Rebuild a disposable target to rehearse or discard changes. A shared preview can confirm deployment and routing but cannot establish that the isolated catalog has been promoted. Keep #135 and #143 fixtures and hashes unchanged.

## Follow-up under #158

Use automatic approval for clear manuscripts. Warnings require editorial review. The versioned reader manifest and ordinary browser seed replace the simulated reviewer. The original implementation and proof remain in #157. No production data migration is included.
