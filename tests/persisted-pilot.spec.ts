import path from "node:path";
import { expect, test } from "@playwright/test";
import Database from "better-sqlite3";

const dune = "/books/7adeda04-34e2-5a7d-a101-de0578138b29";
const period = "/api/books/page?q=Dune&period=1950-1999&sort=publication";
test("compare the novel with the Ace edition and find it by publication", {
  tag: ["@BUK-161-AC01", "@BUK-161-AC02"],
}, async ({ page, request }) => {
  await page.goto(dune);
  await expect(page.getByText("First published 1965")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Book details" }),
  ).toContainText("1990-09-01");
  const data = await (await request.get(period)).json();
  expect(data.total).toBe(1);
  expect(data.items).toHaveLength(1);
  expect(data.items[0].preferredEdition.publication).toEqual({
    date: "1990-09-01",
    precision: "day",
  });
  await page.goto("/?q=Dune&period=1950-1999&sort=publication");
  await expect(page.getByText("1 of 1 books shown")).toBeVisible();
});

test("withdraw the paperback date independently of the novel", {
  tag: ["@BUK-161-AC04", "@BUK-150-AC01", "@BUK-150-AC04"],
}, async ({ page, request, baseURL }) => {
  const target = path.resolve(".next-playwright/playwright-runtime.sqlite");
  test.skip(
    !baseURL?.startsWith("http://127.0.0.1:") ||
      process.env.BUKIE_DB_DRIVER !== "sqlite" ||
      process.env.BUKIE_SQLITE_PATH !== target,
    "Requires the isolated SQLite runner",
  );
  const db = new Database(target, { fileMustExist: true });
  try {
    const row = db
      .prepare(`select r.selected_observation_id as id from field_resolution_heads h
      join field_resolutions r on r.id=h.resolution_id join edition_identifiers i on i.edition_id=h.entity_id
      where h.field_key='edition.publication_date' and i.value_normalized='9780441172719'`)
      .get() as { id: string };
    const update = db.prepare(
      "update field_observations set state=? where id=? and state=?",
    );
    expect(update.run("withdrawn", row.id, "active").changes).toBe(1);
    try {
      await page.goto(dune);
      await expect(page.getByText("First published 1965")).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Book details" })
          .getByText("Published", { exact: true }),
      ).toHaveCount(0);
      expect(await (await request.get(period)).json()).toMatchObject({
        total: 0,
        items: [],
      });
      const json = JSON.parse(
        await page.locator('script[type="application/ld+json"]').innerText(),
      );
      expect(json.workExample[0]).not.toHaveProperty("datePublished");
    } finally {
      update.run("active", row.id, "withdrawn");
    }
  } finally {
    db.close();
  }
});
