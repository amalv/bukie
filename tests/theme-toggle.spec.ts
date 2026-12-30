import { expect, test } from "@playwright/test";

test.describe("Theme toggle", () => {
  test("stays interactive and persists an accessible theme preference", async ({
    context,
    page,
  }) => {
    await context.clearCookies();
    await page.goto("/", { waitUntil: "networkidle" });

    const toggle = page.getByRole("button", { name: /switch to .* mode/i });
    await expect(toggle).toBeEnabled();
    await expect(toggle).toHaveAccessibleName(/switch to dark mode/i);
    await expect(toggle).toHaveCSS("cursor", "pointer");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    // Hover and keyboard focus use the same highlight. Check each independently.
    const restingBackground = await toggle.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const expectHighlight = () =>
      expect
        .poll(() =>
          toggle.evaluate((element) => getComputedStyle(element).backgroundColor),
        )
        .not.toBe(restingBackground);

    // Tailwind scopes hover styles to devices with a hover-capable pointer.
    const supportsHover = await page.evaluate(
      () => window.matchMedia("(hover: hover)").matches,
    );
    await toggle.hover();
    if (supportsHover) {
      await expectHighlight();
    } else {
      await expect(toggle).toHaveCSS("background-color", restingBackground);
    }
    await page.mouse.move(0, 0);
    await expect(toggle).toHaveCSS("background-color", restingBackground);

    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      if (await toggle.evaluate((node) => document.activeElement === node)) break;
    }
    await expect(toggle).toBeFocused();
    await expectHighlight();
    expect(
      await toggle.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          color: style.outlineColor,
          offset: Number.parseFloat(style.outlineOffset),
          style: style.outlineStyle,
          width: Number.parseFloat(style.outlineWidth),
        };
      }),
    ).toMatchObject({
      color: "rgb(170, 69, 39)",
      offset: 3,
      style: "solid",
      width: 2,
    });

    const persistenceRequests: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET") persistenceRequests.push(request.url());
    });

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toBeEnabled();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveAccessibleName(/switch to light mode/i);

    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveCSS("outline-color", "rgb(255, 164, 122)");

    const cookie = (await context.cookies()).find(
      ({ name }) => name === "theme",
    );
    expect(cookie).toMatchObject({
      httpOnly: false,
      name: "theme",
      path: "/",
      sameSite: "Lax",
      secure: false,
      value: "dark",
    });
    expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 360 * 86400);
    await page.waitForTimeout(250);
    expect(persistenceRequests).toEqual([]);

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(toggle).toBeEnabled();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  });
});
