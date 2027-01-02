import { expect, it } from "vitest";
import baseCatalog from "../../../../artifacts/catalog";
import {
  buildCatalogImportGraph,
  legacyBooksToImportRecords,
} from "../importer";
import { createCatalogRepository } from "../repository";
import {
  importCatalogGraphSqlite,
  migrateCatalogSqlite,
  openCatalogSqlite,
} from "../sqlite-rebuild";
import { withReaderPilot } from "./reader-pilot";

const books = [
  {
    title: "Moby-Dick",
    author: "Herman Melville",
    year: "1851",
    isbn: "9780142437247",
    pages: 720,
    date: "2002-12-31",
    publisher: "Penguin Classics",
    marker: "Ishmael",
  },
  {
    title: "Faithful Place",
    author: "Tana French",
    year: "2010",
    isbn: "9780143119494",
    pages: 416,
    date: "2011-06-28",
    publisher: "Penguin Books",
    marker: "third Dublin Murder Squad",
  },
  {
    title: "Born a Crime",
    author: "Trevor Noah",
    year: "2016",
    isbn: "9780399588198",
    pages: 336,
    date: "2019-02-12",
    publisher: "One World",
    marker: "apartheid",
  },
];
const records = legacyBooksToImportRecords(
  baseCatalog.filter((book) =>
    ["Dune", "The Hobbit", ...books.map((b) => b.title)].includes(book.title),
  ),
);
it("retains the selected year and stores each introduction separately from the reviewed print evidence", () => {
  const graph = buildCatalogImportGraph(records);
  for (const book of books) {
    const work = graph.works.find((w) => w.preferredTitle === book.title);
    expect(work?.description).toContain(book.marker);
    expect(work?.firstPublicationDate).toBe(book.year);
    expect(
      graph.editions.find((e) => e.id === work?.preferredEditionId),
    ).toMatchObject({
      publicationDate: book.date,
      pages: book.pages,
      format: "paperback",
    });
    expect(
      graph.editionIdentifiers.filter(
        (i) => i.editionId === work?.preferredEditionId,
      ),
    ).toMatchObject([{ valueNormalized: book.isbn, isPrimary: true }]);
    const source = (id: unknown, key: string) => {
      const head = graph.fieldResolutionHeads.find(
        (h) => h.fieldKey === key && h.entityId === id,
      );
      const r = graph.fieldResolutions.find(
        (row) => row.id === head?.resolutionId,
      );
      const obs = graph.fieldObservations.find(
        (o) => o.id === r?.selectedObservationId,
      );
      return graph.sourceRecords.find((s) => s.id === obs?.sourceRecordId);
    };
    expect(
      String(source(work?.id, "work.first_publication_date")?.sourceRevision),
    ).toMatch(/recorded-2026/);
    const copy = source(work?.id, "work.description");
    expect(JSON.parse(String(copy?.payloadJson)).decision).toMatchObject({
      state: "eligible",
      text: work?.description,
      actor: "system:description-gates",
    });
    expect(copy?.id).not.toBe(
      source(work?.preferredEditionId, "edition.pages")?.id,
    );
  }
  expect(graph.languages.filter((row) => row.tag === "en")).toHaveLength(1);
});

it("supplements only pristine editions on older databases and respects a stored correction", async () => {
  const { raw } = openCatalogSqlite(":memory:");
  try {
    migrateCatalogSqlite(raw);
    const old = buildCatalogImportGraph(records, {
      throughDiagnosticFive: true,
    });
    importCatalogGraphSqlite(raw, old);
    const executor = {
      dialect: "sqlite" as const,
      async query<T extends Record<string, unknown>>(
        sql: string,
        params: unknown[] = [],
      ) {
        return raw.prepare(sql).all(...params) as T[];
      },
    };
    const repo = createCatalogRepository(executor);
    for (const book of books) {
      const id = String(
        old.works.find((w) => w.preferredTitle === book.title)?.id,
      );
      const work = await repo.getWorkDetail(id);
      if (!work?.preferredEdition) throw new Error("Missing work");
      const result = await withReaderPilot(work, executor);
      expect(result.description).toContain(book.marker);
      expect(result.preferredEdition?.pages).toBe(book.pages);
      expect(result.preferredEdition?.identifiers[0].value).toBe(book.isbn);
      expect(result.preferredEdition?.publication).toBeUndefined();
      expect(result.preferredEdition?.cover).toBeUndefined();
      const changed = await withReaderPilot(
        { ...work, preferredEdition: { ...work.preferredEdition, pages: 100 } },
        executor,
      );
      expect(changed.preferredEdition?.identifiers).toHaveLength(0);
      expect(changed.publisherUrl).toBeUndefined();
      expect((await repo.getWorkDetail(id))?.description).toBeUndefined();
    }
  } finally {
    raw.close();
  }
});
it("refuses a conflicting identifier or changed creator", () => {
  for (const patch of [
    { isbn: "9780441172719" },
    { authors: [{ name: "Other writer" }] },
  ]) {
    expect(() =>
      buildCatalogImportGraph(
        records.map((row) =>
          row.title === "Faithful Place" ? { ...row, ...patch } : row,
        ),
      ),
    ).toThrow();
  }
});
