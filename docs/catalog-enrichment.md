# Policy-gated catalog enrichment

Issue #131 adds a provider-neutral adapter foundation on top of ADR 0016's
existing source-record, link, observation, resolution, and eligibility
lifecycle. It does not add another catalog data system and does not promote
enrichment into current resolution heads or reader-facing projections.

## Execution boundary

Executable enrichment is restricted by
`src/db/catalog/enrichment/sample-manifest.ts` to the versioned
`bukie-enrichment-diagnostic-five@2026-07-28.v1` manifest:

| Work | Work ID | Recorded Wikidata work candidate |
|---|---|---|
| Dune | `7adeda04-34e2-5a7d-a101-de0578138b29` | `Q190192` |
| Moby-Dick | `00a218bd-3005-59cd-9c23-13efb48abe5a` | `Q174596` |
| The City and the Stars | `00a01d7f-3f29-5c95-a292-c70a4e5dbb4f` | `Q386544` |
| Born a Crime | `03ac5ae7-dcf1-5fe7-b6ac-b8f171459fb3` | `Q29831237` |
| Faithful Place | `0100088c-3aca-5e52-9e7a-fb89192e9248` | `Q5431286` |

The manifest records sample identity evidence; adapters, policies, matchers,
normalizers, and acquisition code contain no sample-specific branches.
Requests outside the manifest fail before acquisition or persistence. The
diagnostic workflow builds its five baseline work rows directly from this
manifest and never loads or scans the 500-work artifact.

The enrichment engine receives its versioned scope manifest as an input rather
than importing the diagnostic fixture. The issue #131 command is the only
executable entry point and always supplies the five-work manifest. A future
catalog runner can supply reviewed, checkpointed batch manifests without
changing adapter, matching, normalization, or persistence behavior; that
catalog-wide execution remains part of #135.

Catalog-wide dry run and promotion remain deferred to #135.

## Adapter and policy contract

Every adapter declares stable source and adapter IDs, adapter and source-policy
versions, separate metadata/text/asset permissions, acquisition method,
attribution, caching, payload retention, transformation, withdrawal and purge
behavior, credentials, concurrency, request interval, retry ceiling,
exponential backoff, jitter, `Retry-After`, conditional retrieval, revision
identity, approval state, disabled reason, and review date.

The shared acquisition layer:

- limits each host to its declared concurrency and minimum request interval;
- uses injected transports, clocks, sleeps, random values, and caches so tests
  never call a live provider;
- distinguishes terminal 4xx responses from retryable 408, 429, and 5xx
  responses;
- honors `Retry-After` and otherwise applies bounded exponential backoff and
  jitter;
- supports ETag/Last-Modified conditional retrieval and snapshot caches;
- fails closed on missing credentials or an exhausted retry ceiling; and
- redacts authorization, cookie, credential, password, secret, token, and API
  key material from diagnostics.

Raw payloads are retained only when the field-class permission allows `full`
retention. `selected_fields` stores the normalized selected evidence, while
`none` stores no payload. A supplied raw payload under a non-full policy fails
closed. Payloads containing sensitive field names are rejected.

## Source approval matrix

Policy review date is 2026-07-28. Enabled sources are still
`proposedEvidenceOnly` under #131: their observations may be written only to an
isolated target, and they cannot create or advance current resolution heads.

| Adapter | State | Metadata | Text | Assets | Operational decision |
|---|---|---|---|---|---|
| `bukie.editorial` | enabled | `work.preferred_title` | `work.description` | none | Bukie-owned evidence; internal actor/reason audit required |
| `wikidata.work-facts` | enabled | `work.preferred_title` and `work.first_publication_date` candidates | none | none | CC0 structured work facts only; no edition authority and no Wikipedia prose |
| `open-library.metadata` | pending | none | none | none | Retention, display, and bulk-access policy pending |
| `open-library.descriptions` | pending | none | none | none | Third-party prose rights policy pending |
| `open-library.covers` | pending | none | none | none | Identity, caching, transformation, and asset-display policy pending |
| `google-books` | pending | none | none | none | Caching, branding, quota, retention, and third-party terms pending |
| `publisher.official` | pending | none | none | none | No approved feed or reusable text/asset license |
| `worldcat.oclc` | pending | none | none | none | Licensed access and data-use terms pending |
| `isbn.commercial` | pending | none | none | none | Contract, retention, display, and withdrawal terms pending |
| `wikipedia.prose` | pending | none | none | none | Attribution, share-alike, copying, spoiler, and drift policy pending |
| `web-content.retailer-competitor-search` | pending | none | none | none | Scraping and ingestion are prohibited |

The Wikidata policy cites the official
[licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) and
[data-access](https://www.wikidata.org/wiki/Wikidata:Data_access) guidance.
Its policy is reviewed separately from Wikipedia prose.

## Identity, matching, and deterministic evidence

The matcher applies these rules in order:

1. a withdrawn source record produces a withdrawn outcome;
2. adaptation, translation, edition, or other explicit identity conflicts
   produce an ambiguous review outcome;
3. an exact identifier may activate a link;
4. an existing provider-native work relation may activate a work link;
5. a strong structured tuple creates a candidate;
6. normalized title plus ordered creator creates a candidate only; and
7. title alone remains unmatched.

Wikidata work links never make publisher, page, format, cover, or edition date
claims authoritative. The current allowed Wikidata field set contains no
edition fields.

Run, source-snapshot, source-record-revision, proposed-link, and observation
IDs are deterministic UUIDv5 values. Observation identity includes the source
record revision, entity, field, and normalized value hash. Duplicate
source-record revisions in one run fail closed because deterministic identity
would be ambiguous. Provider response order, input order, and database row
order are sorted away before hashing.

Composite identities use canonical JSON tuple hashes rather than delimiter-
joined strings, so provider-controlled record keys and revisions cannot create
ambiguous identities. Snapshot revision sets are likewise hashed as sorted
arrays.

## Isolated persistence and telemetry

The run artifact contains ADR 0016-compatible metadata-source, source-record,
source-link, and field-observation rows. Persistence intentionally has no
field-resolution or field-resolution-head write path. SQLite persistence
checks the complete current-head hash before and after every transaction.
SQLite and Postgres also compare every reused row with its recorded semantic
content inside the transaction. Reusing an identity with a different policy,
source-row hash, link decision, value, or provenance fails closed and rolls
back the complete run.

The structured report distinguishes:

- requested and successful records;
- cache and conditional hits;
- latency, retries, status classes, throttling, `Retry-After`, and bytes;
- source-revision age;
- unmatched, candidate, ambiguous, active, rejected, and withdrawn links;
- created, reused, rejected, and omitted observations;
- policy blocks;
- acquisition, provider, parsing, and normalization failures; and
- review-queue candidates.

Acquisition telemetry retains per-attempt status classes and 429 counts,
including failed retry sequences. Structured failure inputs carry stable
categories and numeric diagnostics without retaining error text that could
contain provider payloads or credentials. Persistence reports created and
reused rows separately; rejected and omitted observations are distinguished in
the deterministic run report.

No external observability vendor is used.

## Disposable five-work proof

Run only against a new or disposable SQLite path accepted by the existing
catalog rebuild safeguards:

```powershell
bun run db:catalog:enrichment-sample --target=sqlite:.data/catalog-targets/issue-131-enrichment-test.sqlite --confirm-disposable
```

The command:

1. creates a five-work-only baseline in the disposable target;
2. persists the same recorded Bukie editorial and Wikidata fixture revision
   twice;
3. verifies the second pass creates no logical rows;
4. compares complete isolated-enrichment snapshot hashes;
5. verifies current resolution-head hashes are unchanged; and
6. reports that no catalog-wide scan, public projection write, pending-provider
   write, or current-head write occurred.

The recorded fixture currently produces ten source records and links, nine
immutable observations, and one honest review candidate. *Dune* remains
ambiguous because same-title adaptations and series results were present; its
Wikidata observation is omitted rather than hidden with a source-specific
shortcut.

SQLite/Postgres persistence adapters serialize the recorded fixture to
equivalent logical rows. Live Postgres rebuild coverage remains gated by the
existing explicitly isolated `CATALOG_TEST_POSTGRES_URL`; no application or
preview database is used by this workflow.

## Evidence-gated descriptions

### Editorial approval by exception

Issue #158 supersedes the routine sign-off in #133 and #156. Under
`description-gates-2026-12-31.v2`, a supported introduction with no warnings
or rejections passes automatically. The system records its own decision.
No person is named as a reviewer unless they actually reviewed the text.

- **Accept** clear, original copy with supported claims, eligible sources,
  a verified work identity and a clean check. No queue slot is required.
- **Review** genuine uncertainty such as ambiguous identity, sensitive
  subject matter, borderline readability, thin evidence, an eight-word match
  or an unfamiliar policy version. Keep prior eligible copy while waiting.
- **Block** unsupported claims, conflicting or withdrawn support, missing
  required provenance, high similarity and other hard failures. Correct the
  evidence or revise the copy before trying again.

Editorial approval grants no cover rights, database write, production
promotion or permission to merge. The July diagnostic fixtures and their
pinned reports continue to replay v1.

### Persistent candidate classes

| Class | Required immutable provenance | Eligibility path |
|---|---|---|
| `licensed_verbatim` | exact source revision, license URL/name, attribution decision, derivative permission, source policy version | automated gates may pass exact licensed text; any warning requires review |
| `bukie_editorial` | approved parent observations, editor, editorial reason and revision | automatic when clear, review warnings |
| `model_assisted_candidate` | every parent and claim mapping, provider-neutral model/version, prompt version, input hash, generation time/duration, tokens, cost, and policy version | automatic when clear, review warnings |

### Repository introductions

The small reader pilot also accepts original model-assisted manuscripts
authored directly in the repository. Record the editor, work ID, revision,
source references, factual notes and sentence mappings. Run the same content
checks and bind the result to the exact input and policy digest. Agent usage
telemetry is unavailable for these manuscripts. They remain outside metered
job accounting. Provider jobs still require complete generation metadata.

For a new revision, check the notes against the cited sources, inspect
`decideIntroduction` and record the digest beside the corresponding pilot selection only for an
eligible decision. A warning needs editorial resolution before release.
A changed digest, a withdrawn source or an identity mismatch suppresses the
supplement. A fresh import stores the approved text, notes, automatic
decision and prior resolution for each work. An older catalog may still
use the read-only supplement. Removing it does not retract stored facts.
Withdraw invalid evidence through the normal review process.

### Complete the five spotlight records

Use the US product details for the exact paperback ISBN. Check the language
separately. Do not copy adjacent ebook, audio, foreign-market or large-print
metadata. In particular, keep the adult memoir separate from the adaptation
for younger readers.

| Work and reviewed year | US paperback | Publication | Pages | English language check |
| --- | --- | --- | --- | --- |
| Moby-Dick (1851) | [Penguin Classics 9780142437247](https://www.penguinrandomhouse.com/books/323502/moby-dick-by-herman-melville/9780142437247/) | 2002-12-31 | 720 | [Bookshop](https://uk.bookshop.org/p/books/moby-dick-or-the-whale-herman-melville/debcf8657fdd20d2?ean=9780142437247) |
| Faithful Place (2010) | [Penguin Books 9780143119494](https://www.penguinrandomhouse.com/books/304337/faithful-place-by-tana-french/9780143119494/) | 2011-06-28 | 416 | [Bookshop](https://bookshop.org/p/books/faithful-place-a-novel-tana-french/d41baa24032efb4b?ean=9780143119494) |
| Born a Crime (2016) | [One World 9780399588198](https://www.penguinrandomhouse.com/books/537515/born-a-crime-by-trevor-noah/9780399588198/) | 2019-02-12 | 336 | [The Book Company](https://www.thebookco.com/born-a-crime-stories-from-a-south-african-childhood-9780399588198/) |

The three selections in `spotlight-books.ts` keep the existing #143 year
decisions and representative jackets. No new jacket rights are asserted.
The [publisher’s series list](https://www.penguinrandomhouse.com/series/MSQ/dublin-murder-squad/)
places *Faithful Place* third. Its introduction gives that context.
On an initialized catalog the reader may fill an exact empty paperback
slot from the reviewed selection. Publication dates appear only after
storage so that filtering and the reader agree.

### Rehearse the spotlight update

The novel *Dune* first appeared in 1965. [Ace](https://www.penguinrandomhouse.com/books/352036/dune-movie-tie-in-by-frank-herbert/9780441172719/)
and [Porter Square Books](https://portersquarebooks.com/book/9780441172719)
identify 1990-09-01 as the publication date of the paperback with ISBN
9780441172719. Only this reviewed edition date enters the period filter,
publication order and edition metadata. Withdrawing that observation
removes the date while keeping the work year.

Use a disposable copy of a migrated catalog. The command accepts the
reviewed #143 baseline, the earlier Hobbit print review, the two-book
release or all five updated records. A mixed revision or conflicting
evidence stops the run.
For example, with a copy at `.data/catalog-targets/catalog-test.sqlite` run

```sh
bun run db:catalog:persist-pilot --target=sqlite:.data/catalog-targets/catalog-test.sqlite --confirm-disposable
```

The default is read-only. For `would-update`, repeat with `--apply` on
the same disposable copy. Expect `updated`, then `current` on repeat.
PostgreSQL CI uses an isolated test database and the same checks. Both
drivers verify the results before commit and roll back on failure. Discard
the copy to undo a successful rehearsal. Never point this command at a
shared database. Builds and deploys do not run it. A live rollout requires
a separate decision, backup and recovery plan.

### Historical diagnostic proof

No model provider is selected or called. Tests and the diagnostic command use
deterministic recorded fixtures under the same provider-neutral contract.
Wikidata structured facts may be parent evidence only when their source/link
and field policy are currently eligible; they are never treated as prose.
Wikipedia, publisher, retailer, competitor, and search-result prose remain
disabled by the source-policy matrix above.

Automated gates use stable reason codes for parent support, identity,
unresolved evidence conflicts, length, readability, specificity, neutral tone,
spoilers, copying similarity, licensing, source revision, and source policy.
For editorial and model-assisted text, every normalized candidate sentence must
have an exact claim row with at least one parent observation; omitted or
out-of-text claims reject with stable coverage codes. The checks verify coverage and consistency. Authors must still check
what each source supports and flag uncertain interpretations for review.
An exact eight-word source match is only
`copying_exact_eight_word_match`, a review warning. It is not a legal
determination and cannot approve or reject text on its own. A distinct high
similarity rule can reject a candidate as `copying_similarity_high`.
Ambiguous and sensitive cases also enter human review. The advisory quality
score is stored and reported but is never read by an eligibility decision.

The review queue has a transactionally enforced capacity and one operational
row per candidate. SQLite uses an immediate transaction; Postgres combines a
row lock with an advisory transaction lock around the active-count check.
Retries deduplicate deterministically. At capacity, a candidate becomes
`paused` and no queue row or eligibility is created. It can be queued only
after capacity becomes available.

Description decision and internal projection histories are immutable linked
events. Human decisions, withdrawal, source-policy revocation, policy/model/
prompt invalidation, re-review, selection, and rollback advance their heads in
one transaction in both SQLite and Postgres. Hard automated rejections cannot
enter re-review. Approval and rollback reapply current source, record, identity
link, parent evidence, conflict, model, prompt, and policy state. These
description heads are diagnostic only: they do not update `works.description`
or public field-resolution heads, and catalog reads fail closed for every
description-candidate observation until the separate promotion approval.

Licensed candidates retain a hash of the exact recorded source text and an
explicit transformed flag. A changed text is accepted only when both the
license record and current source policy permit derivatives; otherwise it
receives `licensed_derivative_not_permitted`.

Run the reproducible five-work SQLite proof only against an explicitly
disposable target:

```powershell
bun run db:catalog:description-sample --target=sqlite:.data/catalog-targets/issue-133-description-test.sqlite --confirm-disposable
```

The recorded proof creates five model candidates, exercises approved, rejected,
withdrawn, and queued states, retries every candidate, and reports exact
coverage, queue, token, cost, and linearly scaled 500-work estimates. It also
hashes public resolution heads and work description values before and after
the run and refuses to finish if either changes. Rebuilding and rerunning the
same manifest produces the same candidate IDs, snapshot hash, and metrics.

## Edition-matched cover inspection

Issue #134 adds an internal cover-candidate path without changing
`edition_covers`, `cover_assets`, `field_resolution_heads`, or reader-facing
cover values. A candidate is explicitly either:

- a selected-edition cover, which requires an exact ISBN, a provider edition
  relation, or a policy-approved strong edition tuple; or
- a work-representative cover, which has no edition ID and requires an approved
  work relation.

Every inspection records media type, bytes, dimensions, aspect ratio, SHA-256
checksum, decode result, source revision, object key, representation type, and
transformation history. Stable flags cover corruption, tiny dimensions,
square canvases, sidebars, extreme aspect/crop, blur or upscaling risk,
duplicates, and locale/adaptation conflicts. The quality score is advisory;
it cannot override source policy, attribution, identity, or review. Issue #143
supersedes the display-rights gate for covers only during the PoC: rights stay
recorded as `deferred_poc` / not cleared and require review before definitive
production launch. An explicit denial remains ineligible.
Cached candidates require fetch, cache, and display permission, while any
recorded transformation also requires transformation permission. A strong
edition tuple is eligible only when its approval is backed by a persisted
curated source relation.

Selection is deterministic and internal. Exact selected-edition evidence is
preferred over a work-representative candidate, then identity strength and
technical quality break ties with stable checksum/ID ordering. Missing,
rejected, or uncertain candidates resolve to `/covers/placeholder.svg`.
Checksum duplicates use the lowest stable candidate ID as their canonical
member; every noncanonical member receives the same review flag regardless of
arrival order.
Withdrawal creates a tombstone, executes the policy-required purge callback,
and recomputes the next candidate or placeholder. Review, idempotent
withdrawal, purge retry, and selection rollback have matching SQLite and
PostgreSQL operations. Selection rollback appends a new history event and
never rewrites public heads.

Run the deterministic five-work audit only against an explicitly disposable
SQLite target:

```powershell
bun run db:catalog:cover-sample --target=sqlite:.data/catalog-targets/issue-134-cover-test.sqlite --confirm-disposable
```

The proof makes no provider calls. It records the audited Dune square/sidebar
and edition-conflict signals, the Moby-Dick French adaptation/locale conflict,
and the weak identity/upscaling signals for The City and the Stars, Born a
Crime, and Faithful Place. It retries every inspection and refuses to finish
if any public cover relation, asset row, or resolution head changes.

## Catalog-wide dry run

Issue #135 adds one catalog-scale command without adding a general scheduler or
promotion engine. It rebuilds the complete 500-work artifact in a disposable
target, scans every work, and consumes only the retained diagnostic-five
snapshots already permitted by the enabled Bukie editorial and Wikidata
policies:

```powershell
bun run db:catalog:enrichment-dry-run --target=sqlite:.data/catalog-targets/issue-135-catalog-test.sqlite --confirm-disposable --report=.data/catalog-reports/issue-135-report.json
```

For PostgreSQL, `--target=postgres:<url>` must name a dedicated database whose
name explicitly contains `dry-run`, `issue-135`, `test`, `isolated`, or
`disposable`. The command rejects active application URLs, production-like
targets, preview/branch/current-development targets, ambiguous local database
names, the active SQLite development database, missing targets, missing
confirmation, and report paths outside `docs/reports`,
`.data/catalog-reports`, or the operating-system temporary directory. There is
no override.

The immutable, content-addressed manifest records:

- all catalog record and work IDs plus catalog, graph, and work-scope hashes;
- every retained source snapshot and revision;
- enabled and disabled adapter state, adapter versions, and source-policy
  versions;
- importer, matcher, resolver, proposal, description, cover, and cover
  inspection versions;
- review caps and match thresholds; and
- the canonical JSON and report-ordering contract.

The report uses canonical JSON, stable title/work-ID case ordering, and one LF
terminator. Rebuilding and rerunning the SQLite proof produced the same
253,787 bytes and SHA-256
`a85538c057e0b65696644e372f09f18a6da0daf0cefec0d42d641ee4ca6a1b0d`.
The normalized PostgreSQL parity test is gated by the same isolated
`CATALOG_TEST_POSTGRES_URL` used by the existing catalog database tests.

### Recorded result

The committed
[catalog-wide report](./reports/catalog-enrichment-dry-run-2026-07-29.json)
is intentionally conservative:

| Measure | Result |
|---|---:|
| Works scanned | 500 |
| Matched / ambiguous / unmatched | 4 / 1 / 495 |
| Observations / proposed resolutions | 13 / 9 |
| Work first-publication proposals | 4 (0.8%); 0 promoted |
| Description candidates | 5 (1.0%); 0 eligible |
| Description queue / cap / overflow | 3 / 3 / 2 paused |
| Verified cover candidates | 0; all 5 diagnostic covers remained blocked |
| Provider requests / cache hits | 10 recorded / 5 |
| Live provider network calls | 0 |
| 429 / 5xx / retries | 0 / 0 / 0 |
| Recorded latency / bytes | 110 ms / 510 bytes |
| Recorded model runtime / estimated cost | 625 ms / $0.021 |

The 90–98% first-publication, 45–70% verified-cover, and 35–55%
publishable-description planning ranges from #130 were not approached. That is
an expected and material variance: 495 works have no approved retained
snapshot, no external asset feed is approved, and no model or text provider
was called. The run reports those omissions rather than treating pending
adapters or public pages as permission.

The report preserves Dune, Moby-Dick, The City and the Stars, Born a Crime,
and Faithful Place as explicit diagnostic cases. Dune remains ambiguous;
description overflow remains paused; and all uncertain or rights-blocked cover
candidates remain unresolved.

Before and after every run, the command hashes and compares current resolution
heads, first-publication projections, description projections, public cover
assets and relations, cover pointers, and reader-facing catalog tables. Any
change fails the run before the report is written. Withdrawal, purge failure
and retry, fallback, and rollback are rehearsed only in the internal disposable
cover proposal history. They never update public cover relations, public
resolution heads, or reader-facing work projections.

Issue #135 did not implement promotion. The separately reviewed
[promotion proposal](./catalog-enrichment-promotion-proposal.md) supplied the
prerequisites and rollback boundary used by the narrow issue #143 slice below.

## Diagnostic-five promotion slice

Issue #143 reviews the dry-run output without treating coverage as a target.
Exactly four first-publication proposals are accepted: Moby-Dick, The City and
the Stars, Born a Crime, and Faithful Place. Dune's first-publication evidence
remains unresolved. No title or description proposal is promoted; description
queue overflow remains paused.

The slice pins the exact committed report SHA-256, manifest hash, run hash,
approval ID, and four date proposal IDs. A second pinned manifest and exact
five-ID allow-list records reviewed PoC covers from Open Library, Standard
Ebooks, Hachette, and Penguin Random House. Dune is edition-scoped through its
exact selected-edition ISBN; the other four are explicitly work-scoped and are
never attached to an edition they do not identify.

Every cover record retains provider-native identity, stable source and asset
URLs, retrieval time, original and normalized SHA-256 hashes, media type,
dimensions, byte size, aspect ratio, inspection flags and score, reviewer,
review reason, immutable decision/projection predecessors, and
`rightsStatus: deferred_poc` / `rightsCleared: false`. The source allow-list,
identity, attribution, decode, quality, withdrawal, and review gates remain
blocking. Display-rights evidence alone is deferred for covers and for no other
field.

SQLite and PostgreSQL transactions recheck the source policy, retained record
revision and hashes, active relation, identity scope, observation/candidate
state, withdrawal state, mapping confidence, technical inspection, review
head, and field-level display permission while affected rows are locked. Any
drift aborts the complete transaction.

Promotion appends a resolution whose `previous_resolution_id` retains the
explicit prior missing state. Retry is idempotent. Rollback appends another
missing resolution rather than moving a head backward or deleting evidence.
Cover promotion likewise retains a placeholder predecessor and appends a
reviewed selected projection; rollback appends a new placeholder head without
deleting the selected candidate, inspection, review, asset record, or history.
Public queries expose the selected cover at work level and reapply current
source, policy, decision, asset, and withdrawal state. Isolation hashes ensure
that preferred titles, descriptions, preferred editions, legacy cover
relations, and every unrelated resolution head remain unchanged.

The four observations plus five cover candidates, inspections, two-step
decision histories, placeholder predecessors, selected projections, and asset
metadata are part of the deterministic full-catalog import graph. The #135
command explicitly builds the pre-promotion graph so its pinned report stays
byte-stable.

The five namespaced WebP objects are published explicitly to private R2;
application and Vercel builds never upload them. Existing-database execution is
allowed only for a proven PR #144 Vercel Preview with a distinct matching Neon
branch. On 2026-07-29 that operational check found the Preview variables
pointing at the same Neon endpoint as the existing production configuration
and no `NEON_BRANCH_ID`, so the transaction was correctly not executed.
Production database execution remains unauthorized.
