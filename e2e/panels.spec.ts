import { expect, test } from "@playwright/test";

test("opens Experience with the keyboard and restores focus on Escape", async ({ page }) => {
  await page.goto("/en#experience");
  const trigger = page.getByRole("button", { name: "View experience" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Experience" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/#experience\/details$/);
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#experience$/);
  await expect(trigger).toBeFocused();
});

test("returns keyboard focus to the skip link after closing About", async ({ page, browserName }) => {
  await page.goto("/es");
  await expect(page.locator(".band-street")).toHaveAttribute("style", /transform/);
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  // Playwright's Windows WebKit skips links on Tab, even in a plain HTML page.
  if (browserName === "webkit" && process.platform === "win32") {
    await expect(page.locator("a[href], button").first()).toHaveClass("skip-link");
    await skip.focus();
  } else {
    await page.keyboard.press("Tab");
  }
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#about\/details$/);
  await expect(page.getByRole("dialog").getByRole("button", { name: "Cerrar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/es$/);
  await expect(skip).toBeFocused();
});

test("preserves the experience highlight when switching languages in the dialog", async ({ page }) => {
  await page.goto("/en#experience/1-1");
  const dialog = page.getByRole("dialog");
  const highlight = dialog.locator('[data-panel-anchor="experience/1-1"]');
  await expect(highlight).toBeFocused();
  const spanish = dialog.getByRole("link", { name: "ES · Español" });
  await expect(spanish).toHaveAttribute("href", "/es#experience/1-1");
  await spanish.press("Enter");
  await expect(page).toHaveURL(/\/es#experience\/1-1$/);
  await expect(dialog).toHaveAccessibleName("Experiencia");
  await expect(highlight).toBeFocused();
  await expect(highlight).toBeInViewport();
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("opens each facade on the first tap even when the browser omits click", async ({ page }) => {
    await page.goto("/es");
    await expect(page.locator(".band-street")).toHaveAttribute("style", /transform/);
    await page.evaluate(() => {
      document.addEventListener(
        "click",
        (event) => {
          if (event.target instanceof Element && event.target.closest(".facade-plaque")) {
            event.stopImmediatePropagation();
          }
        },
        true,
      );
    });
    for (const stop of ["about", "experience", "contact"]) {
      await page.locator(`.hud-nav a[href="#${stop}"]`).tap();
      const button = page.locator(`[data-stop="${stop}"] .facade-plaque`);
      await expect(button).toBeInViewport({ ratio: 0.999 });
      const rect = await button.boundingBox();
      if (!rect) throw new Error("Missing facade button");
      await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.locator(".chapter-title")).toBeFocused();
      await expect(page).toHaveURL("/es#" + stop + "/details");
      await page.locator(".chapter-close").tap();
      await expect(page).toHaveURL("/es#" + stop);
    }
  });

  test("touch dialogs leave no focus ring on Close or the previous chapter", async ({ page }) => {
    for (const [locale, stop] of [
      ["es", "contact"],
      ["en", "experience"],
      ["es", "about"],
    ]) {
      const url = "/" + locale + "#" + stop;
      await page.goto(url);
      const trigger = page.locator('[data-stop="' + stop + '"] .scene-hotspots button:enabled').first();
      await expect(trigger).toBeInViewport();
      await trigger.tap();
      await expect(page.locator(".chapter-title")).toBeFocused();
      const close = page.locator(".chapter-close");
      await expect(close).toHaveCSS("outline-style", "none");
      await close.tap();
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page).toHaveURL(url);
      // Model native focus restoration arriving just before the facade leaves view.
      await trigger.evaluate((button: HTMLButtonElement) => button.focus({ preventScroll: true }));
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(page.locator("#alley-stage")).toHaveAttribute("data-lit-facade", "entrance");
      await expect(page.locator(".hud-nav a:focus")).toHaveCount(0);
    }
  });

  test("navigates to the Experience facade and opens it by touch", async ({ page }) => {
    await page.goto("/es");
    const nav = page.getByRole("navigation", { name: "Capítulos" });
    await expect(page.locator(".scroll-paws span").first()).toHaveCSS("animation-name", "paw");
    const footer = page.getByRole("contentinfo");
    await expect(footer).toBeInViewport({ ratio: 1 });
    const signature = await footer.boundingBox();
    const hint = await page.locator(".scroll-hint").boundingBox();
    if (!signature || !hint) throw new Error("Expected the signature and scroll hint at the entrance");
    expect(hint.y + hint.height).toBeLessThan(signature.y);
    await nav.getByRole("link", { name: "Experiencia", exact: true }).tap();
    await expect(page.locator("#alley-stage")).toHaveAttribute("data-lit-facade", "experience");
    await expect(nav.getByRole("link", { name: "Experiencia", exact: true })).toHaveAttribute(
      "aria-current",
      "location",
    );
    const trigger = page.getByRole("button", { name: "Ver experiencia" });
    await expect(trigger).toBeInViewport({ ratio: 0.99 });
    await trigger.tap();
    const dialog = page.getByRole("dialog", { name: "Experiencia" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Cerrar" })).toBeInViewport();
    await dialog.getByRole("button", { name: "Cerrar" }).press("Enter");
    await expect(dialog).toBeHidden();
    await nav.getByRole("link", { name: "Contacto", exact: true }).tap();
    await expect(footer).toBeInViewport();
  });
});
