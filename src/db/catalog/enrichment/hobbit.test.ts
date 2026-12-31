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
import { modelDescriptionFixture } from "./descriptions/fixtures";
import { hobbit, hobbitDraft } from "./hobbit";
import { reviewedIntroduction } from "./introduction";
import { applyPrintReview } from "./reviewed-print";

const workId = "6c05761a-fc8b-53a1-a162-0c2530655735";

it("keeps the original year independent of the selected paperback", async () => {
  const graph = buildCatalogImportGraph(
    legacyBooksToImportRecords(baseCatalog),
  );
  const before = buildCatalogImportGraph(
    legacyBooksToImportRecords(baseCatalog),
    {
      throughDiagnosticFive: true,
    },
  );
  const unrelated = (catalog: typeof graph) => ({
    works: catalog.works.filter((row) => row.id !== workId),
    editions: catalog.editions.filter((row) => row.workId !== workId),
    covers: catalog.coverAssets,
    authors: catalog.workAuthors,
    categories: catalog.workCategories,
  });
  expect(unrelated(graph)).toEqual(unrelated(before));
  const work = graph.works.find((row) => row.id === workId);
  expect(work?.firstPublicationDate).toBe("1937");
  const edition = graph.editions.find(
    (row) => row.id === work?.preferredEditionId,
  );
  expect(edition).toMatchObject({
    workId,
    publicationDate: "1986-07-12",
    format: "paperback",
    pages: 320,
  });
  expect(
    graph.editionIdentifiers.find((row) => row.editionId === edition?.id)
      ?.valueNormalized,
  ).toBe("9780345339683");
  expect(work?.description).toBeNull();
  const prior = graph.fieldResolutionHeads.find(
    (h) => h.fieldKey === "edition.pages" && h.entityId === edition?.id,
  );
  const current = graph.fieldResolutions.find(
    (row) => row.id === prior?.resolutionId,
  );
  expect(
    graph.fieldResolutions.find(
      (row) => row.id === current?.previousResolutionId,
    )?.state,
  ).toBe("missing");
  const { raw } = openCatalogSqlite(":memory:");
  try {
    migrateCatalogSqlite(raw);
    raw.transaction(() => importCatalogGraphSqlite(raw, graph)).immediate();
    const repo = createCatalogRepository({
      dialect: "sqlite",
      async query<T extends Record<string, unknown>>(
        statement: string,
        parameters: unknown[] = [],
      ) {
        return raw.prepare(statement).all(...parameters) as T[];
      },
    });
    const detail = await repo.getWorkDetail(workId);
    expect(detail?.cover?.identityScope).toBe("work");
    expect(detail?.preferredEdition?.cover).toBeUndefined();
    expect(detail?.preferredEdition?.pages).toBe(320);
    expect(detail?.description).toBeUndefined();
    raw.exec("savepoint withdrawn");
    raw
      .prepare("update source_records set state='withdrawn' where record_key=?")
      .run(hobbit.revision);
    const withdrawn = await repo.getWorkDetail(workId);
    expect(withdrawn?.preferredEdition?.pages).toBeUndefined();
    expect(withdrawn?.firstPublication).toBeUndefined();
    expect(withdrawn?.preferredEdition?.identifiers).toEqual([]);
    expect(withdrawn?.cover).toBeUndefined();
    expect(withdrawn?.preferredEdition?.cover).toBeUndefined();
    raw.exec("rollback to withdrawn");
    raw
      .prepare(
        "update metadata_sources set asset_policy='{}' where key='legacy_catalog'",
      )
      .run();
    expect((await repo.getWorkDetail(workId))?.cover).toBeUndefined();
  } finally {
    raw.close();
  }
}, 30000);

it("refuses identity drift, invalid identifiers and conflicting evidence", () => {
  const input = legacyBooksToImportRecords(
    baseCatalog.filter((book) => book.title === "The Hobbit"),
  );
  const baseline = buildCatalogImportGraph(input, {
    includeApprovedPromotions: false,
  });
  expect(() =>
    applyPrintReview(baseline, { ...hobbit, author: "Another author" }),
  ).toThrow(/baseline/);
  expect(() =>
    applyPrintReview(baseline, {
      ...hobbit,
      paperback: { ...hobbit.paperback, isbn: "9780345339684" },
    }),
  ).toThrow(/baseline/);
  applyPrintReview(baseline, hobbit);
  expect(() => applyPrintReview(baseline, hobbit)).toThrow(/baseline/);
});

it("binds independent copy review to the work and exact draft", () => {
  const review = {
    draft: hobbitDraft,
    reviewer: "test:independent-reviewer",
    model: modelDescriptionFixture().model,
    digest: "ca7615a5654381f7578525626e0a0b2d7cf9b2e5eef718feaaa907302d9f2a67",
  };
  expect(reviewedIntroduction(workId, review, hobbit.retrievedAt)).toContain(
    "They need a burglar.",
  );
  for (const stale of [
    { ...review, reviewer: hobbitDraft.editor },
    { ...review, draft: { ...hobbitDraft, sentences: [] } },
  ]) {
    expect(() =>
      reviewedIntroduction(workId, stale, hobbit.retrievedAt),
    ).toThrow(/review/);
  }
  expect(() =>
    reviewedIntroduction("unrelated-work", review, hobbit.retrievedAt),
  ).toThrow(/review/);
});
