import { expect, it } from "vitest";
import baseCatalog from "../../../../artifacts/catalog";
import {
  buildCatalogImportGraph,
  legacyBooksToImportRecords,
} from "../importer";
import { dune } from "./dune";
import { hobbit } from "./hobbit";

const records = legacyBooksToImportRecords(
  baseCatalog.filter((book) => ["Dune", "The Hobbit"].includes(book.title)),
);
it("stores exact editions and both introductions before any reader supplement", () => {
  const graph = buildCatalogImportGraph(records);
  const edition = graph.editions.find((row) => row.id === dune.editionId);
  expect(edition?.publicationDate).toBe("1990-09-01");
  expect(edition).toMatchObject({
    publicationPrecision: "day",
    publicationSortDate: "1990-09-01",
    pages: 896,
    format: "paperback",
  });
  expect(
    graph.editionIdentifiers.filter((row) => row.editionId === dune.editionId),
  ).toHaveLength(1);
  expect(graph.languages.filter((row) => row.tag === "en")).toHaveLength(1);
  for (const record of [dune, hobbit]) {
    const work = graph.works.find((row) => row.id === record.workId);
    expect(work?.firstPublicationDate).toBe(record.original.date);
    expect(
      String(work?.description).split(/\s+/).length,
    ).toBeGreaterThanOrEqual(80);
    const head = graph.fieldResolutionHeads.find(
      (h) => h.entityId === record.workId && h.fieldKey === "work.description",
    );
    const resolution = graph.fieldResolutions.find(
      (row) => row.id === head?.resolutionId,
    );
    expect(resolution?.previousResolutionId).toBeTruthy();
    const evidence = graph.fieldObservations.find(
      (o) => o.id === resolution?.selectedObservationId,
    );
    expect(evidence?.provenanceKind).toBe("curated");
    expect(JSON.parse(String(evidence?.valueJson))).toBe(work?.description);
  }
  const current = graph.fieldResolutionHeads.find(
    (h) =>
      h.entityId === dune.editionId &&
      h.fieldKey === "edition.publication_date",
  );
  const prior = graph.fieldResolutions.find(
    (r) => r.id === current?.resolutionId,
  )?.previousResolutionId;
  const old = graph.fieldResolutions.find((r) => r.id === prior);
  expect(
    graph.fieldObservations.find((o) => o.id === old?.selectedObservationId)
      ?.valueJson,
  ).toBe('{"date":"1965","precision":"year"}');
});

it("refuses a mismatched identifier, legacy date or changed teaser", () => {
  for (const patch of [
    { isbn: "9780345339683" },
    { publicationDate: "1971" },
    { description: "Newer correction" },
  ]) {
    expect(() =>
      buildCatalogImportGraph(
        records.map((row) =>
          row.title === "Dune" ? { ...row, ...patch } : row,
        ),
      ),
    ).toThrow();
  }
});
