import { expect, test, type Locator, type Page } from "@playwright/test";

async function tapCenter(page: Page, locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Expected a visible target to tap");
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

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

test("shows focus rings for keyboard input only and keeps the real focus", async ({ page }) => {
  await page.goto("/en#experience");
  const trigger = page.getByRole("button", { name: "View experience" });
  const dialog = page.getByRole("dialog", { name: "Experience" });
  const close = dialog.getByRole("button", { name: "Close" });

  await trigger.press("Enter");
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-input-modality", "keyboard");
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-style", "solid");

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-input-modality", "pointer");
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS("outline-style", "none");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-input-modality", "keyboard");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-style", "solid");
});

test("canonicalizes deep-linked About, Contact and highlight hashes on close", async ({ page }) => {
  const cases = [
    { path: "/en#about/details", stop: "about" },
    { path: "/en#contact/details", stop: "contact" },
    { path: "/en#experience/1-1", stop: "experience" },
  ];
  for (const { path, stop } of cases) {
    await page.goto(path);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/en#${stop}$`));
    const nav = page.getByRole("navigation", { name: "Chapters" });
    await expect(nav.locator(`a[href="#${stop}"]`)).toHaveAttribute("aria-current", "location");
  }
});

test("keeps Back, Forward and queued reopens in sync with the panel history", async ({ page }) => {
  await page.goto("/es#experience");
  const trigger = page.locator('[data-stop="experience"] .facade-plaque');
  const dialog = page.getByRole("dialog", { name: "Experiencia" });
  const close = dialog.getByRole("button", { name: "Cerrar" });
  await expect(trigger).toBeEnabled();

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/es#experience\/details$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/es#experience$/);
  await expect(dialog).toBeHidden();
  await page.goForward();
  await expect(page).toHaveURL(/\/es#experience\/details$/);
  await expect(dialog).toBeVisible();

  await close.click();
  await expect(page).toHaveURL(/\/es#experience$/);
  await expect(dialog).toBeHidden();

  // Closing and reopening in the same task queues the open until `back()` lands.
  for (let cycle = 0; cycle < 3; cycle++) {
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/es#experience\/details$/);
    await page.evaluate(() => {
      document.querySelector<HTMLButtonElement>(".chapter-close")?.click();
      document.querySelector<HTMLButtonElement>('[data-stop="experience"] .facade-plaque')?.click();
    });
    await expect(page).toHaveURL(/\/es#experience\/details$/);
    await expect(dialog).toBeVisible();
    await expect(close).toBeFocused();
    await close.click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/es#experience$/);
  }
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("opens and closes Experience repeatedly by touch without focus rings", async ({ page }) => {
    await page.goto("/es#experience");
    const dialog = page.getByRole("dialog", { name: "Experiencia" });
    const close = dialog.getByRole("button", { name: "Cerrar" });
    const trigger = page.locator('[data-stop="experience"] .facade-plaque');
    await expect(trigger).toBeEnabled();
    await expect(trigger).toBeInViewport({ ratio: 0.999 });

    for (let visit = 0; visit < 5; visit++) {
      await tapCenter(page, trigger);
      await expect(page).toHaveURL(/\/es#experience\/details$/);
      await expect(dialog).toBeVisible();
      await expect(close).toBeFocused();
      await expect(page.locator("html")).toHaveAttribute("data-input-modality", "pointer");
      await expect(close).toHaveCSS("outline-style", "none");
      await expect(page.locator(".chapter-surface")).toHaveCSS("transform", "none");
      await tapCenter(page, close);
      await expect(page).toHaveURL(/\/es#experience$/);
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveCSS("outline-style", "none");
    }

    // A tap right after closing must not be ignored while `back()` is pending.
    for (let visit = 0; visit < 3; visit++) {
      await tapCenter(page, trigger);
      await expect(dialog).toBeVisible();
      await expect(page.locator(".chapter-surface")).toHaveCSS("transform", "none");
      await tapCenter(page, close);
      await expect(dialog).toBeHidden();
      await tapCenter(page, trigger);
      await expect(dialog).toBeVisible();
      await expect(page).toHaveURL(/\/es#experience\/details$/);
      await expect(page.locator(".chapter-surface")).toHaveCSS("transform", "none");
      await tapCenter(page, close);
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/es#experience$/);
    }
  });

  test("opens and closes About and Contact repeatedly by touch", async ({ page }) => {
    const cases = [
      { stop: "about", trigger: "Read the bio" },
      { stop: "contact", trigger: "Get in touch" },
    ];
    for (const { stop, trigger: triggerName } of cases) {
      await page.goto(`/en#${stop}`);
      const trigger = page.locator(`[data-stop="${stop}"] .facade-plaque`);
      const dialog = page.getByRole("dialog");
      const close = dialog.getByRole("button", { name: "Close" });
      await expect(page.getByRole("button", { name: triggerName })).toBeEnabled();
      await expect(trigger).toBeInViewport({ ratio: 0.999 });

      for (let visit = 0; visit < 3; visit++) {
        await tapCenter(page, trigger);
        await expect(page).toHaveURL(new RegExp(`/en#${stop}/details$`));
        await expect(dialog).toBeVisible();
        await expect(close).toBeFocused();
        await expect(close).toHaveCSS("outline-style", "none");
        await expect(page.locator(".chapter-surface")).toHaveCSS("transform", "none");
        await tapCenter(page, close);
        await expect(page).toHaveURL(new RegExp(`/en#${stop}$`));
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveCSS("outline-style", "none");
      }
    }
  });

  test("closes a deep-linked highlight and reopens the facade by touch", async ({ page }) => {
    await page.goto("/en#experience/1-1");
    const dialog = page.getByRole("dialog", { name: "Experience" });
    const close = dialog.getByRole("button", { name: "Close" });
    const trigger = page.locator('[data-stop="experience"] .facade-plaque');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('[data-panel-anchor="experience/1-1"]')).toBeFocused();
    await expect(page.locator(".chapter-surface")).toHaveCSS("transform", "none");

    await tapCenter(page, close);
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/en#experience$/);
    await expect(trigger).toBeEnabled();
    await expect(trigger).toBeInViewport({ ratio: 0.999 });

    await tapCenter(page, trigger);
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/en#experience\/details$/);
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("outline-style", "none");
    await expect(page.locator(".chapter-surface")).toHaveCSS("transform", "none");
    await tapCenter(page, close);
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/en#experience$/);
    await expect(trigger).toBeFocused();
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
