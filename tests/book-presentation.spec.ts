import { expect, test } from "@playwright/test";

const viewports = [
  { width: 320, columns: 2 },
  { width: 390, columns: 3 },
  { width: 640, columns: 4 },
  { width: 768, columns: 5 },
  { width: 1024, columns: 6 },
  { width: 1100, columns: 7 },
  { width: 1200, columns: 7 },
  { width: 1280, columns: 8 },
  { width: 1440, columns: 8 },
  { width: 1920, columns: 8 },
] as const;

test.describe("Book presentation", () => {
  test("grid cards match the selected responsive density without overflow", {
    tag: "@BUK-153-AC05",
  }, async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("24 of 500 books shown")).toBeVisible();

    for (const { width, columns } of viewports) {
      await page.setViewportSize({ width, height: 1000 });
      for (const id of ["new-arrivals-list", "book-list"]) {
        const list = page.getByTestId(id);
        await expect(list).toHaveAttribute("data-presentation", "grid");
        const items = list.getByRole("listitem");
        await expect(items).toHaveCount(
          id === "book-list" ? 24 : width < 768 ? columns * 2 : columns,
        );
        const counts = await items.evaluateAll((nodes) => {
          const rows = new Map<number, number>();
          for (const node of nodes) {
            const y = Math.round(node.getBoundingClientRect().top);
            rows.set(y, (rows.get(y) ?? 0) + 1);
          }
          return Array.from(rows.values());
        });
        expect(counts[0], `${id} at ${width}px`).toBe(columns);
        expect(counts.slice(0, -1).every(n => n === columns)).toBe(true);
        expect(await items.evaluateAll(nodes => nodes.every(node =>
          node.scrollWidth <= node.clientWidth &&
          node.querySelectorAll('a[aria-label^="View details for"]').length === 1,
        ))).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });

  test("switching views keeps the loaded catalog and the next page", {
    tag: "@BUK-153-AC06",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?category=classics");
    const results = page.getByTestId("book-list");
    const links = results.getByRole("link");
    const hrefs = () => links.evaluateAll(nodes => nodes.map(n => n.getAttribute("href")));
    const controls = page.getByRole("group", { name: "Catalog view" });
    const grid = controls.getByRole("button", { name: "Grid" });
    const list = controls.getByRole("button", { name: "List" });
    const more = page.getByRole("button", { name: "Load More Books" });
    await expect(grid).toHaveAttribute("aria-pressed", "true");
    const requests: string[] = [];
    page.on("request", r => {
      if (r.url().includes("/api/books/page?")) requests.push(r.url());
    });
    await more.click();
    await expect(links).toHaveCount(48);
    const before = await hrefs();
    await list.press("Enter");
    await expect(list).toBeFocused();
    await expect(list).toHaveAttribute("aria-pressed", "true");
    await expect(results).toHaveAttribute("data-presentation", "compact");
    expect(await hrefs()).toEqual(before);
    await more.click();
    await expect(links).toHaveCount(72);
    await expect(results).toHaveAttribute("data-presentation", "compact");
    const after = await hrefs();
    expect(after.slice(0, 48)).toEqual(before);
    expect(new Set(after).size).toBe(72);
    await grid.press("Space");
    await expect(grid).toBeFocused();
    await expect(list).toHaveAttribute("aria-pressed", "false");
    await expect(results).toHaveAttribute("data-presentation", "grid");
    expect(await hrefs()).toEqual(after);
    await expect(page).toHaveURL("/?category=classics");
    expect(requests).toHaveLength(2);
  });

  test("search uses one-column compact rows at every selected viewport", async ({
    page,
  }) => {
    await page.goto("/?section=all", { waitUntil: "domcontentloaded" });
    const accessibleName = await page
      .getByRole("link", { name: /view details for/i })
      .first()
      .getAttribute("aria-label");
    const title = accessibleName?.replace(/^View details for /, "");
    expect(title).toBeTruthy();

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: 1000 });
      await page.goto(`/?q=${encodeURIComponent(title ?? "")}`, {
        waitUntil: "domcontentloaded",
      });

      const list = page.locator(
        '[data-testid="book-list"][data-presentation="compact"]',
      );
      await expect(list).toBeVisible();
      const cards = list.locator('article[data-presentation="compact"]');
      await expect(cards.first()).toBeVisible();

      const tops = await cards.evaluateAll((nodes) =>
        nodes.map((node) => Math.round(node.getBoundingClientRect().top)),
      );
      expect(new Set(tops).size).toBe(tops.length);

      const cover = cards.first().locator(":scope > div").first();
      await expect(cover).toHaveCSS(
        "width",
        "66px",
      );
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
    }
  });

  test("keyboard focus outlines the full card and reduced motion removes movement", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 1000 });
    await page.goto("/?section=all", { waitUntil: "domcontentloaded" });

    const firstLink = page
      .getByTestId("book-list")
      .getByRole("link", { name: /view details for/i })
      .first();
    await expect(firstLink).toBeVisible();

    for (let attempt = 0; attempt < 40; attempt += 1) {
      if (await firstLink.evaluate((link) => link === document.activeElement)) {
        break;
      }
      await page.keyboard.press("Tab");
    }
    await expect(firstLink).toBeFocused();

    const focusStyle = await firstLink.evaluate((link) => {
      const style = getComputedStyle(link, "::after");
      return {
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    });
    expect(focusStyle).toEqual({
      outlineOffset: "2px",
      outlineStyle: "solid",
      outlineWidth: "2px",
    });

    const card = firstLink.locator("xpath=ancestor::article");
    const cardBox = await card.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(cardBox?.x ?? 0).toBeGreaterThanOrEqual(4);
    expect((cardBox?.x ?? 0) + (cardBox?.width ?? 0)).toBeLessThanOrEqual(316);

    await card.hover();
    await expect(card).toHaveCSS("transform", "none");
    await expect(card.locator("img")).toHaveCSS("transform", "none");
  });

  test("the cover area activates the card's single detail link", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 1000 });
    await page.goto("/?section=all", { waitUntil: "domcontentloaded" });

    const firstLink = page
      .getByRole("link", { name: /view details for/i })
      .first();
    const card = firstLink.locator("xpath=ancestor::article");
    await card.scrollIntoViewIfNeeded();
    const coverBox = await card.locator(":scope > div").first().boundingBox();
    expect(coverBox).not.toBeNull();

    await Promise.all([
      page.waitForURL(/\/books\/[^/]+$/),
      page.mouse.click(
        (coverBox?.x ?? 0) + (coverBox?.width ?? 0) / 2,
        (coverBox?.y ?? 0) + (coverBox?.height ?? 0) / 2,
      ),
    ]);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
