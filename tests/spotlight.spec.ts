import { expect, test } from "@playwright/test";

const dune = "/books/7adeda04-34e2-5a7d-a101-de0578138b29";
const moby = "/books/00a218bd-3005-59cd-9c23-13efb48abe5a";

for (const [width, height] of [
  [390, 844],
  [1280, 720],
]) {
  test(`search and the first book fit at ${width} × ${height}`, {
    tag: "@BUK-153-AC01",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const feature = page.getByRole("region", { name: "Book spotlight" });
    for (const element of [
      page.getByRole("searchbox"),
      feature
        .getByText("Dune", { exact: true })
        .filter({ visible: true })
        .first(),
      feature
        .getByText("Frank Herbert", { exact: true })
        .filter({ visible: true })
        .first(),
      feature.getByTestId("featured-cover"),
      feature.getByRole("link", { name: "Open Dune" }),
    ]) {
      await expect(element).toBeVisible();
      await expect(element).toBeInViewport({ ratio: 1 });
    }
    const cover = await feature.getByTestId("featured-cover").boundingBox();
    const intro = await feature.getByText(/^On the desert planet/).boundingBox();
    expect(cover?.width).toBeGreaterThan(80);
    if (width === 390 && cover && intro) {
      expect(cover.y + cover.height).toBeLessThan(intro.y);
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

test("open the featured work", { tag: "@BUK-153-AC02" }, async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "Open Dune" });
  await expect(link).toHaveAttribute("href", dune);
  await link.click();
  await expect(page).toHaveURL(dune);
  await expect(
    page.getByRole("heading", { level: 1, name: "Dune" }),
  ).toBeVisible();
});

test("reveal and apply filters on mobile", { tag: "@BUK-153-AC03" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const filters = page.getByRole("button", { name: "Filters", exact: true });
  await expect(filters).toHaveAttribute("aria-expanded", "false");
  await filters.click();
  await page.getByRole("combobox", { name: "Category", exact: true }).selectOption("classics");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL("/?category=classics");
  await expect(
    page.getByRole("heading", { name: "Filtered Books" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Book spotlight" }),
  ).toHaveCount(0);
});

test("keyboard navigation keeps the featured book and link together", {
  tag: "@BUK-153-AC04",
}, async ({ page }) => {
  await page.goto("/");
  const region = page.getByRole("region", { name: "Book spotlight" });
  const next = region.getByRole("button", { name: "Next book" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(next).toBeFocused();
  await expect(
    region.getByRole("link", { name: "Open Moby-Dick" }),
  ).toHaveAttribute("href", moby);
  await expect(
    region.getByText("Herman Melville", { exact: true }).first(),
  ).toBeVisible();
  await expect(region.getByRole("link", { name: "Open Dune" })).toHaveCount(0);
  await region.getByRole("button", { name: "Previous book" }).press("Space");
  await expect(region.getByRole("link", { name: "Open Dune" })).toHaveAttribute(
    "href",
    dune,
  );
});

test("tall artwork fits without cropping the title or author", async ({ page }) => {
  await page.route("**/api/media/covers/**", route => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320"><rect width="160" height="320" fill="navy"/></svg>',
  }));
  await page.goto("/");
  const artwork = page.getByTestId("featured-cover").locator("img");
  // WebKit can report rendered SVG dimensions. Its aspect ratio is stable.
  await expect.poll(() => artwork.evaluate((img: HTMLImageElement) =>
    img.naturalHeight / img.naturalWidth,
  )).toBeCloseTo(2, 1);
  await expect(artwork).toHaveCSS("object-fit", "contain");
  await expect(artwork).toHaveCSS("background-color", "rgb(20, 20, 20)");
});

test("missing artwork leaves the typeset jacket visible", async ({ page }) => {
  await page.route("**/api/media/covers/**", route => route.continue({
    url: new URL("/api/media/covers/missing-art.webp?fallback=typeset", route.request().url()).href,
  }));
  await page.goto("/");
  const jacket = page.getByTestId("featured-cover");
  const artwork = jacket.locator("img");
  await expect(artwork).toHaveJSProperty("naturalWidth", 1);
  await expect(artwork).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(jacket.locator("strong")).toHaveAttribute("data-type", "Dune");
});
