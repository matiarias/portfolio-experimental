# Night Alley · Matias Arias

[Español](README.md) · **English**

[Visit the portfolio](https://mati-arias-portfolio.vercel.app/en)

Paris, my cat, is the star of this portfolio. Follow her through a Tokyo alley
at night. Each storefront opens a chapter about my work as a software engineer.
You can explore in English or Spanish, switch to reading mode or visit the site
without JavaScript.

## Desktop

![Matias Arias in neon above the storefront, with Paris on the sidewalk](docs/screenshots/portfolio-desktop.jpg)

## Mobile

![Paris by the shutter beneath the entrance sign](docs/screenshots/portfolio-mobile.jpg)

## Explore the alley

Scroll vertically or pick a chapter in the navigation bar. The neon follows
Paris as she passes each storefront. Tap a sign or press Enter to open it.
When using the keyboard, Escape returns focus to the control that opened the
dialog. After a tap or click, the real focus stays on the control without
painting a ring; with the keyboard the ring remains visible. Dialogs can be
opened and closed repeatedly, and direct links such as `#experience/details`
normalize to the chapter when closed.

| Chapter    | Español                                                                      | English                                                                     |
| ---------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Home       | [/es](https://mati-arias-portfolio.vercel.app/es)                            | [/en](https://mati-arias-portfolio.vercel.app/en)                           |
| About      | [Perfil](https://mati-arias-portfolio.vercel.app/es#about)                   | [About](https://mati-arias-portfolio.vercel.app/en#about)                   |
| Experience | [Trayectoria](https://mati-arias-portfolio.vercel.app/es#experience/details) | [Experience](https://mati-arias-portfolio.vercel.app/en#experience/details) |
| Contact    | [Enlaces](https://mati-arias-portfolio.vercel.app/es#contact/details)        | [Links](https://mati-arias-portfolio.vercel.app/en#contact/details)         |

Switch languages without losing your chapter or a specific achievement such as
[`#experience/1-1`](https://mati-arias-portfolio.vercel.app/en#experience/1-1).
Reading mode presents the chapters in order, without parallax or audio. It is
the default when JavaScript is off or the visitor prefers reduced motion.
Audio requires a gesture. It continues in dialogs and background tabs. Entering
reading mode stops playback and returning to the scene requires a new gesture.

## Local development

Use Node.js 24 and npm. The lockfile pins the dependency tree.

```sh
npm ci
npm run dev
```

Open [localhost:3000/en](http://localhost:3000/en). The root redirects to
`/es`. To serve a production build, run `npm run build` followed by `npm start`.

## Architecture

| Area                                                   | Source                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Next.js App Router, server HTML and localized metadata | [Routes](src/app)                                                            |
| Copy, experience, links and scene geometry             | [Content](src/content)                                                       |
| Pure TypeScript scroll and position calculations       | [Alley engine](src/lib/alley-engine.ts)                                      |
| React state, history, dialogs and reading mode         | [Alley](src/components/alley.tsx) and [fragments](src/lib/alley-location.ts) |
| Server-rendered storefronts, moving layers and Paris   | [Scene](src/components/scene)                                                |
| Colors, typography and responsive layout               | [Tailwind CSS 4 and global styles](src/app/globals.css)                      |

CSS sticky positioning holds the stage in place. ScrollTrigger measures progress.
One engine moves the layers and the same GSAP ticker animates Paris. Hidden tabs
pause the scene independently of playback.
The open panel and history ([`alley-location.ts`](src/lib/alley-location.ts)
and [`app-history.ts`](src/lib/app-history.ts)) derive from the URL hash without
session machines; the input modality that decides whether to paint the focus
ring lives in [`use-input-modality.ts`](src/lib/use-input-modality.ts).
Signs are plain buttons mounted only while their facade is active.
The `local/simple-buttons` ESLint rule blocks attributes and events that could
leave a button inert.

## Contributing

`npm ci` installs Husky. Start a branch with `feat/`, `fix/`, `refactor/`,
`chore/`, `docs/`, `test/` or `ci/`. Prefer `fix/mobile-focus`. An optional
agent name can follow the type, as in `feat/codex/social-cards`. The base is
`main`. Hooks check new local branches, the current branch before a commit
and the remote destination before a push. lint-staged runs Prettier on staged files.

Run `npm run skills:install` to restore the [project guides](.agents/skills/README.md).
Keep both README files and both dictionaries in sync. Each visual suggestion
from UI Taste needs individual approval. See [project rules](AGENTS.md) and
[design decisions](design.md).

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

Playwright runs 45 tests on the production build on port 3100. Install the
browsers once per Playwright version. Rebuild after source changes.
Set `PLAYWRIGHT_BASE_URL` to test a preview. See the [manual review guide](design.md#revisión-manual-antes-de-vercel)
for assistive technology, real devices and the median of three mobile Lighthouse runs.

GitHub Actions runs on pushes and pull requests using the official Playwright
image. New runs cancel previous runs for the same event and ref. A separate
job runs `npm audit --package-lock-only --include=dev --audit-level=high`,
blocks high and critical findings and saves the `npm-audit-report` artifact.

## Deployment and assets

- Set `SITE_URL` to `https://mati-arias-portfolio.vercel.app` without a path
  for production. Check [robots.txt](https://mati-arias-portfolio.vercel.app/robots.txt)
  and [sitemap.xml](https://mati-arias-portfolio.vercel.app/sitemap.xml) after deployment.
  Previews use `noindex`. The routes share a JSON-LD profile and reciprocal
  language links. Spanish is the `x-default` destination.
- With the server on port 3000, run `node scripts/capture-social.mjs` to capture
  the 1200 × 630 [Spanish](public/media/alley-social-es.png) and
  [English](public/media/alley-social-en.png) cards from the scene without controls.
  Verify the Open Graph and X previews for each URL.
- [Soundtrack configuration](src/content/soundtrack.ts). The reported source is a
  public YouTube video. Redistribution rights and attribution remain unverified.
  Japanese glyphs derive from Noto Sans JP ([OFL](src/content/NotoSansJP-OFL.txt)).
