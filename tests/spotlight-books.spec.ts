import path from "node:path";
import { expect, test } from "@playwright/test";
import Database from "better-sqlite3";

const picks = [
  {
    title: "Moby-Dick",
    author: "Herman Melville",
    year: "1851",
    isbn: "9780142437247",
    pages: 720,
    date: "2002-12-31",
    publisher: "Penguin Classics",
    marker: "Ishmael",
    steps: 1,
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
    steps: 3,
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
    steps: 4,
  },
];

for (const [index, pick] of picks.entries()) {
  test(`follow ${pick.title} to its reviewed paperback`, {
    tag: [
      "@BUK-164-AC01",
      ["@BUK-164-AC02", "@BUK-164-AC03", "@BUK-164-AC04"][index],
      "@BUK-164-AC05",
    ],
  }, async ({ page, request }) => {
    await page.goto("/");
    const shelf = page.getByRole("region", { name: "Book spotlight" });
    for (let i = 0; i < pick.steps; i++)
      await shelf.getByRole("button", { name: "Next book" }).click();
    await shelf
      .getByRole("link", { name: "Open " + pick.title, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: pick.title, exact: true }),
    ).toBeVisible();
    await expect(page.getByText(pick.author, { exact: true })).toBeVisible();
    await expect(page.getByText("First published " + pick.year)).toBeVisible();
    await expect(
      page.getByRole("img", {
        name: "Cover of " + pick.title + " by " + pick.author,
      }),
    ).toBeVisible();
    const paragraph = page
      .getByRole("region", { name: "About the book" })
      .locator("p");
    await expect(paragraph).toContainText(pick.marker);
    const text = await paragraph.innerText();
    expect(text.split(/\s+/).length).toBeGreaterThanOrEqual(80);
    expect(text.split(/\s+/).length).toBeLessThanOrEqual(140);
    const details = page.getByRole("region", { name: "Book details" });
    for (const fact of [
      "English",
      "Paperback",
      pick.publisher,
      pick.pages + " pages",
      pick.date,
      pick.isbn,
    ])
      await expect(details.getByText(fact, { exact: true })).toBeVisible();
    const link = await details
      .getByRole("link", { name: /view at publisher/i })
      .getAttribute("href");
    expect(link).toMatch(
      new RegExp(
        "^https://www\\.penguinrandomhouse\\.com/books/.+/" + pick.isbn + "/$",
      ),
    );
    const json = await (
      await request.get("/api" + new URL(page.url()).pathname)
    ).json();
    expect(json.description).toBe(text);
    expect(json.cover).toMatchObject({
      identityScope: "work",
      rightsCleared: false,
    });
    expect(json.preferredEdition).not.toHaveProperty("cover");
    expect(json.preferredEdition.publication.date).toBe(pick.date);
    const schema = JSON.parse(
      await page.locator('script[type="application/ld+json"]').innerText(),
    );
    expect(schema.datePublished).toBe(pick.year);
    expect(schema.workExample[0].datePublished).toBe(pick.date);
  });
}

test("a withdrawn Moby-Dick date leaves the independent work intact", {
  tag: ["@BUK-164-AC06", "@BUK-145-AC01"],
}, async ({ baseURL, page, request }) => {
  const target = path.resolve(".next-playwright/playwright-runtime.sqlite");
  test.skip(
    !baseURL?.startsWith("http://127.0.0.1:") ||
      process.env.BUKIE_DB_DRIVER !== "sqlite" ||
      process.env.BUKIE_SQLITE_PATH !== target,
    "Requires the isolated SQLite runner",
  );
  const period =
    "/api/books/page?q=Moby-Dick&period=2000-2009&sort=publication";
  expect((await (await request.get(period)).json()).total).toBe(1);
  const db = new Database(target, { fileMustExist: true });
  try {
    const row = db
      .prepare(`select r.selected_observation_id as id from field_resolution_heads h
      join field_resolutions r on r.id=h.resolution_id join edition_identifiers i on i.edition_id=h.entity_id
      where h.field_key='edition.publication_date' and i.value_normalized='9780142437247'`)
      .get() as { id: string };
    const update = db.prepare(
      "update field_observations set state=? where id=? and state=?",
    );
    expect(update.run("withdrawn", row.id, "active").changes).toBe(1);
    try {
      await page.goto("/books/00a218bd-3005-59cd-9c23-13efb48abe5a");
      await expect(page.getByText("First published 1851")).toBeVisible();
      await expect(page.getByText("Published", { exact: true })).toHaveCount(0);
      await expect(
        page.getByRole("region", { name: "About the book" }),
      ).toContainText("Ishmael");
      const schema = JSON.parse(
        await page.locator('script[type="application/ld+json"]').innerText(),
      );
      expect(schema.workExample[0]).not.toHaveProperty("datePublished");
      expect((await (await request.get(period)).json()).total).toBe(0);
    } finally {
      update.run("active", row.id, "withdrawn");
    }
  } finally {
    db.close();
  }
});
