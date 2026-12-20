import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("production advertises only canonical pages and reciprocal language links", async () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("SITE_URL", "https://portfolio.example");
  vi.stubEnv("VERCEL_URL", "deployment.example");
  const [{ default: robots }, { default: sitemap }] = await Promise.all([import("./robots"), import("./sitemap")]);
  const es = "https://portfolio.example/es";
  const en = "https://portfolio.example/en";
  expect(robots().sitemap).toBe("https://portfolio.example/sitemap.xml");
  const entries = sitemap();
  expect(entries.map(({ url }) => url).sort()).toEqual([en, es]);
  for (const entry of entries) {
    expect(entry.alternates?.languages).toEqual({ es, en, "x-default": es });
  }
});

test("preview crawlers can read noindex without discovering a sitemap", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  const [{ default: robots }, { default: sitemap }, { isPreview }] = await Promise.all([
    import("./robots"),
    import("./sitemap"),
    import("../lib/site-metadata"),
  ]);
  expect(isPreview).toBe(true);
  expect(robots().rules).toEqual({ userAgent: "*", allow: "/" });
  expect(robots().sitemap).toBeUndefined();
  expect(sitemap()).toEqual([]);
});
