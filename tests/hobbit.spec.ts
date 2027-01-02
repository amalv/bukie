import { expect, test } from "@playwright/test";

const path = "/books/6c05761a-fc8b-53a1-a162-0c2530655735";

test("follow the third spotlight pick", { tag: "@BUK-156-AC01" }, async ({
  page,
}) => {
  await page.goto("/");
  const next = page.getByRole("button", { name: "Next book" });
  await next.click();
  await expect(
    page.getByRole("link", { name: "Open Moby-Dick" }),
  ).toBeVisible();
  await next.click();
  await page.getByRole("link", { name: "Open The Hobbit" }).click();
  await expect(page).toHaveURL(path);
  await expect(
    page.getByRole("heading", { level: 1, name: "The Hobbit" }),
  ).toBeVisible();
  await expect(
    page.getByText("J. R. R. Tolkien", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Fantasy", exact: true }),
  ).toBeVisible();
});

test("read the full introduction", { tag: ["@BUK-156-AC02", "@BUK-158-AC01", "@BUK-161-AC03"] }, async ({
  page,
}) => {
  await page.goto(path);
  const paragraph = page
    .getByRole("region", { name: "About the book" })
    .locator("p");
  await expect(paragraph).toContainText("They need a burglar.");
  const text = await paragraph.innerText();
  await page.reload();
  await expect(paragraph).toHaveText(text);
  const details = page.getByRole("region", { name: "Book details" });
  await expect(details).toContainText("9780345339683");
  await expect(details).toContainText("320 pages");
  const length = text.trim().split(/\s+/).length;
  expect(length).toBeGreaterThanOrEqual(80);
  expect(length).toBeLessThanOrEqual(140);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    text,
  );
  if (test.info().project.name === "chromium") {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(paragraph).toBeVisible();
      await test.info().attach(`Reader preview at ${width}px`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      });
    }
  }
});

test("distinguish the work and the selected paperback", {
  tag: ["@BUK-156-AC03", "@BUK-156-AC04"],
}, async ({ page, request }) => {
  await page.goto(path);
  await expect(page.locator("article header")).toContainText(
    "First published 1937",
  );
  const section = page.getByRole("region", { name: "Book details" });
  for (const [label, value] of Object.entries({
    Format: "Paperback",
    Published: "1986-07-12",
    Length: "320 pages",
    Publisher: "Del Rey",
    Language: "English",
    "ISBN-13": "9780345339683",
  })) {
    await expect(
      section
        .locator("dl > div")
        .filter({ has: page.getByText(label, { exact: true }) })
        .locator("dd"),
    ).toHaveText(value);
  }
  const schema = JSON.parse(
    await page.locator('script[type="application/ld+json"]').innerText(),
  );
  expect(schema).toMatchObject({
    datePublished: "1937",
    workExample: [
      {
        datePublished: "1986-07-12",
        isbn: ["9780345339683"],
        numberOfPages: 320,
      },
    ],
  });
  const data = await (await request.get("/api" + path)).json();
  expect(data.firstPublication.date).toBe("1937");
  expect(data.preferredEdition.publication.date).toBe("1986-07-12");
  expect(data).not.toHaveProperty("provenance");
});

test("keep the entire work jacket visible", { tag: "@BUK-156-AC05" }, async ({
  page,
  request,
}) => {
  await page.goto(path);
  const image = page.getByRole("img", {
    name: "Cover of The Hobbit by J. R. R. Tolkien",
  });
  await expect(image).toBeVisible();
  await expect(image).toHaveCSS("object-fit", "contain");
  const data = await (await request.get("/api" + path)).json();
  expect(data.cover).toMatchObject({
    identityScope: "work",
    rightsCleared: false,
    objectKey: "/covers/08f00517-9028-55c7-b253-f5b7160b3e2a.webp",
  });
  expect(data.preferredEdition).not.toHaveProperty("cover");
});

test("leave unresolved details out and keep unrelated books intact", {
  tag: ["@BUK-156-AC06", "@BUK-156-AC07"],
}, async ({ page }) => {
  await page.goto(path);
  await expect(
    page.getByRole("heading", { name: "Book details" }),
  ).toBeVisible();
  await expect(page.getByText("Edition title", { exact: true })).toHaveCount(0);
  await expect(page.locator("article dd:empty")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Other editions" }),
  ).toHaveCount(0);
  await page.goto("/books/00a01d7f-3f29-5c95-a292-c70a4e5dbb4f");
  await expect(
    page.getByRole("region", { name: "About the book" }),
  ).toContainText("A sheltered city faces curiosity about the wider cosmos.");
  await expect(page.getByText("First published 1956")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "The City and the Stars" }),
  ).toBeVisible();
});
