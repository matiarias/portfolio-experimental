import { expect, test } from "@playwright/test";

test("opens Experience with the keyboard and restores focus on Escape", async ({ page }) => {
  await page.goto("/en#experience");
  const trigger = page.getByRole("button", { name: "View experience" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Experience" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/#experience\/details$/);
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await expect(dialog.getByRole("button", { name: "Close" })).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#experience$/);
  await expect(trigger).toBeFocused();
});

test("preserves the experience highlight in the localized deep link", async ({ page }) => {
  await page.goto("/en#experience/1-1");
  const dialog = page.getByRole("dialog");
  const highlight = dialog.locator('[data-panel-anchor="experience/1-1"]');
  await expect(highlight).toBeFocused();
  const spanish = dialog.getByRole("link", { name: "Español" });
  await expect(spanish).toHaveAttribute("href", "/es#experience/1-1");
  await page.goto("/es#experience/1-1");
  await expect(page).toHaveURL(/\/es#experience\/1-1$/);
  await expect(highlight).toBeFocused();
  await expect(highlight).toBeInViewport();
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("keeps opening and closing each facade without a touch focus ring", async ({ page }) => {
    await page.goto("/es");
    await expect(page.locator(".band-street")).toHaveAttribute("style", /transform/);
    const dialog = page.getByRole("dialog");
    const close = dialog.getByRole("button", { name: "Cerrar" });
    for (const stop of ["contact", "about", "experience"]) {
      await page.locator(`.hud-nav a[href="#${stop}"]`).tap();
      const trigger = page.locator(`[data-stop="${stop}"] .facade-plaque`);
      await expect(trigger).toBeEnabled();
      await expect(trigger).toBeInViewport({ ratio: 0.999 });
      for (let visit = 0; visit < 6; visit++) {
        // Tap the coordinates directly so Playwright cannot wait for the
        // storefront button to recover before delivering the next touch.
        const rect = await trigger.boundingBox();
        if (!rect) throw new Error(`Missing facade button for ${stop}`);
        await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await expect(page).toHaveURL("/es#" + stop + "/details");
        await expect(close).toBeFocused();
        await expect(close).toHaveCSS("outline-style", "none");
        await close.tap();
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL("/es#" + stop);
        await expect(trigger).toHaveCSS("outline-style", "none");
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(page.locator("#alley-stage")).toHaveAttribute("data-lit-facade", "entrance");
      const hudLink = page.locator(`.hud-nav a[href="#${stop}"]`);
      await expect(hudLink).toHaveCSS("outline-style", "none");
    }
    await page.locator('.hud-nav a[href="#experience"]').tap();
    const experience = page.getByRole("button", { name: "Ver experiencia" });
    await experience.tap();
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).not.toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("outline-style", "solid");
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
