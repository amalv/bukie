import { existsSync } from "node:fs";
import path from "node:path";
import baseCatalog from "../../artifacts/catalog";
import { modelDescriptionFixture } from "../../src/db/catalog/enrichment/descriptions/fixtures";
import { hobbit, hobbitDraft } from "../../src/db/catalog/enrichment/hobbit";
import { applyPrintReview } from "../../src/db/catalog/enrichment/reviewed-print";
import { buildCatalogImportGraph, legacyBooksToImportRecords } from "../../src/db/catalog/importer";
import { importCatalogGraphSqlite, migrateCatalogSqlite, openCatalogSqlite } from "../../src/db/catalog/sqlite-rebuild";
import { validateCatalogImportGraph } from "../../src/db/catalog/validate-graph";

// Simulate independent review in a new local acceptance database only.
// Fixture metrics and review identity must never enter runtime seeds.
const target = path.resolve(".data", "catalog-targets", "playwright-runtime.sqlite");
if (process.env.BUKIE_DB_DRIVER !== "sqlite" || process.env.BUKIE_SQLITE_PATH !== target
    || existsSync(target) || process.env.VERCEL_ENV) {
  throw new Error("Expected an empty, isolated Playwright target");
}
const graph = buildCatalogImportGraph(legacyBooksToImportRecords(baseCatalog), {
  throughDiagnosticFive: true,
});
applyPrintReview(graph, {
  ...hobbit,
  introduction: {
    draft: hobbitDraft,
    digest: "ca7615a5654381f7578525626e0a0b2d7cf9b2e5eef718feaaa907302d9f2a67",
    reviewer: "test:independent-reviewer",
    model: modelDescriptionFixture().model,
  },
});
validateCatalogImportGraph(graph);
const { raw } = openCatalogSqlite(target);
try {
  migrateCatalogSqlite(raw);
  raw.transaction(() => importCatalogGraphSqlite(raw, graph)).immediate();
} finally {
  raw.close();
}
