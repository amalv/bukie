import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import baseCatalog from "../../../../artifacts/catalog";
import {
  buildCatalogImportGraph,
  legacyBooksToImportRecords,
} from "../importer";
import {
  catalogSqliteSnapshot,
  openCatalogSqlite,
  rebuildCatalogSqlite,
} from "../sqlite-rebuild";
import { hobbit } from "./hobbit";
import { persistPilot } from "./persist-pilot";
import { applyPrintReview } from "./reviewed-print";

const records = legacyBooksToImportRecords(
  baseCatalog.filter((book) =>
    ["Dune", "The Hobbit", "Foundation"].includes(book.title),
  ),
);
const temporary: string[] = [];
afterEach(() => {
  for (const path of temporary.splice(0))
    rmSync(path, { recursive: true, force: true });
});

function setup(previous: boolean) {
  const dir = mkdtempSync(join(tmpdir(), "bukie-pilot-"));
  temporary.push(dir);
  const sqlitePath = join(dir, "catalog-test.sqlite");
  const input = { rawTarget: `sqlite:${sqlitePath}`, confirmDisposable: true };
  const graph = buildCatalogImportGraph(records, {
    throughDiagnosticFive: true,
  });
  if (previous) applyPrintReview(graph, hobbit);
  const before = rebuildCatalogSqlite({ sqlitePath, graph }).hash;
  return { sqlitePath, input, before };
}

it.each([
  false,
  true,
])("rehearses the same import from either baseline (Hobbit %s)", async (previous) => {
  const { sqlitePath, input, before } = setup(previous);
  const { raw } = openCatalogSqlite(sqlitePath);
  try {
    await expect(persistPilot(input)).resolves.toBe("would-update");
    expect(catalogSqliteSnapshot(raw).hash).toBe(before);
    await expect(persistPilot({ ...input, apply: true })).resolves.toBe(
      "updated",
    );
    await expect(persistPilot({ ...input, apply: true })).resolves.toBe(
      "current",
    );
    const fresh = rebuildCatalogSqlite({
      sqlitePath: `${sqlitePath}.fresh`,
      graph: buildCatalogImportGraph(records),
    });
    expect(catalogSqliteSnapshot(raw).hash).toBe(fresh.hash);
  } finally {
    raw.close();
  }
});
it("rolls back interrupted writes and refuses changed records or permissions", async () => {
  const { sqlitePath, input, before } = setup(false);
  const { raw } = openCatalogSqlite(sqlitePath);
  try {
    raw.exec(
      "create trigger stop before update on field_resolution_heads begin select raise(abort,'interrupted'); end",
    );
    await expect(persistPilot({ ...input, apply: true })).rejects.toThrow(
      "interrupted",
    );
    expect(catalogSqliteSnapshot(raw).hash).toBe(before);
    raw.exec("drop trigger stop");
    for (const statement of [
      "update works set description='Correction' where preferred_title='Dune'",
      "update metadata_sources set approval_state='suspended' where key='bukie_curated'",
      "update field_observations set state='withdrawn' where field_key='edition.publication_date'",
    ]) {
      raw.exec(statement);
      const changed = catalogSqliteSnapshot(raw).hash;
      await expect(persistPilot({ ...input, apply: true })).rejects.toThrow(
        /baseline/,
      );
      expect(catalogSqliteSnapshot(raw).hash).toBe(changed);
      rebuildCatalogSqlite({
        sqlitePath,
        graph: buildCatalogImportGraph(records, {
          throughDiagnosticFive: true,
        }),
      });
    }
  } finally {
    raw.close();
  }
});
it("requires a confirmed disposable target", async () => {
  await expect(
    persistPilot({
      confirmDisposable: false,
      rawTarget: "sqlite:/tmp/catalog-test.sqlite",
      apply: true,
    }),
  ).rejects.toThrow(/confirm-disposable/);
});

it("refuses the configured runtime database even under a disposable filename", async () => {
  const { sqlitePath, input } = setup(true);
  vi.stubEnv("BUKIE_SQLITE_PATH", sqlitePath);
  try {
    await expect(persistPilot({ ...input, apply: true })).rejects.toThrow(
      /active SQLite/,
    );
  } finally {
    vi.unstubAllEnvs();
  }
});
