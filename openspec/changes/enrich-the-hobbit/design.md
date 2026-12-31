## Context

The earlier dry run and #143 promotion are pinned to five other titles. The Hobbit has an existing work ID, an empty bibliographic shell and a legacy jacket. Preview may share the production database.

## Goals / Non-Goals

Exercise one repeatable, evidence-backed change in the normalized catalog. Keep historical runs reproducible. Leave the other pilot works, UI redesign and live promotion to later decisions.

## Decisions

- Pin the internal work identity and check its title, ordered author and classification before accepting evidence. Keep the legacy payload immutable. Append curated source data, links, observations and resolutions with predecessor history using the existing import graph.
- Record a year for the work. Match the English Del Rey paperback by ISBN and publisher evidence. Keep its format, length, language, publisher and date together. An on-sale date alone is insufficient.
- Apply the existing description checks and record human approval against the exact text. Unreviewed material stays out of public data. Never copy publisher prose, invent a review or authorize a new live feed.
- Preserve the existing work artwork only at its supported scope. Do not assign the legacy scan to the selected ISBN. Fit portrait art without cropping. No new R2 writes or display-rights grants.
- Read through the existing repository for HTML, API and structured data. Exercise fresh SQLite and PostgreSQL imports. Leave initialized databases alone. Build and CI cannot authorize a live promotion.

## Risks / Trade-offs

Content drift requires another review. Rebuild a disposable target to rehearse or discard changes. A shared preview can confirm deployment and routing but cannot establish that the isolated catalog has been promoted. Keep #135 and #143 fixtures and hashes unchanged.

## Review and rollout

The draft and its supporting notes are visible in the PR. Model generation telemetry is unavailable for this draft. Do not infer it from fixture values. Retain the omission until there is independent review and complete evidence under the existing description policy. If necessary, regenerate with recorded provenance and review that revision.

The browser runner prepares a disposable database inside the Playwright build, with a simulated reviewer and test-only model metadata. Inspect the desktop and narrow screenshots attached to BUK-156-AC02 in the Playwright report. The regular import exercises omission of the draft. The hosted preview reads the existing sparse record. A separate, authorized promotion is required to change initialized data.
