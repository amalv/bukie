import { statSync } from "node:fs";
import Database from "better-sqlite3";
import postgres from "postgres";
import books from "../../../../artifacts/catalog";
import { getDbEnv } from "../../env";
import { canonicalJson } from "../identity";
import {
  buildCatalogImportGraph,
  type CatalogImportGraph,
  legacyBooksToImportRecords,
} from "../importer";
import { resolveRebuildTarget } from "../rebuild-safety";
import { assertPostgresExecutionTarget } from "./diagnostic-five-promotion-repository";
import { hobbit } from "./hobbit";
import { pilotSelections } from "./reader-pilot";
import { applyPrintReview } from "./reviewed-print";

type Row = Record<string, unknown>;
type Query = (sql: string, params: unknown[]) => Promise<Row[]>;

// Only identifiers from this fixed import graph enter SQL. Values are bound.
const scopes = {
  metadataSources: "id",
  works: "id",
  editions: "workId",
  authors: "id",
  workAuthors: "workId",
  categories: "id",
  workCategories: "workId",
  coverAssets: "id",
  editionCovers: "editionId",
  languages: "tag",
  publishers: "id",
  editionPublishers: "editionId",
  editionLanguages: "editionId",
  editionIdentifiers: "editionId",
  sourceRecords: "id",
  sourceRecordLinks: "sourceRecordId",
  fieldObservations: "entityId",
  fieldResolutions: "entityId",
  fieldResolutionHeads: "entityId",
} as const satisfies Partial<Record<keyof CatalogImportGraph, string>>;
type Table = keyof typeof scopes;
const tables = Object.keys(scopes) as Table[];
const column = (key: string) =>
  key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const json = (key: string) =>
  key.endsWith("Json") || key === "metadataPolicy" || key === "assetPolicy";

function versions() {
  const titles = new Set<string>(
    pilotSelections.map(({ record }) => record.title),
  );
  const records = legacyBooksToImportRecords(
    books.filter((book) => titles.has(book.title)),
  );
  const base = buildCatalogImportGraph(records, {
    throughDiagnosticFive: true,
  });
  const previous = structuredClone(base);
  applyPrintReview(previous, hobbit);
  const pair = buildCatalogImportGraph(records, { throughTwoBookPilot: true });
  const desired = buildCatalogImportGraph(records);
  if (
    desired.works.length !== pilotSelections.length ||
    desired.publishers.length !== pilotSelections.length
  )
    throw new Error("Incomplete pilot manifest");
  return { base, previous, pair, desired };
}

async function promote(query: Query, pg: boolean, apply: boolean) {
  const { base, previous, pair, desired } = versions();
  // Compare whole rows, including permissions, evidence and prior resolution
  // links. Refuse mixed revisions even if the visible text looks correct.
  async function snapshot() {
    const rows = {} as Record<Table, Row[]>;
    for (const table of tables) {
      const key = scopes[table];
      const refs = desired[table];
      const ids = [...new Set(refs.map((row) => row[key]))];
      const keys = Object.keys(refs[0]);
      const fields = keys
        .map((name) => `${column(name)} as "${name}"`)
        .join(",");
      const result = await query(
        `select ${fields} from ${column(table)} where ${column(key)} in (${ids.map(() => "?").join(",")})`,
        ids,
      );
      for (const row of result)
        for (const name of keys) {
          const value = row[name];
          if (value == null) continue;
          if (pg && json(name)) row[name] = canonicalJson(value);
          if (name === "isPrimary") row[name] = Boolean(value);
          if (
            name.endsWith("At") ||
            name === "refreshIntervalMs" ||
            name === "bytes"
          )
            row[name] = Number(value);
        }
      rows[table] = result;
    }
    return rows;
  }
  const signature = (rows: Row[]) =>
    canonicalJson(rows.map(canonicalJson).sort());
  function mismatch(rows: Record<Table, Row[]>, expected: CatalogImportGraph) {
    return tables.find(
      (table) => signature(rows[table]) !== signature(expected[table]),
    );
  }
  const current = await snapshot();
  if (!mismatch(current, desired)) return "current";
  const before = [pair, previous, base].find(
    (version) => !mismatch(current, version),
  );
  if (!before)
    throw new Error(
      "Unexpected pilot baseline. Verify existing evidence before retrying.",
    );
  if (!apply) return "would-update";

  async function insert(table: Table, row: Row) {
    const keys = Object.keys(row);
    const params = keys.map((k) =>
      pg && json(k) ? "cast(? as text)::jsonb" : "?",
    );
    await query(
      `insert into ${column(table)} (${keys.map(column).join(",")}) values (${params.join(",")})`,
      Object.values(row),
    );
  }
  async function update(
    table: Table,
    row: Row,
    fields: string[],
    where: string[],
  ) {
    const prior = current[table].find((candidate) =>
      where.every((key) => candidate[key] === row[key]),
    );
    if (prior && fields.every((key) => prior[key] === row[key])) return;
    const bind = (key: string) => `${column(key)}=?`;
    await query(
      `update ${column(table)} set ${fields.map(bind).join(",")} where ${where.map(bind).join(" and ")}`,
      [...fields, ...where].map((k) => row[k]),
    );
  }
  for (const table of [
    "languages",
    "publishers",
    "editionPublishers",
    "editionLanguages",
    "editionIdentifiers",
    "sourceRecords",
    "sourceRecordLinks",
    "fieldObservations",
    "fieldResolutions",
  ] as const) {
    const existing = new Set(before[table].map(canonicalJson));
    for (const row of desired[table])
      if (!existing.has(canonicalJson(row))) await insert(table, row);
  }
  const identity = ["entityType", "entityId", "fieldKey"];
  for (const row of desired.fieldResolutionHeads) {
    const head = before.fieldResolutionHeads.find((h) =>
      identity.every((key) => h[key] === row[key]),
    );
    if (!head) await insert("fieldResolutionHeads", row);
    else if (head.resolutionId !== row.resolutionId)
      await update("fieldResolutionHeads", row, ["resolutionId"], identity);
  }
  for (const row of desired.works)
    await update(
      "works",
      row,
      [
        "description",
        "firstPublicationDate",
        "firstPublicationPrecision",
        "firstPublicationSortDate",
        "updatedAt",
      ],
      ["id"],
    );
  for (const row of desired.editions)
    await update(
      "editions",
      row,
      [
        "publicationDate",
        "publicationPrecision",
        "publicationSortDate",
        "format",
        "pages",
        "updatedAt",
      ],
      ["id"],
    );
  if (mismatch(await snapshot(), desired))
    throw new Error("Incomplete pilot update");
  return "updated";
}

export async function persistPilot(input: {
  rawTarget?: string;
  confirmDisposable: boolean;
  apply?: boolean;
}) {
  if (process.env.VERCEL_ENV)
    throw new Error(
      "Pilot rehearsal requires a disposable local or test target",
    );
  const runtime = getDbEnv();
  const target = resolveRebuildTarget({
    ...input,
    env: { ...process.env, DATABASE_URL: runtime.postgresUrl },
  });
  const apply = input.apply === true;
  if (target.driver === "sqlite") {
    const active = statSync(runtime.sqlitePath, { throwIfNoEntry: false });
    const candidate = statSync(target.path);
    if (active && active.dev === candidate.dev && active.ino === candidate.ino)
      throw new Error("Cannot rehearse on the active SQLite database");
    const db = new Database(target.path, {
      fileMustExist: true,
      readonly: !apply,
    });
    try {
      db.pragma("foreign_keys = ON");
      db.exec(apply ? "begin immediate" : "begin");
      const result = await promote(
        async (sql, params) => {
          const stmt = db.prepare(sql);
          const args = params.map((v) =>
            typeof v === "boolean" ? Number(v) : v,
          );
          if (stmt.reader) return stmt.all(...args) as Row[];
          stmt.run(...args);
          return [];
        },
        false,
        apply,
      );
      db.exec("commit");
      return result;
    } finally {
      if (db.inTransaction) db.exec("rollback");
      db.close();
    }
  }
  assertPostgresExecutionTarget(target.url, { executionTarget: "disposable" });
  const client = postgres(target.url, { max: 1 });
  try {
    return await client.begin(
      apply
        ? "isolation level serializable"
        : "isolation level repeatable read read only",
      async (tx) => {
        if (apply)
          await tx.unsafe(
            `lock table ${tables.map(column).join(",")} in share row exclusive mode nowait`,
          );
        return promote(
          async (sql, params) => {
            let index = 0;
            return [
              ...(await tx.unsafe(
                sql.replaceAll("?", () => `$${++index}`),
                params as never[],
              )),
            ];
          },
          true,
          apply,
        );
      },
    );
  } finally {
    await client.end();
  }
}
