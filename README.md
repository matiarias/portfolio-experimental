# Callejón de noche · Matias Arias

**Español** · [English](README.en.md)

[Ver el portfolio en producción](https://mati-arias-portfolio.vercel.app/)

## Sobre el proyecto

Paris, mi gata, es la verdadera protagonista de este portfolio. Está
representada por la gata que te acompaña por un callejón nocturno de Tokio:
con cada tramo del recorrido, una fachada revela una parte de mi trabajo.
La experiencia está disponible en español e inglés, con un modo lectura
sin animación y una versión que funciona sin JavaScript.

### Escritorio

![Entrada del callejón en escritorio: el cartel de Matias Arias y Paris en la acera](docs/screenshots/portfolio-desktop.jpg)

### Móvil

![Entrada del callejón en móvil: Paris frente al portón bajo el cartel de Matias Arias](docs/screenshots/portfolio-mobile.jpg)

## Recorré el callejón

Desplazate verticalmente o elegí un capítulo en la barra. Paris cruza las fachadas
y el neón señala dónde estás. Tocá un cartel o activalo con Enter. Con teclado,
Escape cierra el diálogo y devuelve el foco al control de origen. Tras un toque
o clic, el foco real se conserva sin pintar el anillo; con teclado el anillo
sigue visible. Los modales pueden abrirse y cerrarse muchas veces seguidas, y
los enlaces directos como `#experience/details` se normalizan al cerrarlos.

| Capítulo    | Español                                                                      | English                                                                     |
| ----------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Inicio      | [/es](https://mati-arias-portfolio.vercel.app/es)                            | [/en](https://mati-arias-portfolio.vercel.app/en)                           |
| Sobre mí    | [Perfil](https://mati-arias-portfolio.vercel.app/es#about)                   | [About](https://mati-arias-portfolio.vercel.app/en#about)                   |
| Experiencia | [Trayectoria](https://mati-arias-portfolio.vercel.app/es#experience/details) | [Experience](https://mati-arias-portfolio.vercel.app/en#experience/details) |
| Contacto    | [Enlaces](https://mati-arias-portfolio.vercel.app/es#contact/details)        | [Links](https://mati-arias-portfolio.vercel.app/en#contact/details)         |

El selector de idioma conserva el capítulo y los logros individuales, como
[`#experience/1-1`](https://mati-arias-portfolio.vercel.app/es#experience/1-1).
Con movimiento reducido o sin JavaScript, las secciones se leen en orden sin
parallax ni audio. También podés elegir el modo lectura desde la barra.

## Desarrollo

Requiere Node.js 24 y npm. El sitio usa Next.js, React, TypeScript, Tailwind y GSAP.

```sh
npm ci
npm run dev
```

Abrí [localhost:3000](http://localhost:3000): `/` redirige a `/es` y la
versión en inglés está en `/en`. Un enlace como `/es#experience/details`
abre directamente la trayectoria.
Para servir la versión de producción, ejecutá `npm run build` y luego `npm start`.
Si activás la música, sigue sonando al abrir los paneles; al entrar en modo
lectura se detiene y necesita otro gesto para volver a sonar.

## Cómo está construido

| Área                                              | Dónde trabajar                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------- |
| Rutas, HTML y metadatos por idioma                | [App Router](src/app)                                                       |
| Textos, experiencia, enlaces y geometría          | [Contenido](src/content)                                                    |
| Scroll y posiciones, sin acceso al DOM            | [Motor del callejón](src/lib/alley-engine.ts)                               |
| Historial, diálogos y lectura                     | [Alley](src/components/alley.tsx) y [fragmentos](src/lib/alley-location.ts) |
| Fachadas de servidor, bandas y animación de Paris | [Escena](src/components/scene)                                              |
| Paleta, tipografía y adaptación móvil             | [Tailwind CSS 4 y estilos globales](src/app/globals.css)                    |

El escenario permanece fijo con CSS sticky. ScrollTrigger mide el progreso y
un único motor mueve las bandas. El mismo ticker de GSAP anima a Paris. Al
ocultar la pestaña se pausa la escena sin interrumpir el audio iniciado por el visitante.
El panel abierto y el historial ([`alley-location.ts`](src/lib/alley-location.ts)
y [`app-history.ts`](src/lib/app-history.ts)) se derivan del hash de la URL sin
máquinas de sesión; la modalidad de entrada que decide si se pinta el anillo de
foco vive en [`use-input-modality.ts`](src/lib/use-input-modality.ts). Los
carteles son botones planos que solo se montan mientras su fachada está activa.
La regla `local/simple-buttons` de ESLint bloquea atributos y eventos que puedan
dejar un botón inerte.

## Colaboración

`npm ci` instala los hooks de Husky. Creá una rama como `fix/mobile-focus`
o `feat/codex/social-cards`. El tipo va primero y el agente es opcional.
Se admiten `feat/`, `fix/`, `refactor/`, `chore/`, `docs/`, `test/` y `ci/`.
`main` es la base. Git valida la creación de ramas, la rama del commit y el destino
del push. Antes del commit, lint-staged ejecuta Prettier sobre los archivos preparados.

Usá `npm run skills:install` para restaurar las [guías de trabajo](.agents/skills/README.md).
Toda propuesta estética de UI Taste requiere aprobación individual.
Actualizá ambos README y los textos de los dos idiomas en el mismo cambio.

## Verificación

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

Playwright ejecuta 45 pruebas sobre el build de producción en el puerto 3100.
Instalá los navegadores una vez por versión de Playwright.
Volvé a compilar si cambió el código o usá `PLAYWRIGHT_BASE_URL` para probar
una preview. Para Lighthouse, dispositivos físicos y lectores de pantalla,
consultá la [guía de revisión](design.md#revisión-manual-antes-de-vercel).
GitHub Actions usa la imagen oficial de Playwright con los navegadores
preinstalados. Corre en cada push y PR y cancela las corridas anteriores del
mismo evento y rama cuando llega una nueva.

CI también ejecuta `npm audit --package-lock-only --include=dev --audit-level=high`.
El job falla ante vulnerabilidades altas o críticas; el artefacto
`npm-audit-report` conserva todos los hallazgos y las correcciones sugeridas
cuando npm las conoce.

## Publicación y recursos

- El origen canónico de producción para `SITE_URL` es
  `https://mati-arias-portfolio.vercel.app` (sin ruta). Después de cada despliegue,
  verificá [`robots.txt`](https://mati-arias-portfolio.vercel.app/robots.txt),
  [`sitemap.xml`](https://mati-arias-portfolio.vercel.app/sitemap.xml) y las
  tarjetas sociales de `/es` y `/en`. Las previews usan `noindex`.
- [Contenido bilingüe](src/content/portfolio.ts) · [Dirección visual y estado de revisión](design.md)
  · [Reglas del proyecto](AGENTS.md).
- Para regenerar las tarjetas [ES](public/media/alley-social-es.png) y
  [EN](public/media/alley-social-en.png) de 1200 × 630, ejecutá
  `node scripts/capture-social.mjs` con el servidor local activo en el puerto 3000.
  La captura usa la escena real sin controles. Las rutas comparten el perfil
  JSON-LD y publican enlaces alternativos recíprocos con `x-default` en español.
- La pista opcional se define en [`soundtrack.ts`](src/content/soundtrack.ts).
  Su origen informado es un video público de YouTube; no consta una licencia
  de redistribución ni un crédito verificable. Los glifos japoneses derivan
  de Noto Sans JP ([OFL](src/content/NotoSansJP-OFL.txt)).
