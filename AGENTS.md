# Bukie

- Follow the [OpenSpec workflow](README.md#plan-a-change-with-openspec) on a ticket branch. Keep the issue focused on the intended outcome and acceptance criteria. Moving the ticket to In Progress signals product approval.
- Use the linked engineering preset. Commit the proposal, specifications, design and tasks before implementation. Keep technical decisions in the change directory.
- Give each scenario one Given, one When and one Then. Use the same ID in the issue, scenario heading, Playwright tag and PR results table.
- Demonstrate a failing check first. If a business rule changes, pause the affected work until product approves the revised criterion in the issue. Update the issue first, then the plan and tests.
- Run `bun run check:specs`, `bun run lint` and `bun run test`. For browser checks use `bun run test:playwright`, which builds against isolated SQLite. The normal application build initializes PostgreSQL.
- Use Conventional Commits. Link the issue, report any skipped checks and wait for human approval before merging. Archive the change on a follow-up branch after merge.
