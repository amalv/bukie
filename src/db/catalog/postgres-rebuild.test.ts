import postgres from "postgres";
import { describe, expect, it } from "vitest";
import baseCatalog from "@/../artifacts/catalog";
import { persistPilot } from "./enrichment/persist-pilot";
import {
  buildCatalogImportGraph,
  legacyBooksToImportRecords,
} from "./importer";
import {
  catalogPostgresSnapshot,
  rebuildCatalogPostgres,
} from "./postgres-rebuild";
import { resolveRebuildTarget } from "./rebuild-safety";
import {
  type CatalogQueryExecutor,
  createCatalogRepository,
} from "./repository";

const isolatedUrl = process.env.CATALOG_TEST_POSTGRES_URL;

describe.skipIf(!isolatedUrl)("Postgres normalized catalog rebuild", () => {
  it("creates, rebuilds, and rolls back deterministically on an isolated target", async () => {
    const target = resolveRebuildTarget({
      rawTarget: `postgres:${isolatedUrl}`,
      confirmDisposable: true,
      env: { NODE_ENV: "test" },
    });
    if (target.driver !== "postgres") {
      throw new Error("Expected an isolated Postgres target");
    }
    const graph = buildCatalogImportGraph(
      legacyBooksToImportRecords(baseCatalog),
    );
    await rebuildCatalogPostgres({ url: target.url, graph });
    const first = await catalogPostgresSnapshot(target.url);
    await rebuildCatalogPostgres({ url: target.url, graph });
    const second = await catalogPostgresSnapshot(target.url);
    expect(second.hash).toBe(first.hash);

    const previous = buildCatalogImportGraph(
      legacyBooksToImportRecords(baseCatalog),
      { throughDiagnosticFive: true },
    );
    await rebuildCatalogPostgres({ url: target.url, graph: previous });
    const pilot = {
      rawTarget: `postgres:${target.url}`,
      confirmDisposable: true,
    };
    await expect(persistPilot(pilot)).resolves.toBe("would-update");
    await expect(persistPilot({ ...pilot, apply: true })).resolves.toBe(
      "updated",
    );
    await expect(persistPilot({ ...pilot, apply: true })).resolves.toBe(
      "current",
    );
    expect((await catalogPostgresSnapshot(target.url)).hash).toBe(first.hash);
    expect(second.tables.works).toHaveLength(500);
    expect(second.tables.editions).toHaveLength(500);

    await expect(
      rebuildCatalogPostgres({
        url: target.url,
        graph,
        failAfterTable: "editions",
      }),
    ).rejects.toThrow("Forced catalog importer failure after editions");
    expect((await catalogPostgresSnapshot(target.url)).hash).toBe(first.hash);

    const client = postgres(target.url, { max: 1 });
    try {
      const executor: CatalogQueryExecutor = {
        dialect: "postgres",
        async query<T extends Record<string, unknown>>(
          statement: string,
          parameters: unknown[] = [],
        ) {
          const rows = await client.unsafe(statement, parameters as never[]);
          return [...rows] as unknown as T[];
        },
      };
      const repository = createCatalogRepository(executor);
      const hobbit = await repository.getWorkDetail(
        "6c05761a-fc8b-53a1-a162-0c2530655735",
      );
      expect(hobbit).toMatchObject({
        firstPublication: { date: "1937" },
        preferredEdition: {
          publication: { date: "1986-07-12" },
          pages: 320,
          identifiers: [{ value: "9780345339683" }],
        },
        cover: { identityScope: "work", rightsCleared: false },
      });
      expect(hobbit?.preferredEdition?.cover).toBeUndefined();
      const dune = await repository.listWorkSummaries({
        q: "Dune",
        sort: "title",
      });
      expect(dune.length).toBeGreaterThan(0);
      const detail = await repository.getWorkDetail(dune[0].id);
      expect(detail?.id).toBe(dune[0].id);
      expect(
        detail?.provenance.find(
          (item) => item.field === "work.preferred_title",
        ),
      ).toMatchObject({
        state: "present",
        evidence: {
          sourceKey: "legacy_catalog",
          sourceApproval: "approved",
          kind: "imported",
          eligible: true,
        },
      });
      expect(
        detail?.provenance.find(
          (item) => item.field === "work.preferred_edition",
        ),
      ).toMatchObject({
        state: "present",
        evidence: {
          sourceKey: "bukie_derivation",
          kind: "derived",
          eligible: true,
        },
      });
      expect(JSON.stringify(detail)).not.toMatch(/rating|trending/i);
      const firstPage = await repository.pageWorkSummaries({
        query: { sort: "title" },
        limit: 7,
      });
      const secondPage = await repository.pageWorkSummaries({
        query: { sort: "title" },
        limit: 7,
        after: firstPage.nextCursor,
      });
      expect(
        new Set(
          [...firstPage.items, ...secondPage.items].map((work) => work.id),
        ).size,
      ).toBe(14);

      const combined = await repository.pageWorkSummaries({
        query: {
          q: "Dune",
          category: "science-fiction",
          period: "1950-1999",
          sort: "publication",
        },
        limit: 10,
      });
      expect(dune[0].preferredEdition?.publication?.date).toBe("1990-09-01");
      expect(detail?.preferredEdition?.publication?.date).toBe("1990-09-01");
      expect(detail?.preferredEdition?.pages).toBe(896);
      expect(detail?.description).toContain("Paul Atreides");
      expect(hobbit?.description).toContain("They need a burglar.");
      expect(combined).toMatchObject({ total: 1, items: [{ id: detail?.id }] });
      for (const [title, year, isbn, publication] of [
        ["Moby-Dick", "1851", "9780142437247", "2002-12-31"],
        ["Faithful Place", "2010", "9780143119494", "2011-06-28"],
        ["Born a Crime", "2016", "9780399588198", "2019-02-12"],
      ]) {
        const page = await repository.pageWorkSummaries({
          query: {
            q: title,
            sort: "publication",
            period: year === "1851" ? "2000-2009" : "2010-2019",
          },
          limit: 10,
        });
        expect(page.total).toBe(1);
        const item = await repository.getWorkDetail(page.items[0].id);
        expect(item).toMatchObject({
          title,
          firstPublication: { date: year },
          cover: { identityScope: "work" },
          preferredEdition: {
            identifiers: [{ value: isbn }],
            publication: { date: publication },
          },
        });
        expect(item?.preferredEdition?.cover).toBeUndefined();
      }
      const confirmed = await repository.listWorkSummaries({
        q: "Neuromancer",
        period: "1950-1999",
        sort: "publication",
      });
      expect(confirmed[0]?.preferredEdition?.publication?.date).toBe("1984");

      for (const sort of ["title", "added", "publication"] as const) {
        const expected = await repository.listWorkSummaries({ sort });
        const actual: string[] = [];
        let after: string | undefined;
        do {
          const page = await repository.pageWorkSummaries({
            query: { sort },
            after,
            limit: 37,
          });
          actual.push(...page.items.map((work) => work.id));
          after = page.nextCursor;
        } while (after);
        expect(actual).toEqual(expected.map((work) => work.id));
      }

      const byPublication = await repository.listWorkSummaries({
        sort: "publication",
      });
      const firstMissing = byPublication.findIndex(
        (work) => !work.preferredEdition?.publication,
      );
      expect(firstMissing).toBeGreaterThan(0);
      expect(
        byPublication
          .slice(firstMissing)
          .every((work) => !work.preferredEdition?.publication),
      ).toBe(true);
      const invalidCursorPage = await repository.pageWorkSummaries({
        query: { sort: "publication" },
        after: "invalid",
        limit: 7,
      });
      expect(invalidCursorPage.items.map((work) => work.id)).toEqual(
        byPublication.slice(0, 7).map((work) => work.id),
      );

      const sourceFilterPage = await repository.pageWorkSummaries({
        query: { category: "science-fiction", sort: "title" },
        limit: 50,
      });
      const expectedFantasyPage = await repository.pageWorkSummaries({
        query: { category: "fantasy", sort: "title" },
        limit: 7,
      });
      const mismatchedFilterPage = await repository.pageWorkSummaries({
        query: { category: "fantasy", sort: "title" },
        after: sourceFilterPage.nextCursor,
        limit: 7,
      });
      expect(mismatchedFilterPage.items.map((work) => work.id)).toEqual(
        expectedFantasyPage.items.map((work) => work.id),
      );
    } finally {
      await client.end({ timeout: 5_000 });
    }
  }, 120_000);
});
