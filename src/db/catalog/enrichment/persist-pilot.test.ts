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
    [
      "Dune",
      "The Hobbit",
      "Foundation",
      "Moby-Dick",
      "Born a Crime",
      "Faithful Place",
    ].includes(book.title),
  ),
);
const temporary: string[] = [];
afterEach(() => {
  for (const path of temporary.splice(0))
    rmSync(path, { recursive: true, force: true });
});

function setup(previous: boolean | "pair") {
  const dir = mkdtempSync(join(tmpdir(), "bukie-pilot-"));
  temporary.push(dir);
  const sqlitePath = join(dir, "catalog-test.sqlite");
  const input = { rawTarget: `sqlite:${sqlitePath}`, confirmDisposable: true };
  const graph = buildCatalogImportGraph(records, {
    throughDiagnosticFive: previous !== "pair",
    throughTwoBookPilot: previous === "pair",
  });
  if (previous === true) applyPrintReview(graph, hobbit);
  const before = rebuildCatalogSqlite({ sqlitePath, graph }).hash;
  return { sqlitePath, input, before };
}

it.each([
  false,
  true,
  "pair" as const,
])("rehearses the same import from prior states (Hobbit %s)", async (previous) => {
  const { sqlitePath, input, before } = setup(previous);
  const { raw } = openCatalogSqlite(sqlitePath);
  try {
    if (previous === "pair") {
      raw.exec(`create trigger unchanged_work before update on works
        when old.preferred_title in ('Dune','The Hobbit')
        begin select raise(abort,'unexpected work update'); end;
        create trigger unchanged_edition before update on editions
        when old.pages is not null
        begin select raise(abort,'unexpected edition update'); end;`);
    }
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
      "update works set first_publication_date='1995', first_publication_sort_date='1995-01-01' where preferred_title='Moby-Dick'",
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
