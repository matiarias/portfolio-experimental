# Callejón de noche

## Tarjetas sociales y revisión pendiente

Las tarjetas de 1200 × 630 usan la entrada del callejón y el rol profesional
en el idioma de cada ruta. El script de captura oculta los controles solo
durante la captura. Revisá cada propuesta estética de UI Taste con el
propietario antes de implementarla.

Los dos problemas observados en móvil en la preview de `c36effb` —el contorno
de foco en Cerrar y los enlaces, y los botones que dejaban de responder tras
abrir y cerrar un modal varias veces— quedaron corregidos en la rama
`fix/mobile-focus`. La prueba en un iPhone 15 físico (Chrome y Safari) mostró
que un botón `<button>` sin atributos extra y un modal simple de capa funcionan
más de 20 veces seguidas, mientras los carteles y el botón de audio del sitio
seguían bloqueándose. La solución fue aligerar los controles y el ciclo de los
paneles. El detalle, la causa raíz y la verificación están en
[Corrección móvil de foco y paneles](#corrección-móvil-de-foco-y-paneles).
La versión simplificada quedó confirmada en el iPhone 15 físico del usuario:
todos los botones responden sin reproducir el bloqueo. Quedan pendientes un
Android físico y los lectores de pantalla.

Para la próxima iteración, evaluar por separado que los botones se vean desde
que cada fachada entra en pantalla, sin aparición repentina, y revisar la
disponibilidad para toque y teclado de los controles que todavía están fuera de
la vista.

## Corrección móvil de foco y paneles

- **Foco pintado, no foco real.** El anillo amarillo se pintaba en botones y
  enlaces después de un toque porque el navegador conservaba `:focus-visible`
  sobre el control enfocado por el modal o el HUD. El foco real no se quita ni
  se difiere. [`use-input-modality.ts`](src/lib/use-input-modality.ts) escucha
  `pointerdown`, `touchstart` y `keydown` en captura y escribe
  `data-input-modality` en `<html>` después de hidratar, sin cambiar el HTML del
  servidor; las teclas modificadoras solas no cambian la modalidad
  ([`input-modality.ts`](src/lib/input-modality.ts)). En
  [`globals.css`](src/app/globals.css), `html[data-input-modality="pointer"] :focus-visible`
  suprime solo el `outline`; con teclado el anillo visible se conserva. Los
  selectores que mezclaban `:hover` y `:focus-visible` se separaron para que el
  puntero no active estilos de foco.
- **Diagnóstico y causa raíz.** El fallo no fue un bloqueo global de iOS ni un
  único atributo ARIA aislado: en el mismo iPhone, el botón mínimo de prueba y
  una página cruda completaron más de 15–20 ciclos seguidos, mientras los
  controles del sitio fallaban de forma intermitente. La evidencia apunta a
  tres mecanismos que se sumaban alrededor del botón:
  1. **Geometría que deshabilitaba el cartel.** `SceneHotspots` observaba los
     botones con `IntersectionObserver` y un umbral `0.999`; al no alcanzarlo
     escribía `disabled`, `aria-hidden` y `tabindex`, y el CSS aplicaba
     `pointer-events: none`. Con transforms del scroll, bordes subpíxel o
     callbacks atrasados, un cartel visible podía quedar realmente inerte o
     fuera del orden de foco. El umbral estricto y el `disabled` derivado de
     geometría eran la causa directa de que un cartel dejara de recibir toques
     mientras un `<button>` plano funcionaba.
  2. **Carrera de historial y sesión del panel.** El cierre usaba `<dialog>`
     nativo, `history.back()` asíncrono, cola de reapertura y un watchdog de
     700 ms; `openPanel` además adelantaba foco y sincronizaba el hash a mano.
     Un toque durante el cierre podía quedar encolado o ignorado, y el `click`
     sintético tardío de iOS podía caer en el escenario o en un diálogo que
     todavía se estaba cerrando. Esa carrera explica el bloqueo percibido tras
     abrir y cerrar el mismo panel varias veces.
  3. **Carrera de audio.** `SoundtrackControl` encadenaba `attemptRef`,
     `requested`, `playing`, `failed`, `onPlaying`, `onPause` y `onError`. Al
     tocar play/pausa rápido, una promesa de `play()` resuelta o rechazada
     (`AbortError`) fuera de orden dejaba el ícono y el estado desincronizados;
     el siguiente toque parecía no responder aunque el botón siguiera montado.
     Los atributos extra (`aria-haspopup`, `aria-label` duplicado, `aria-hidden`
     en un control enfocable) y `useFacadeTapRecovery.ts` con listeners táctiles
     agravaban la complejidad y abrían más caminos de eventos, pero `aria-label` o
     `aria-haspopup` por sí solos no bloquean un botón. La lección es que la sobrecarga venía de acoplar cada botón a
     observadores, máquinas de estado, historial y listeners de gestos; la
     solución fue quitar esos acoplamientos, no agregar más recuperaciones.
- **Botones mínimos.** La prueba en iPhone 15 físico confirmó que un `<button>`
  con solo `type="button"` y `onClick` funciona decenas de veces seguidas,
  mientras los carteles sobrecargados seguían fallando. Ahora cada cartel es un
  botón plano que solo existe mientras su fachada está activa:
  [`scene-actions.tsx`](src/components/scene/scene-actions.tsx) ya no usa
  `IntersectionObserver`, no escribe `aria-hidden`/`tabindex`/`disabled` ni
  `pointer-events` sobre los botones, y [`storefronts.tsx`](src/components/scene/storefronts.tsx)
  los renderiza directamente sobre la fachada. El nombre accesible sale del
  texto visible y el ícono decorativo queda con `aria-hidden`. El resto de los
  controles siguen el mismo criterio: Cerrar es un botón con `type="button"` y
  `onClick`; el gato conserva solo `aria-label` y `onClick`; el modo lectura
  conserva `aria-pressed`, `aria-label` (necesario en móvil, donde se oculta el
  texto), `disabled` con movimiento reducido y `onClick`; el audio conserva
  `aria-label`, `data-playing`, `onClick` y el `<audio>` con `preload="none"`. Se eliminaron `use-facade-tap-recovery.ts` y
  los listeners globales de recuperación de toques. La regla
  `local/simple-buttons` de [`eslint.config.mjs`](eslint.config.mjs) rechaza
  `disabled`, `aria-hidden`, `tabIndex` y eventos de gesto en `<button>`; la
  única excepción es el botón de modo lectura con movimiento reducido, que
  lleva su justificación inline.
- **Modal simple y estado derivado del hash.** Los paneles dejaron de usar
  `<dialog>` nativo y la máquina de sesión (`panel-session.ts` ya no existe).
  Hoy [`panel-surface.tsx`](src/components/panels/panel-surface.tsx) es una capa
  `position: fixed` con `role="dialog"`, `aria-modal`, `aria-labelledby`, foco
  inicial en el logro enlazado o en Cerrar, Escape, Tab contenido dentro del
  panel y foco devuelto al cartel o al enlace del HUD al cerrar. Su existencia y
  su contenido dependen solo de `panelHash`, derivado del hash de la URL:
  abrir hace `pushState` del detalle; cerrar reemplaza el hash por la parada
  canónica (`panelStopHash`) y avisa a `useHash`; Back/Forward abren y cierran
  solos. No hay `history.back()` pendiente, cola de reapertura, watchdog ni
  contador de revisiones. [`app-history.ts`](src/lib/app-history.ts) sigue
  escribiendo con los métodos nativos de `History` para preservar `__NA` y el
  árbol interno de Next y evitar recargas o restores asíncronos que pisen la
  URL.
- **Toques y audio.** El botón de música reproduce o pausa sin seguimiento de
  intentos: asigna `src` y llama `play()` dentro del gesto, refleja el estado en
  `playing`/`paused`, ignora `AbortError` al pausar rápido y pausa el audio al
  desmontarse (modo lectura o salida de la escena). El temporizador de
  diagnóstico y las sondas de prueba (`?debug=1`, `probe.html`) se retiraron al
  confirmar la causa.
- **Verificación.** `npm run lint`, `npm run typecheck`, `npm test` (Vitest: 9
  archivos, 38 tests), `npm run build` y `npm run test:e2e` (45/45 en Chromium,
  Firefox y WebKit, 2,4 min con `CI=1`) pasan. [`panels.spec.ts`](e2e/panels.spec.ts)
  cubre foco de teclado y de puntero, modalidad de entrada, deep links de About,
  Contacto y Experiencia, Back/Forward, reapertura en el mismo task y ciclos
  táctiles repetidos de cinco aperturas en Experiencia, About y Contacto. Un
  stress local en Chromium y WebKit móviles repitió 25 aperturas/cierres por
  toque y 10 ciclos de play/pausa sin errores. La prueba manual en el iPhone 15
  físico confirmó que todos los botones responden sin reproducir el bloqueo;
  quedan pendientes un Android físico y los lectores de pantalla.
- **Salvaguardas para futuras iteraciones.**
  - No quitar el foco real con `blur()`, `preventDefault()` ni moviéndolo a
    `body` para ocultar el anillo. La única fuente de verdad del pintado es
    `html[data-input-modality]`; con `pointer` el `outline` no se pinta y con
    `keyboard` sigue visible.
  - No volver a combinar `:hover`/`:active` con `:focus-visible` dentro de
    `:is()`. Los estilos de interacción táctil deben quedar separados de los de
    foco por teclado.
  - Mantener los botones planos: sin `disabled`, `aria-hidden`, `tabindex`,
    `pointer-events`, listeners de gesto ni observadores de geometría que puedan
    dejarlos inertes o fuera del foco. Si una fachada no está activa, su botón no
    se monta. La regla `local/simple-buttons` lo verifica en `npm run lint`; si
    bloquea un control nuevo, simplificá el control o justificá la excepción con
    una condición semántica real.
  - No volver a `window.history.pushState`/`replaceState` directamente: hacerlo
    atraviesa el parche de Next y puede disparar un restore asíncrono que pise
    la URL. Usar [`app-history.ts`](src/lib/app-history.ts) para conservar
    `__NA` y `__PRIVATE_NEXTJS_INTERNALS_TREE`.
  - No reintroducir `<dialog>` nativo, `history.back()` asíncrono, colas de
    reapertura ni watchdogs en el ciclo de los paneles. La fuente de verdad es
    el hash y el cierre se resuelve con `replaceState` síncrono.
  - Ante cualquier cambio en paneles, foco, historial o audio, correr `npm test`,
    `npx playwright test e2e/panels.spec.ts e2e/soundtrack.spec.ts` en los tres
    motores y la suite completa antes de publicar. Repetir además la prueba
    manual de la sección siguiente en un teléfono físico.

## Dirección visual

Dirección visual vigente del portfolio. El approach anterior —el autocine— queda
en stand by; su documentación sigue en [handoff-autocine-final](handoff-autocine-final/HANDOFF.md)
y sus bocetos en [design](design) como historial de exploración.
El material del autocine se conserva por ahora. El callejón no monta `SceneBackdrop`
ni usa el loop de esa maqueta. Si se limpia el directorio público, hacelo por
separado y revisá los enlaces a los recursos archivados antes de moverlos.

## Idea

Un callejón de Tokio a la noche, visto de perfil, con estética lofi y Paris
como guía del recorrido. La gata pixel-art está inspirada en la mascota de
Matias Arias.

El scroll vertical no acerca la cámara al fondo: desplaza la calle en horizontal.
No se avanza hacia adentro del callejón, se camina a lo largo de él.

Cada fachada es una sección del portfolio. El gato es el indicador de progreso.

## Estado y próximos pasos

- **Fase 1 — implementada.** La portada y las tres secciones
  son paradas de una tira horizontal. El HUD permite saltar entre paradas,
  cambiar de idioma sin perder la parada y alternar el modo lectura, que
  muestra todo el contenido y los enlaces reales.
- **Fase 2 — implementada para revisión local en `feat/alley-scene`.** Cuatro
  fachadas SVG independientes, rótulos japoneses vectoriales, halo por
  parada, cables, lluvia, grano y reflejos en el asfalto. La portada conserva
  su margen al hidratar.
- **Fase 3 — implementada para revisión local.** Rig SVG del gato con GSAP:
  camina, corre y cambia de dirección según la calle, se sienta al parar y se
  duerme por inactividad. El puntero cercano activa la mirada; acariciarlo
  funciona con clic, toque o teclado, todavía sin audio.
- **Fase 4 — implementada para revisión local.** Paneles de bio, experiencia
  y contacto. La experiencia de Santander se comparte con el modo lectura
  y conserva enlaces directos a cada logro.

- **Fase 5 — cerrada con verificación automatizada.** Encuadre
  móvil de una fachada por parada, menos capas, pausa en pestañas ocultas
  y foco en el destino al navegar en lectura. Pasaron 126 pruebas de
  Playwright en Chromium, Firefox y WebKit, más los recorridos táctiles
  en iPhone 13 y Pixel 7 emulados en ambas orientaciones. El build local
  de producción alcanzó 87 en rendimiento para `/en` y 88 para `/es`, con
  100 en accesibilidad en ambas rutas (Lighthouse móvil; metas: 85 y 95).
- **Fase 6 — implementada y verificada en CI.** Reproductor de _Gentle Pathways_,
  reflejos y detalles del gato ajustados e imagen social renovada. La entrega
  quedó integrada a `main` en el [PR #1](https://github.com/matiarias/portfolio-experimental/pull/1)
  (`610e8af`). El [CI del PR](https://github.com/matiarias/portfolio-experimental/actions/runs/45724629338)
  y el [de `main`](https://github.com/matiarias/portfolio-experimental/actions/runs/45725098848)
  pasaron: lint, tipos, build, Vitest y Playwright en Chromium,
  Firefox y WebKit. En Windows pasaron 30 unitarias y 141 E2E.
  La revisión local repitió el build y 108 E2E de navegación, paneles,
  ciclo de vida de la escena y audio en los tres motores; todos pasaron.
- **Suite de publicación.** Playwright pasó de 144 a 27 ejecuciones por
  corrida. Se mantienen en los tres motores navegación bilingüe, hidratación,
  lectura sin JavaScript y con movimiento reducido, foco y enlaces directos en
  Experiencia, toque y reproducción de audio. Chromium verifica además las
  rutas de SEO, las tarjetas sociales y el recorrido por scroll hasta Contacto.
  Los estados decorativos y las variantes finas de encuadre se revisan visualmente.
  En Windows, con `CI=1` y dos workers, las 27 pruebas pasaron en 75 s y la
  verificación local completa tardó 2 min 27 s, sin contar la instalación.
  En paralelo, CI audita el lockfile npm y guarda el informe por corrida.
  Las severidades altas o críticas hacen fallar ese job.
  El job de verificación usa la imagen oficial de Playwright para evitar
  descargar librerías de navegador con `apt` en cada corrida. Tiene un
  límite de 10 min; la ejecución de Playwright, de 4 min.
- **Corrección móvil de foco y paneles — verificada en local sobre `fix/mobile-focus`.**
  El foco real se conserva y el anillo solo se pinta con teclado; los modales se
  abren y cierran repetidamente sin carreras de historial. Detalle en
  [Corrección móvil de foco y paneles](#corrección-móvil-de-foco-y-paneles).
  Pasaron lint, tipos, 38 tests de Vitest, build y 45 E2E en los tres motores.
  Queda confirmarlo en el iPhone 15 físico y en lectores de pantalla.
- **Revisión final.** Las pruebas en iOS y Android físicos, la medición de
  60 fps en un Android de gama media y los recorridos con VoiceOver y NVDA
  siguen pendientes. También queda confirmar en hardware el anillo táctil
  suprimido y los ciclos repetidos de apertura y cierre. Los pasos para
  registrarlos están en la
  [guía de revisión manual](#revisión-manual-antes-de-vercel).
  No hay un teléfono físico disponible en la sesión de revisión, ni un
  entorno con VoiceOver o NVDA activo.
- **Pista.** Se conserva _Gentle Pathways_ por decisión del proyecto. El
  origen informado es un video público de YouTube; no consta la licencia
  de redistribución ni un crédito verificable.
- **SEO y marca.** El favicon simplifica el rostro del gato: gris pizarra,
  ojos verdes y bigotes sobre índigo. Las tarjetas sociales usan la escena
  real; las dos rutas se declaran como versiones del mismo perfil y se
  publican en el sitemap del dominio canónico. La raíz redirige a `/es`,
  que también es la variante `x-default`; `/en` conserva su URL.

### Revisión de rendimiento

- La primera medición de Fase 6 dio 82 en `/en` y 88 en `/es`.
- El 25 de noviembre de 2026, Lighthouse 13.6.0 en perfil móvil sobre el build
  de producción local dio 77, 82 y 89 en `/en`: **mediana 82**, debajo de la
  meta de 85. `/es` dio 79 en una corrida de control, no una mediana.
- Accesibilidad automatizada: 100 en las cuatro corridas. No hubo solicitudes
  al MP3 antes de interactuar.
- En `/en`, el LCP se mantuvo cerca de 1 s; el bloqueo total del hilo principal
  varió entre 438 y 1075 ms. El siguiente paso es perfilar las tareas largas
  del arranque, antes de ajustar la escena. Esta medición no sustituye la
  prueba de fluidez en un teléfono real.

### Revisión manual antes de Vercel

- Para repetir Lighthouse, compilá y serví con `npm run start -- --port 3100`.
  Con Chrome instalado, corré `npx --yes lighthouse@13.6.0 http://localhost:3100/es --only-categories=performance,accessibility`
  y repetilo para `/en`. Hacé tres corridas por ruta sin otras pruebas en
  paralelo y anotá la mediana. Metas: 85 en rendimiento y 95 en accesibilidad.
- Para probar desde un teléfono, iniciá el build con
  `npm run start -- --hostname 0.0.0.0 --port 3100`. Abrí `/es` y `/en` en
  la IP local de la computadora desde la misma red. Recorré las cuatro
  paradas en Safari de iOS y Chrome de Android, en vertical y horizontal.
  En cada fachada, tocá el cartel y abrí/cerrá el modal al menos cinco veces
  seguidas; comprobá que el botón Cerrar y el cartel sigan respondiendo, que
  la URL vuelva a `#about`, `#experience` o `#contact`, y que después de un
  toque no aparezca el contorno amarillo en Cerrar, carteles ni enlaces del
  HUD. Cerrá también `/es#experience/details`, `/en#about/details` y
  `/en#experience/1-1` y verificá que el hash se normalice sin recargar la
  página. Con teclado (o un teclado Bluetooth), confirmá que el anillo de foco
  vuelve a aparecer y que Escape devuelve el foco al cartel de origen.
- Con VoiceOver en Safari y con NVDA en Windows (Firefox o Chrome), probá
  «Saltar al contenido», el anuncio y la devolución de foco de cada diálogo,
  los encabezados en lectura y el cambio de idioma desde un logro. Comprobá
  que el audio continúe al abrir un diálogo o cambiar de pestaña si el
  navegador lo permite, y que se detenga al entrar en lectura sin reanudarse solo.
- En un Android de gama media, conectá el teléfono por USB con depuración
  habilitada, abrí `chrome://inspect/#devices` en Chrome de escritorio y
  capturá una traza en **Performance** de Inicio a Contacto, sin ralentizar
  la CPU. Registrá modelo, sistema, navegador, frecuencia de pantalla,
  tiempos de frame y frames perdidos durante el scroll. Meta: 60 fps
  (unos 16,7 ms por frame).

Nunca hacer merge a `main` sin un pedido explícito del usuario.

## Composición

- Escena fija a pantalla completa con `position: sticky`, sobre una tira de
  fachadas de unos cuatro viewports de ancho.
- Tres bandas de profundidad. La profundidad la dan las bandas, no un punto de fuga.
- En pantallas angostas y teléfonos apaisados, la fachada se centra
  independientemente del gato, que sigue al 38%. En cada parada queda una
  sola fachada completa; durante el desplazamiento pueden verse dos.
- El perfil móvil usa un fondo quieto, lluvia estática tenue y un solo
  reflejo. No dibuja la banda frontal, los cables, el grano ni el halo
  ambiental de los carteles; conserva el neón que sigue la forma de los glifos.
- Al ocultar la pestaña se pausa la animación CSS y se desconecta el ticker
  de la escena. Al volver, el motor lee el scroll real sin reproducir el
  desplazamiento que pudo ocurrir mientras estaba oculta.
- Fachadas frontales, sin perspectiva: la referencia de composición es un local
  visto de frente, no un corredor.
- Paradas, de izquierda a derecha:

| Parada       | Fachada                              | Sección               |
| ------------ | ------------------------------------ | --------------------- |
| `entrance`   | portón corredizo y cartel grande     | portada: nombre y rol |
| `about`      | ramen shop con cortina noren y vapor | sobre mí              |
| `experience` | edificio de oficinas                 | experiencia           |
| `contact`    | cabina telefónica y expendedora      | contacto              |

- La torre conserva sus ocho ventanas decorativas y el patrón de luces. Un
  único botón central abre la experiencia en una columna, del período más
  reciente al más antiguo.
- El HUD se agrupa a la derecha, en dos filas hasta 720 px.
  Home/Inicio es el primer enlace; los idiomas y el modo lectura forman
  un grupo aparte. El HUD no repite el nombre del cartel de portada.
  Durante el paseo, el enlace activo cambia al mismo cruce que el cartel
  y el reflejo. Entre fachadas conserva el último enlace activo.
- Los tres puntos de la indicación de scroll pulsan tres veces en escritorio
  y móvil. Con movimiento reducido no se animan.
- La firma «Matias Arias · año» queda fija abajo a la derecha en toda la
  escena, en jade apagado y sin sumar altura al scroll. En móvil, la
  indicación de scroll queda por encima de la firma. En lectura (también
  sin JS), cierra el contenido a la izquierda con un separador corto y
  ámbar suave (`#E8BA83`). El año UTC se calcula al generar el HTML y se
  renueva al volver a compilar.
- _Gentle Pathways_ usa un botón de reproducir/pausar junto a Modo lectura,
  en la segunda fila en móvil. El título aparece al sonar en escritorio.
  No hay descarga ni reproducción antes de pulsarlo. Sigue al abrir diálogos
  o cambiar de pestaña, sujeto al navegador. Se detiene al pulsar Pausa o al
  salir de la escena, incluido el modo lectura, y no se reanuda sola.
  El ícono y el título siguen el estado real del elemento de audio.
- El gato queda anclado al 38% del ancho de pantalla. La calle se mueve debajo de él.
- La entrada se compone con margen fluido y se queda en `x = 0` durante toda
  la primera pausa: no se recentra al arrancar GSAP. El perfil móvil entra
  hasta 720 px y se extiende hasta 950 px con puntero táctil.
- Las [fachadas](src/components/scene/facades) y los carteles se renderizan en el
  servidor. El cliente mueve sus contenedores, no vuelve a construir el arte.

## Paleta

| Token            | Valor     | Uso                           |
| ---------------- | --------- | ----------------------------- |
| `--ink`          | `#05060f` | fondo profundo                |
| `--night-900`    | `#0b1020` | cielo alto                    |
| `--night-800`    | `#121a2e` | edificios en sombra           |
| `--night-700`    | `#1b2540` | superficies                   |
| `--neon-magenta` | `#ff2e88` | acento primario               |
| `--neon-cyan`    | `#22e0ff` | acento secundario             |
| `--neon-amber`   | `#ffb347` | luz cálida y portada          |
| `--neon-jade`    | `#83edc3` | cabina y reflejos de contacto |
| `--neon-violet`  | `#8b5cf6` | acento terciario              |
| `--paper`        | `#fff4e6` | texto principal               |
| `--muted`        | `#9aa6bd` | texto secundario              |
| `--ground`       | `#0a0d18` | asfalto mojado                |

Cada fachada tiene un neón dominante asignado en
[scene.ts](src/content/scene.ts). El resto de la escena se mantiene en índigo
profundo para que el color sea información, no decoración.
El reflejo de la acera toma el color del cartel con `data-lit-facade` apenas
el gato cruza el borde de la fachada, sin esperar al capítulo del HUD. Entre
fachadas no hay reflejo del neón.

En modo lectura, los títulos y los nombres de los logros quedan en marfil.
El ámbar suave (`--reading-accent`, `#e8ba83`) destaca el subtítulo y las
fechas, viñetas y divisores de Experiencia. El jade se conserva en las
tarjetas de Contacto y el modal de Experiencia mantiene su cian.

## Tipografía

- Títulos y body: Geist, ya instalada como fuente local.
- Acentos, HUD y etiquetas cortas: pila monoespaciada del sistema.
- Los rótulos japoneses son paths SVG decorativos extraídos de Noto Sans JP
  ([OFL](src/content/NotoSansJP-OFL.txt)). No se descarga ninguna fuente japonesa.
  Los futuros controles tendrán nombres accesibles traducidos.

## Materiales

- Gradientes, tramas y sombras de contacto distinguen el metal, la tela,
  el hormigón y el vidrio. El grano es una textura SVG estática.
- Una capa de lluvia usa una textura repetida y se mueve con `transform`.
  Su contraste se reduce en móvil; no se anima con movimiento reducido.
- Los charcos usan gradientes y una máscara de líneas. El halo del neón
  usa un gradiente radial sin filtros grandes.

## Movimiento

### Implementado

- [`scene.ts`](src/content/scene.ts) define las paradas y los tramos de pausa.
  [`alley-engine.ts`](src/lib/alley-engine.ts) traduce progreso normalizado a
  desplazamiento, con easing cúbico entre paradas y sin acceso al DOM.
- [`stage.tsx`](src/components/scene/stage.tsx) fija el viewport con `sticky`
  dentro de un contenedor alto. ScrollTrigger mide el progreso (sin `pin`).
  Un solo callback de `gsap.ticker` escribe el desplazamiento con `quickSetter`:
  fondo `0.15×`, calle `1×` y primer plano `1.35×`. El callback se duerme cuando
  se asientan tanto la calle como la pose.
- [`alley.tsx`](src/components/alley.tsx) lee la parada activa del hash vía
  [`useHash`](src/lib/use-hash.ts). La navegación explícita actualiza el
  historial y salta al destino; el scroll reemplaza el hash al asentarse o
  después de un salto grande. Se mantienen `#about`, `#experience` y `#contact`
  en ambos idiomas. Los tres paneles usan `#<sección>/details`. Los enlaces
  anteriores `#experience/<id>` abren el mismo modal y llevan al logro
  correspondiente; también funcionan al cambiar de idioma y en lectura/sin JS.
- Los carteles se construyen como tubos de neón sobre una placa de metal
  oscuro: el brillo sale de los glifos, con un halo que sigue sus formas y
  un derrame breve fuera de la placa. El encendido sigue al gato, tenue en
  reposo y pleno al entrar en la fachada, independientemente del hash. La
  transición usa `ease-in-out` y no hay parpadeos.
- El material cambia por fachada: ámbar sobrio en la portada, rosa cálido
  en el ramen, cian tras vidrio ahumado en la torre y jade sobre acrílico
  en la cabina. Todos comparten la misma geometría y transición.
- El gato usa el desplazamiento horizontal real entre frames: el rig no da
  pasos mientras la calle está quieta o en un salto directo de cámara.
  [La lógica de zancada](src/lib/cat-motion.ts) es pura. En modo lectura,
  con movimiento reducido o sin JavaScript se conserva el contenido sin el rig.
- Los ojos, las pupilas y el trazo de los párpados comparten la alineación
  sobre el hocico para que la expresión se mantenga al dormir.
- El gato tiene pelaje gris pizarra, iris verde hoja claro y dos grupos de
  bigotes que acompañan el giro de la cabeza. Los del lado lejano son más
  tenues para mantener el perfil.

- Panel como capa fija con `role="dialog"` y expansión con GSAP desde la
  geometría del disparador, sin cargar Flip. Sin disparador visible, se usa una
  entrada breve por escala y opacidad. La entrada se acota a 400 ms de tiempo
  real: si el hilo principal se frena, el panel termina de entrar en lugar de
  arrastrarse por el _lag smoothing_ de GSAP.
- Los paneles se mantienen centrados. Si el contenido no cabe, solo se
  desplaza su cuerpo; los controles de idioma y cierre quedan a la vista.

## Interacción

El callejón se recorre por scroll o desde el HUD; el contenido completo también
se consulta en modo lectura. Los controles aparecen cuando el gato entra en la
fachada y siguen disponibles hasta que sale. Los botones recortados por el
viewport quedan fuera de la interacción y del orden de teclado. El gato
responde al movimiento y se puede acariciar.

| Momento                                       | Respuesta                                                                  |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| Scroll                                        | La calle se desplaza, el gato camina y los carteles se encienden al llegar |
| Clic, toque o teclado en el ramen o la cabina | Se abre el panel de bio o contacto                                         |
| Clic, toque o teclado en «Ver experiencia»    | Se abre toda la trayectoria, con scroll dentro del modal                   |
| Cursor cerca del gato                         | Las pupilas lo siguen                                                      |
| Clic, toque o teclado sobre el gato           | Se acurruca; el ronroneo queda para la fase de audio                       |
| Pausa en la calle                             | Se sienta y, tras unos 8 segundos de inactividad, se duerme                |

En móvil no hay hover: cada interacción se resuelve con tap y los targets tienen
al menos 44×44 px. El gesto vertical sigue desplazando la página; no se secuestra
el scroll horizontal.

Los enlaces de Contacto usan jade sobre azul petróleo. En el panel se ven como
placas retroiluminadas de la cabina; en lectura mantienen su formato de tarjetas.

## Accesibilidad

- El modo lectura es obligatorio y es, a la vez, el fallback de
  `prefers-reduced-motion` y de no-JS.
- Con movimiento reducido: sin pin, sin parallax, sin caminata y sin audio; las
  paradas se apilan como secciones normales.
- El modo lectura contiene el contenido en HTML semántico. Las capas visuales
  quedan fuera del árbol de accesibilidad; el HUD, el gato y los controles de
  la parada tienen foco visible y nombre traducido.
- Escape o el botón Cerrar cierran los paneles. Se restaura el foco al
  disparador después de actualizar el historial; sin disparador, al enlace de
  la parada en el HUD.
- El foco real permanece en el control activo también tras un toque o clic. El
  CSS usa `html[data-input-modality="pointer"]` para no pintar el anillo en esa
  modalidad y lo mantiene visible con teclado; no se usa `blur()` ni se elimina
  el foco para ocultarlo.
- El panel abierto se deriva del hash: abrir agrega el detalle al historial y
  cerrar reemplaza el hash por la parada canónica con `replaceState`, sin
  máquina de sesión, `history.back()` ni watchdog. La capa `role="dialog"`
  mantiene el foco inicial en el logro enlazado o en Cerrar, atrapa Tab y
  devuelve el foco al cartel de origen o al enlace del HUD. Los carteles son
  botones planos que solo se montan cuando su fachada está activa, sin
  observadores de geometría ni recuperación de toques.

## Referencias

Las imágenes de referencia son mood board, no assets de producción. Aportan
paleta, densidad de carteles, asfalto mojado, halation y vocabulario de props
(bicicletas, expendedoras, plantas, aires acondicionados, cortinas noren).

No se usan como placa: el paneo lateral rompe su perspectiva de un punto,
una pintura única no se puede separar en capas de parallax y se perdería
el control del patrón de luces de la fachada.

## Fuera de alcance

- Un quinto local o una sección nueva.
- 3D real, WebGL o three.js.
- Tema claro.
- Cambiar la pista del callejón, _Gentle Pathways_.
- Retirar o mover el material histórico del autocine como parte de la Fase 6.
