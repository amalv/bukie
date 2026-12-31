import { existsSync } from "node:fs";
import path from "node:path";
import baseCatalog from "../../artifacts/catalog";
import { modelDescriptionFixture } from "../../src/db/catalog/enrichment/descriptions/fixtures";
import { hobbit, hobbitDraft, hobbitRecordKey } from "../../src/db/catalog/enrichment/hobbit";
import { reviewedIntroduction } from "../../src/db/catalog/enrichment/introduction";
import { buildCatalogImportGraph, legacyBooksToImportRecords } from "../../src/db/catalog/importer";
import { importCatalogGraphSqlite, migrateCatalogSqlite, openCatalogSqlite } from "../../src/db/catalog/sqlite-rebuild";

// Simulate independent review in a new local acceptance database only.
// Fixture metrics and review identity must never enter runtime seeds.
const target = path.resolve(".next-playwright", "playwright-runtime.sqlite");
if (process.env.BUKIE_DB_DRIVER !== "sqlite" || process.env.BUKIE_SQLITE_PATH !== target
    || existsSync(target) || process.env.VERCEL_ENV) {
  throw new Error("Expected an empty, isolated Playwright target");
}
// Exercise the reader's approved state without teaching the production
// importer to promote a model candidate by accepting a reviewer string.
const description = reviewedIntroduction(
  hobbit.workId,
  {
    draft: hobbitDraft,
    digest: "ca7615a5654381f7578525626e0a0b2d7cf9b2e5eef718feaaa907302d9f2a67",
    reviewer: "test:independent-reviewer",
    model: modelDescriptionFixture().model,
  },
  hobbit.retrievedAt,
);
const books = baseCatalog.map((book) =>
  book.id === hobbitRecordKey ? { ...book, description } : book,
);
const graph = buildCatalogImportGraph(legacyBooksToImportRecords(books));
const { raw } = openCatalogSqlite(target);
try {
  migrateCatalogSqlite(raw);
  raw.transaction(() => importCatalogGraphSqlite(raw, graph)).immediate();
} finally {
  raw.close();
}
