import path from "node:path";
import { expect, test } from "@playwright/test";
import Database from "better-sqlite3";
import { hashCanonicalJson } from "../src/db/catalog/identity";

test("a reviewed paperback shows only the confirmed month", {
  tag: "@BUK-150-AC03",
}, async ({ baseURL, page, request }) => {
  const localPath = path.resolve(
    ".data/catalog-targets/playwright-runtime.sqlite",
  );
  test.skip(
    !baseURL?.startsWith("http://127.0.0.1:") ||
      process.env.BUKIE_DB_DRIVER !== "sqlite" ||
      process.env.BUKIE_SQLITE_PATH !== localPath,
    "Requires the isolated SQLite runner",
  );
  const db = new Database(localPath, { fileMustExist: true });
  const reviewed = { date: "2003-04", precision: "month" };
  try {
    const { workId, editionId, observationId } = db
      .prepare(`
      select e.work_id as workId, e.id as editionId, r.selected_observation_id as observationId
      from edition_identifiers i join editions e on e.id = i.edition_id
      join field_resolution_heads h on h.entity_type = 'edition'
        and h.entity_id = e.id and h.field_key = 'edition.publication_date'
      join field_resolutions r on r.id = h.resolution_id
      where i.scheme = 'isbn13' and i.value_normalized = '9780441172719'
    `)
      .get() as { workId: string; editionId: string; observationId: string };

    // The server reads from another connection. Commit the synthetic fixture
    // and keep connection-local snapshots to undo it after the browser request.
    db.transaction(() => {
      db.prepare(
        "create temp table prior_edition as select * from editions where id = ?",
      ).run(editionId);
      db.prepare(
        "create temp table prior_observation as select * from field_observations where id = ?",
      ).run(observationId);
      db.prepare(`update field_observations set provenance_kind = 'curated',
        actor_ref = 'system:playwright', reason = 'Isolated precision fixture',
        value_json = ?, comparison_hash = ? where id = ?`).run(
        JSON.stringify(reviewed),
        hashCanonicalJson(reviewed),
        observationId,
      );
      db.prepare(`update editions set publication_date = ?, publication_precision = ?,
        publication_sort_date = ? where id = ?`).run(
        reviewed.date,
        reviewed.precision,
        `${reviewed.date}-01`,
        editionId,
      );
    })();
    try {
      await page.goto(`/books/${workId}`);
      const row = page
        .getByRole("region", { name: "Book details" })
        .locator("dl > div")
        .filter({ has: page.getByText("Published", { exact: true }) });
      await expect(row.locator("dd")).toHaveText(reviewed.date);
      await expect(page.getByText(/^First published/i)).toHaveCount(0);
      const data = JSON.parse(
        (await page
          .locator('script[type="application/ld+json"]')
          .textContent()) ?? "",
      );
      expect(data.workExample[0].datePublished).toBe(reviewed.date);
      const filtered = await request.get(
        "/api/books/page?q=Dune&period=2000-2009&sort=publication",
      );
      expect(
        (await filtered.json()).items[0].preferredEdition.publication,
      ).toEqual(reviewed);
    } finally {
      db.transaction(() => {
        db.exec(`update editions set (publication_date, publication_precision, publication_sort_date) =
          (select publication_date, publication_precision, publication_sort_date from prior_edition)
          where id = (select id from prior_edition);
          update field_observations set (provenance_kind, actor_ref, reason, value_json, comparison_hash) =
          (select provenance_kind, actor_ref, reason, value_json, comparison_hash from prior_observation)
          where id = (select id from prior_observation);`);
      })();
    }
  } finally {
    db.close();
  }
});
