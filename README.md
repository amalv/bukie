# Bukie

[![TypeScript](https://img.shields.io/badge/-TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Bun](https://img.shields.io/badge/bun-282a36?style=flat-square&logo=bun&logoColor=fbf0df)](https://bun.sh/)
[![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=github-actions&logoColor=white)](https://github.com/features/actions)
[![Actions Status](https://github.com/amalv/bukie/actions/workflows/test.yml/badge.svg)](https://github.com/amalv/bukie/actions/workflows/test.yml)
[![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright)](https://playwright.dev/)
[![Playwright E2E](https://github.com/amalv/bukie/actions/workflows/playwright.yml/badge.svg)](https://github.com/amalv/bukie/actions/workflows/playwright.yml)
[![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Biome](https://img.shields.io/badge/Biome-00BFAE?style=flat-square&logoColor=white)](https://biomejs.dev/)
[![Commitlint](https://img.shields.io/badge/Commitlint-6CC644?style=flat-square&logo=commitlint&logoColor=white)](https://commitlint.js.org/)
[![Maintainability](https://qlty.sh/gh/amalv/projects/bukie/maintainability.svg)](https://qlty.sh/gh/amalv/projects/bukie)
[![Code Coverage](https://qlty.sh/gh/amalv/projects/bukie/coverage.svg)](https://qlty.sh/gh/amalv/projects/bukie)
[![Storybook](https://img.shields.io/badge/Storybook-FF4785?style=flat-square&logo=storybook&logoColor=white)](https://storybook.js.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

Bukie is a book database platform for discovering and tracking books. It features a modern Next.js stack, automated quality checks, and a growing curated catalog.

## Features

### Available Now
- Built with TypeScript, Next.js, Bun, and Drizzle-backed PostgreSQL/SQLite support
- Unit testing with Vitest
- End-to-end testing with Playwright
- Linting and formatting with Biome
- Pre-commit checks with Lefthook
- Automated CI/CD with GitHub Actions and Semantic Release

### Coming Soon
- Authentication
- User profiles and onboarding
- Expanded discovery and personalization flows

See [ROADMAP.md](./ROADMAP.md) for planned milestones and upcoming features.

## Toolchain

- Bun `1.3.10`
- Node.js `24.14.0` (see [.nvmrc](./.nvmrc))
- CI installs dependencies with `bun install --frozen-lockfile`

## Styling

- Tailwind CSS is the primary styling solution.
- Theme values live as CSS variables in [src/app/globals.css](./src/app/globals.css).
- Shared token references for tests and stories live in [src/design/tokens.ts](./src/design/tokens.ts).
- The repo uses the default Next.js Turbopack path with plain `next dev`, `next build`, and `next start` scripts.
- The earlier Windows-only webpack fallback was removed after the Next 16.2 canary upgrade fixed the local Turbopack path for this project.

## Media Storage

- Production covers are stored in a private Cloudflare R2 bucket and served
  through Bukie's Vercel-hosted `/api/media/covers/*` route.
- The R2 adapter, environment variables, private delivery path, and rollout
  procedure are documented in [docs/media-storage.md](./docs/media-storage.md).
- Use `bun run covers:cache:hydrate` to rebuild the optional local cache
  directly from private R2.
- Use `bun run covers:r2:backfill` to upload a local working set into
  Cloudflare R2 via Wrangler.
- See [docs/adding-covers.md](./docs/adding-covers.md) before publishing new
  covers. Uploads are explicit and never run as part of a build.
- Only the placeholder and deliberate test/design fixtures belong in Git after
  the production cutover is verified.

## Testing

See the full testing guide in [docs/testing.md](./docs/testing.md), covering unit tests, Storybook tests, Playwright E2E, and CI integration.

## Plan a change with OpenSpec

Start with the user outcome and a single Given, When and Then per criterion in
the GitHub issue. Keep IDs stable, for example `BUK-145-AC01`. Once product
moves the ticket to In Progress, create a branch from current main. From the
repository root, install dependencies and inspect the existing specifications.
The first run needs Git access to the pinned engineering preset.

```sh
bun install --frozen-lockfile
bun run openspec list --specs
bun run openspec list
```

For a new change, run `bun run openspec new change <name>`. Follow
`bun run openspec status --change <name>` and
`bun run openspec instructions <artifact> --change <name>` for the proposal,
specs, design and tasks. Commit the plan before implementation, then follow
`bun run openspec instructions apply --change <name>`. If a business rule
changes, get approval on the issue and update its criteria first.

The [publication date example](https://github.com/amalv/bukie/issues/145) covers two cases from #136.
To reproduce the pull request coverage check locally, run the full suite.
Run the clone once in a checkout with a free sibling directory. Keep the
checker revision aligned with the preset in [the config](openspec/config.yaml).

```sh
bun run check:specs
git clone https://github.com/amalv/engineering-harness.git ../engineering-harness
git -C ../engineering-harness checkout --detach 7223689c6638340a12c1f3cdcda90740e0505ec2
bun run playwright install chromium --only-shell
PLAYWRIGHT_JSON_OUTPUT_NAME=test-results/acceptance.json bun run test:playwright --reporter=list,html,json --forbid-only
node ../engineering-harness/scripts/acceptance.ts test-results/acceptance.json
```

The example uses a POSIX shell. In PowerShell, set
`$env:PLAYWRIGHT_JSON_OUTPUT_NAME = "test-results/acceptance.json"` separately before running
`bun run test:playwright` with the same flags. The browser runner uses isolated
SQLite. Keep the reports out of Git.

The [Playwright workflow](.github/workflows/playwright.yml) also runs for
OpenSpec-only edits. It validates the scenario format before the build and
lists each active criterion in the Actions summary. A tagged test must pass
as expected in at least one browser. Skipped tests and expected failures
cannot supply coverage. The complete browser suite must also pass.
Check the HTML report for failures and review the assertions behind the tags.
When upgrading the harness, update both the workflow and preset revisions
and the checkout command above.

Include each ID, Given, When, Then and result in the PR. After human approval
and merge, archive the change on a follow-up branch with
`bun run openspec archive <name> --yes`. Review the updated specs and rerun
`bun run check:specs` before submitting that branch.

## Database

### Build-time initialization (Preview/Production)

- Build runs `bun run db:init:pg && next build`.
- `DATABASE_URL` must be available during the Vercel build.
- Initialization applies forward migrations, imports the deterministic
  normalized catalog when empty, and validates legacy source evidence.
- Local SQLite uses `bun run db:init`.
- `bun run db:verify` validates an initialized SQLite target and provenance
  links.

### Preview/Production on Vercel (Neon Postgres)

- Use `bun run db:init:pg`.

For details, see `.env.example` and the deployment notes in this repository.

### Homepage Sections

The homepage supports All books, search, and evidence-backed New Arrivals from
the normalized work/edition model. See
[docs/database-sections.md](./docs/database-sections.md).

### Book curation batches

For the 100-book batch curation workflow, see [docs/books-steps.md](./docs/books-steps.md).

## Release Automation

Bukie uses [Semantic Release](https://semantic-release.gitbook.io/) and GitHub Actions to automate versioning, changelog updates, and publishing releases. Every push to `main` triggers the release workflow.

For configuration details, see [docs/release-automation.md](./docs/release-automation.md).

## Architecture Decisions

See the ADR index in [docs/decisions/index.md](./docs/decisions/index.md).

## License

This project is licensed under the [MIT License](LICENSE).
