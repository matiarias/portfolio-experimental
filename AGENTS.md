# Instrucciones del proyecto

- Creá ramas con `feat/`, `fix/`, `refactor/`, `chore/`, `docs/`, `test/` o `ci/`. El agente puede ir después del tipo, como en `fix/claude/mobile-focus`. Conservá `main` como base. Husky valida creación, commit y destino del push. Limitá el formateo a los archivos preparados.
- Mantené [README.md](README.md) y [README.en.md](README.en.md) sincronizados. Restaurá las skills con `npm run skills:install`. Usá UI Taste para revisar la interfaz. Presentá cada ajuste estético con su beneficio y esperá aprobación individual antes de aplicarlo.
- Regenerá las tarjetas con `node scripts/capture-social.mjs` y verificá el idioma, los textos alternativos y las dimensiones en Open Graph y X.

## Stack y arranque

- Usá Next.js App Router, React, TypeScript estricto, Tailwind CSS v4, GSAP, Node.js 24 y npm. Consultá [package.json](package.json), [package-lock.json](package-lock.json) y [.nvmrc](.nvmrc) para las versiones.
- Instalá con `npm ci` y arrancá con `npm run dev`. La raíz redirige a `/es` por defecto; la versión en inglés está en `/en`. El [README](README.md) documenta la puesta en marcha y los recursos.
- GSAP es el motor de animación del proyecto. `ScrollTrigger`, `Flip`, `DrawSVG`, `MotionPath`, `SplitText` y `CustomEase` vienen incluidos en el paquete `gsap` desde 3.13; `useGSAP` viene de `@gsap/react`.
- No agregues librerías de animación, 3D o i18n sin justificarlo. Motion, three.js, Rive, Lottie, Lenis y next-intl quedan fuera de alcance por decisión de diseño.

## Estructura del proyecto

- `src/app/[locale]` contiene las rutas y los metadatos por idioma. `src/app/globals.css` define los estilos globales.
- [src/content](src/content) concentra los diccionarios, la experiencia, los enlaces de contacto y el manifiesto de escena en [scene.ts](src/content/scene.ts).
- `src/lib` contiene lógica pura y testeable: el motor del callejón y los hooks compartidos.
- [`alley.tsx`](src/components/alley.tsx) conecta navegación, historial y modo lectura; [`hud.tsx`](src/components/hud.tsx) agrupa la navegación y los controles a la derecha. Home/Inicio es el primer enlace y el único acceso a la entrada en el HUD; no repitas el nombre del cartel de portada en la barra.
- [`stage.tsx`](src/components/scene/stage.tsx) contiene las bandas y la atmósfera. La ruta renderiza [`storefronts.tsx`](src/components/scene/storefronts.tsx) en el servidor y pasa las fachadas a la escena como `children`. El [rig SVG del gato](src/components/scene/cat/cat.tsx) se anima desde el mismo ticker de la escena mediante [`animate-cat.ts`](src/components/scene/cat/animate-cat.ts).
- [`reading-mode.tsx`](src/components/reading-mode.tsx) y [`chapter-panels.tsx`](src/components/chapter-panels.tsx) componen la vista semántica. Compartí el contenido de Experiencia entre lectura y el modal; el botón central es el único control de la torre y sus ocho ventanas son decorativas.
- [`panel-surface.tsx`](src/components/panels/panel-surface.tsx) administra la capa de diálogo (`role="dialog"`), su foco y su scroll interno. [`alley-location.ts`](src/lib/alley-location.ts) concentra el contrato de fragmentos: `#experience/details` abre la trayectoria completa y `#experience/<id>` conserva el acceso al mismo logro en ambos idiomas y en lectura/sin JS. [`alley.tsx`](src/components/alley.tsx) deriva el panel abierto del hash y lo cierra reemplazándolo por la parada canónica. [`app-history.ts`](src/lib/app-history.ts) escribe el historial preservando el estado interno de Next.
- [`input-modality.ts`](src/lib/input-modality.ts) y [`use-input-modality.ts`](src/lib/use-input-modality.ts) registran la modalidad de entrada (`pointer` o `keyboard`) en `data-input-modality` sobre `<html>` después de hidratar.
- Las pruebas de componentes viven junto al código y los flujos del sitio compilado están en [e2e](e2e).

## Convenciones de código

- Renderizá contenido y metadatos por idioma en el servidor. Reservá el código cliente para estado, audio, historial, foco y animación.
- Usá el origen canónico compartido de [`site-metadata.ts`](src/lib/site-metadata.ts) para metadatos, sitemap y robots. Conservá los alternates recíprocos EN/ES, `x-default` en `/es` y `noindex` en las previews de Vercel.
- Actualizá los diccionarios EN y ES juntos. Conservá `#about`, `#experience` y `#contact` en ambas rutas y el acceso directo sin JavaScript.
- Mantené iguales el HTML del servidor y el primer render del cliente. Leé los valores del navegador después de hidratar o usá `useSyncExternalStore` con un snapshot inicial compatible con SSR.
- Ante un aviso de hidratación, compará el HTML de la respuesta con el DOM y reproducilo en un navegador sin extensiones. Corregí las discrepancias propias en su origen. Reservá `suppressHydrationWarning` en `<html>` para atributos externos comprobados y conservá las pruebas de hidratación en Playwright.
- El progreso del scroll es una única fuente de verdad. Solo el motor escribe `transform` sobre las bandas; ningún componente anima propiedades que el motor controla.
- Conservá `position: sticky` con un contenedor alto; ScrollTrigger mide el progreso, no fija la escena. `Alley` deriva la parada activa del hash: la navegación explícita agrega una entrada al historial; el scroll reemplaza la actual al asentarse o tras un salto grande.
- El ancla horizontal del gato está al 38% del viewport y controla cuándo se activan las fachadas. La entrada conserva el origen CSS (`x = 0`); las demás fachadas usan el ancla en escritorio y el centro del viewport en móvil. Verificá el nombre y el rol de portada antes y después de hidratar si cambia la geometría.
- Usá el cruce de fachada para sincronizar el HUD con `data-lit-facade`, que controla el neón y los reflejos. En los huecos el HUD conserva la última fachada; en lectura o con diálogo abierto sigue el hash. No uses `data-active-stop` para encender los reflejos.
- En pestañas ocultas, pausá la lluvia y quitá solo el callback del ticker de la escena, no el ticker global de GSAP. Al reanudar, sincronizá con el scroll real sin simular un paseo.
- Animá solo `transform` y `opacity`. No uses `filter: blur()` sobre superficies grandes: el glow se pre-hornea o se resuelve con gradientes.
- Acotá en tiempo real las animaciones cortas de UI, como la entrada de un diálogo: el _lag smoothing_ de GSAP estira esos tweens cuando el hilo principal se frena.
- La lógica de layout y progreso en `src/lib` debe ser pura y testeable, sin acceso al DOM dentro de la función.
- Mantené el foco real en el control activo. Para no pintar el anillo tras un toque o clic, usá `data-input-modality` en `<html>` y el CSS que suprime `outline` solo en modalidad `pointer`; no borres el foco con `blur()` ni lo impidas. Separá `:hover`/`:active` de `:focus-visible` en lugar de combinarlos en `:is()`, y conservá el anillo visible con teclado.
- Los paneles se derivan del hash: abrir agrega el detalle con [`app-history.ts`](src/lib/app-history.ts) y cerrar reemplaza el hash por la parada canónica (`panelStopHash`). No uses `window.history.pushState`/`replaceState` directamente: los helpers nativos preservan `__NA` y el árbol de Next para evitar recargas y restores asíncronos que pisen la URL. No reintroduzcas `<dialog>` nativo, `history.back()`, colas de reapertura, watchdogs ni contadores de revisiones en el ciclo de los paneles.
- **Controles primero simples.** Un botón es `<button type="button">` con texto visible (o `aria-label` solo si es un ícono) y `onClick`; como máximo un atributo ARIA de estado imprescindible (`aria-pressed`). No agregues a un botón atributos o eventos que dupliquen lo que el navegador ya resuelve: nada de `disabled`, `aria-hidden`, `tabIndex`, `onTouch*`, `onPointer*`, `onMouse*` ni recuperadores de toques. Si una fachada no está activa, su cartel no se monta. No uses `IntersectionObserver`, geometría, scroll ni estado asíncrono para habilitar o deshabilitar un control. Derivá el estado del hash, del DOM o del elemento nativo; ante una carrera, simplificá el flujo en lugar de sumar colas, watchdogs o listeners globales. La regla `local/simple-buttons` de ESLint bloquea `disabled`, `aria-hidden`, `tabIndex` y eventos distintos de `onClick` en `<button>`; una excepción exige `eslint-disable-next-line` con una condición semántica real, como el modo lectura forzado por movimiento reducido. Antes de tocar un control, releé la causa raíz en [design.md](design.md#corrección-móvil-de-foco-y-paneles). Conservá los recorridos táctiles repetidos de [`panels.spec.ts`](e2e/panels.spec.ts) en Chromium, Firefox y WebKit.

## Escena y accesibilidad

- La escena es decorativa y progresiva: todo el contenido debe existir en DOM semántico.
- Los carteles interactivos son botones reales, con nombre accesible traducido y foco visible.
- Los rótulos japoneses son paths SVG decorativos (`aria-hidden`, `lang="ja"`). No agregues una fuente japonesa al sitio.
- El modo lectura es obligatorio y es el fallback de `prefers-reduced-motion` y de no-JS. Conservá la copia de no-JS en `<noscript>` para no hidratar contenido duplicado cuando la escena está activa.
- Conservá una única firma en el pie, fuera de `<main>`, con el año UTC calculado en el servidor. En escena queda fija y visible sin sumar altura al scroll; en lectura y sin JavaScript queda en el flujo normal.
- Mantené los acentos propios del modo lectura dentro de `.reading-shell`; el contenido compartido de Experiencia conserva su paleta cian en el diálogo.
- Con movimiento reducido: sin pin, sin parallax, sin caminata y sin audio; las paradas se apilan como secciones normales.
- Usá enlaces para navegación y botones para acciones. Conservá el foco visible, el orden de teclado y la lectura móvil. Targets mínimos de 44×44 px.
- El audio nunca arranca solo: siempre detrás de un gesto del usuario y muteado por defecto.
- Configurá la pista del reproductor en [`soundtrack.ts`](src/content/soundtrack.ts); no descargues el MP3 antes del gesto ni reanudes la reproducción automáticamente.
- La música iniciada por el usuario sigue al abrir diálogos o cambiar de pestaña. Se detiene al pulsar Pausa o dejar la escena, incluido el paso a modo lectura.

## Flujo de trabajo y verificación

- Elegí las guías en el [índice de skills](.agents/skills/README.md). Antes de cambiar CSS o comportamiento del navegador, consultá `modern-web-guidance` para el patrón específico.
- Mantené [design.md](design.md) y este archivo al día con las decisiones de diseño y las convenciones que cambien. Revisá también el [README](README.md) cuando cambien los flujos de uso, enlaces o comandos. Hacé la revisión antes de cada commit y push.
- Durante las iteraciones, verificá según el impacto. Para documentación, texto o estilos menores, revisá `git diff --check`, los enlaces afectados y la vista local cuando corresponda. No corras la suite completa por un ajuste menor.
- Si cambia la lógica, los componentes o la navegación, corré las pruebas y los checks que cubran el cambio. Para scroll, hidratación o layout responsive, priorizá los flujos afectados en Chromium, Firefox y WebKit; usá el build si la verificación depende del comportamiento de producción.
- Mantené Playwright enfocado en recorridos críticos. Repetí en los tres motores los casos donde puede variar el comportamiento del navegador (hidratación, foco, toque o audio). Usá `*.chromium.spec.ts` para comprobaciones del servidor o de SEO y para recorridos secundarios; reservá las variantes visuales para la revisión local.
- Probá el audio con reproducción nativa en Playwright; en CI de Ubuntu usá una salida virtual. Los fallos de audio adjuntan eventos del elemento multimedia y de visibilidad.
- Mantené la imagen oficial de Playwright de CI alineada con la versión exacta de `@playwright/test` en `package-lock.json`. No reinstales los navegadores ni sus librerías en cada corrida; provisioná solo la salida virtual de audio. Ejecutá Playwright como `pwuser` con su propio `HOME` para que Firefox pueda arrancar. Conservá los límites de 10 minutos para el job y 4 minutos para Playwright, y la cancelación de corridas obsoletas por evento y referencia.
- Mantené la auditoría npm en un job separado que cubra el lockfile, incluidas las dependencias transitivas y de desarrollo. Bloqueá severidades altas y críticas y conservá el informe JSON en cada ejecución. Revisá el aviso y probá la corrección antes de cambiar dependencias; no apliques `npm audit fix` automáticamente en CI.
- Reservá la suite completa (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`) para antes de publicar o cerrar una fase, o cuando el usuario la pida. No la ates a un hook de cada commit local. [GitHub Actions](.github/workflows/ci.yml) la sigue ejecutando en cada push y PR. Informá qué verificaste y qué quedó pendiente.

## Commits, PRs y despliegue

- Estado del trabajo: Fases 5 y 6 integradas a `main` mediante el PR #1 (`610e8af`, CI aprobado). La corrección móvil de foco y paneles está implementada en la rama `fix/mobile-focus` con controles planos, capa de diálogo simple y estado derivado del hash. Confirmada en el iPhone 15 físico del usuario; quedan Android físico y lectores de pantalla. Usá [design.md](design.md) como registro de la revisión final y su [guía de revisión manual](design.md#revisión-manual-antes-de-vercel) para repetirla. La emulación no valida los dispositivos físicos ni los lectores de pantalla. Nunca hagas merge a `main` sin un pedido explícito del usuario.
- Para cerrar la meta de rendimiento móvil, compará la mediana de tres corridas de Lighthouse sobre el build de producción; no tomes el mejor puntaje como resultado. La última mediana de `/en` fue 82 (meta: 85).
- Cuando el usuario pida explícitamente hacer commit y push, delegá ambas operaciones a `git-publisher`, definido en [`.codex/agents/git-publisher.toml`](.codex/agents/git-publisher.toml). Pasale los archivos autorizados, el destino conocido y las verificaciones hechas. Esperá su resultado y comunicá el hash, la rama y el resultado del push.
- Si la herramienta de delegación solo permite elegir modelo y esfuerzo, usá los valores `model` y `model_reasoning_effort` del TOML e incluí sus instrucciones en el encargo.
- Escribí mensajes de commit breves, en inglés y en imperativo.
- En cada PR, resumí todos los cambios relevantes del diff contra la rama base y explicá su propósito e impacto. Detallá las verificaciones realizadas, sus resultados y los pendientes; adjuntá capturas de escritorio y móvil si cambia la UI.
- Revisá los cambios visuales primero en local. Desplegá a producción en Vercel cuando el usuario lo autorice explícitamente.
