import { existsSync } from "node:fs";
import path from "node:path";
import baseCatalog from "../../artifacts/catalog";
import { buildCatalogImportGraph, legacyBooksToImportRecords } from "../../src/db/catalog/importer";
import { importCatalogGraphSqlite, migrateCatalogSqlite, openCatalogSqlite } from "../../src/db/catalog/sqlite-rebuild";

const target = path.resolve(".next-playwright", "playwright-runtime.sqlite");
if (process.env.BUKIE_DB_DRIVER !== "sqlite" || process.env.BUKIE_SQLITE_PATH !== target
    || existsSync(target) || process.env.VERCEL_ENV) {
  throw new Error("Expected an empty, isolated Playwright target");
}
const graph = buildCatalogImportGraph(legacyBooksToImportRecords(baseCatalog));
const { raw } = openCatalogSqlite(target);
try {
  migrateCatalogSqlite(raw);
  raw.transaction(() => importCatalogGraphSqlite(raw, graph)).immediate();
} finally {
  raw.close();
}
