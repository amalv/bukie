## Context

The earlier pilot requires human review even when no concern has been detected. Its browser test supplies synthetic approval. Existing deployments use an initialized catalog.

## Goals / Non-Goals

Make supported copy available without a second approval or a rebuild of live data. Preserve real withdrawal, uncertainty and rights decisions. Keep bibliographic promotion, filter behavior and external ingestion separate.

## Decisions

- Version the description gate. Keep the diagnostic replay on its original policy. Require the current policy to have neither rejections nor warnings for automatic eligibility. Record system decisions separately from human actions.
- For repository-authored, model-assisted text keep exact sentences, supporting notes, revision and source references in version control. Preserve the distinction from a metered provider job. Never supply invented model usage. Reject identity drift, unsupported claims and stale text. Leave unrelated and suppressed values alone.
- Project approved content once in the shared book reader so HTML, metadata, structured data and API agree on initialized catalogs. Only augment missing facts for a matched ISBN. Never use a work year for a paperback. Keep the existing date resolver for filtering and edition dates.
- Put a smaller jacket beside the heading on phones. Use the homepage typography, compact facts and one verified publisher link. Use real reader projections in Playwright.

## Risks / Trade-offs

Local manifests suit a small pilot. Retire each supplement once equivalent normalized records are promoted. Roll back by reverting the release. Removing a manifest must restore the prior eligible data without a database write.
