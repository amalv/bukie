# Tasks

## 1. Reproduce and specify

- [x] 1.1 Demonstrate a failing check for inherited edition dates before changing the reader.
- [x] 1.2 Cover BUK-150-AC01 and BUK-150-AC02 on book pages and in structured data, preserving BUK-145-AC01.
- [x] 1.3 Exercise BUK-150-AC03 with isolated reviewed evidence and BUK-150-AC04 with filtered catalog results.

## 2. Implement and verify

- [x] 2.1 Apply a shared publication rule to details, summaries, filters and publication cursors for the two ISBNs.
- [x] 2.2 Verify scope, projection consistency, pagination and recovery of a reviewed date. Document the read rule.
- [x] 2.3 Run strict OpenSpec validation, lint, unit checks, isolated Playwright and the acceptance checker.
- [x] 2.4 Address the PostgreSQL cursor type failure found by the rebuild test so the job can exercise all three catalog sort orders.
