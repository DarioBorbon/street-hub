# STREET HUB — FIRST DROP

Landing de expectación de **Street Hub**, un futuro evento de moda urbana, cultura independiente y marcas emergentes españolas proyectado en Zaragoza (edición 2027, sin fecha confirmada).

La página solo tiene tres protagonistas: fondo negro, el isotipo oficial SH y un panel mecánico **Split-Flap** que va formando mensajes.

- Web estática: HTML + CSS + JavaScript vanilla. Sin frameworks, sin backend, sin dependencias externas.
- Compatible con GitHub Pages (todas las rutas son relativas).

## Estructura

```
street-hub/
├── index.html              Página única (SEO, Open Graph, Twitter Cards)
├── css/styles.css          Estilos, composición responsive y módulos split-flap
├── js/split-flap.js        Panel, secuenciador de mensajes y sonido opcional
├── assets/
│   ├── logos/              SVG originales de Street Hub (sin modificar)
│   ├── fonts/              Vacía: aquí van las fuentes locales si se añaden
│   ├── favicon.svg         Isotipo original
│   ├── apple-touch-icon.png
│   └── og-image.png        Imagen para redes (1200 × 630)
├── .nojekyll               Evita que GitHub Pages procese la web con Jekyll
├── .gitignore
└── README.md
```

## Ejecutar en local

Abre `index.html` directamente en el navegador, o sírvela con cualquier servidor estático desde esta carpeta, por ejemplo:

```
npx serve .
```
(o `python -m http.server 8000` si tienes Python).

## Cambiar los mensajes del panel

En `js/split-flap.js`, al principio del archivo:

```js
const MESSAGES = ['COMING SOON', 'STREET HUB', 'MUY PRONTO', 'NEW TALENT', 'DISCOVER', 'ZARAGOZA', 'NEXT DROP'];
```

- Máximo **11 caracteres** por mensaje (el panel tiene 11 módulos fijos).
- Caracteres admitidos: A–Z, 0–9 y espacio. Sin tildes ni Ñ (no existen en el tambor del panel).
- El primer mensaje es el que se forma en la intro. Después del último se vuelve al primero.
- Otros ajustes en el mismo bloque: `HOLD_MS` (tiempo visible de cada mensaje) y `STEP_MS` (velocidad de cada solapa).

## Sustituir los logotipos

Sustituye los archivos de `assets/logos/` manteniendo el mismo nombre. La página usa `SH_isotipo_lima.svg`.
El favicon es `assets/favicon.svg` (copia del isotipo). `og-image.png` y `apple-touch-icon.png` habría que regenerarlos.

> El SVG original tiene más margen a la izquierda que a la derecha. En `styles.css`, `.mark` lo compensa con `translateX(-2.7%)` para que se vea centrado sin tocar el archivo. Si cambias el SVG, revisa ese valor.

## Fuentes

No se han incluido archivos de fuentes, así que la página usa alternativas del sistema:
- IBM Plex Mono → `ui-monospace`, SF Mono, Cascadia Mono, Menlo, Consolas…
- Space Grotesk → Helvetica Neue / Arial.

Para usar las fuentes corporativas, copia en `assets/fonts/` los `.woff2` (IBM Plex Mono y Space Grotesk son de licencia SIL Open Font License) y descomenta los bloques `@font-face` del principio de `css/styles.css`.

## Accesibilidad y rendimiento

- **Movimiento reducido** (`prefers-reduced-motion`): sin animaciones; los mensajes cambian de forma instantánea.
- Botón **Pause / Play** para detener el bucle y botón **Sound** (desactivado al entrar), accesibles con teclado.
- El panel es `aria-hidden`; los lectores de pantalla leen solo el mensaje completo (elemento `role="marquee"`), no las letras intermedias.
- El bucle se detiene cuando la pestaña no está visible (Page Visibility API). No hay bucles de JavaScript activos entre transiciones.
- Las solapas se animan con transformaciones 3D (Web Animations API); el sonido se sintetiza con Web Audio API, sin archivos de audio.

## URL pública (pendiente)

Cuando la web tenga URL definitiva, edita `index.html`:
1. Cambia `og:image` y `twitter:image` a la URL absoluta, p. ej. `https://TU-USUARIO.github.io/street-hub/assets/og-image.png` (las redes sociales necesitan URL absoluta para mostrar la imagen).
2. Descomenta `og:url` y pon la URL de la página.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `street-hub`), público, sin README.
2. Desde esta carpeta:
   ```
   git init
   git add .
   git commit -m "Street Hub — First Drop"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/street-hub.git
   git push -u origin main
   ```
3. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)` → **Save**.
4. En uno o dos minutos la web estará en `https://TU-USUARIO.github.io/street-hub/`.

## Pendiente

- Fuentes corporativas locales (ver «Fuentes»).
- URL pública en las etiquetas Open Graph (ver «URL pública»).
- Experiencia web 3D completa: fase posterior del proyecto.
