# GTA VI — "Welcome to Leonida" (fan concept site)

A cinematic, scroll-driven **Grand Theft Auto VI** fan/concept landing page (Vice City / synthwave).
Deployed to **GitHub Pages** (`sairamsrujan/gta6-leonida`).

## Stack & architecture
- **Pure static HTML/CSS/JS — NO build step, NO framework, NO package manager.** Edit the source files
  directly; the browser runs them as-is.
- Motion libs load from CDN (order matters): **GSAP + ScrollTrigger**, **Lenis** (smooth scroll),
  **Three.js r128** (global `THREE`). All in `index.html`.
- Three files do all the work:
  - `index.html` — structure, all section markup, SEO/OG meta, CDN script tags.
  - `css/styles.css` — design tokens in `:root`, components, responsive; **the `prefers-reduced-motion`
    block must stay LAST**.
  - `js/main.js` — one IIFE; every effect is a guarded `setupX()` called from `init()`.
- `assets/` — favicon, `reel.mp4` (scroll-scrubbed video), `.claude/launch.json` (preview config).

## Run / preview
- Local dev = a static file server. Preview config is `.claude/launch.json` (name **`gta6`**), which runs
  **`.claude/serve.py`** on **port 5183**. Start it with the Claude Preview MCP (`preview_start gta6`),
  not raw Bash. `serve.py` is a tiny **range-request-capable** static server — needed so the scroll-scrub
  `<video>` can *seek* (plain `python3 -m http.server` on older Pythons can't, and scrubbing breaks).
- Verify with `preview_eval` (DOM/state) + `preview_screenshot`; check `preview_console_logs` for errors.
- **Headless preview can't render the mobile WebGL hero** (rAF throttled → black canvas; ScrollTrigger
  pin mis-positioned). Sanity-check responsive layout with the **tablet (768) preset** + DOM metrics, and
  confirm the real mobile hero on an actual phone. Eval'd `innerWidth`/widths also collapse — trust screenshots.

## Conventions (do not drift)
- **Cache-bust on every edit:** bump `css/styles.css?v=N` / `js/main.js?v=N` in `index.html` — the
  python server + Chrome serve stale assets otherwise.
- **Graceful degradation is required.** `motion = hasGSAP && !reduceMotion`; guard every GSAP/Three/WebGL
  effect with `if (!motion) return;`. Never hide content with base CSS — a CDN/JS failure must degrade to
  fully-visible static content.
- **Official Rockstar media is hotlinked**, current pattern (verified, no CORS — do NOT add `crossorigin`):
  `https://www.rockstargames.com/VI/_next/static/media/{File}.jpg?akim=1&imwidth={W}` (widths 420–3840).
  Always add `onerror="this.remove()"` to media `<img>`. Filenames have odd hashes (incl. literal `..jpg`)
  — copy exactly.
- This is a **fan concept**; the colophon credits it as such (built with Claude, directed by a human).

## Key facts
- Launch date in copy: **Nov 19, 2026** (PS5 / Xbox Series X|S). Pre-orders open **June 25, 2026**
  (`PREORDER`/`LAUNCH` consts in `js/main.js` drive the top **ribbon** + the `#preorder` countdowns).
- The hero is a hand-written **GLSL fragment shader** (sky/sun/moon/ocean) with a scroll-driven
  day→night transition; the VI wordmark sits centred over the sun; ⌘K opens a command palette
  ("Toggle Day / Night", etc.). The sun/moon + their water reflection are dialled-in — don't change them
  casually.
- **Scroll-scrubbed reel** (`#reel`, `setupReel`): scrolling drives `video.currentTime` (lerp-smoothed),
  rockstargames.com/VI style. Source is `assets/reel.mp4` (~7.5 MB, H.264 faststart), `preload="none"`,
  **lazy-loaded on the first IntersectionObserver hit** (never at page boot). Swappable via
  `data-scrub-src` on `#reelVideo` (bump its `?v=` when re-exporting). Needs the range server (above).
- **Other built sections/effects:** cover-art showcase (`#coverart`), downloadable **wallpapers**
  (`#wallpapers`) + a **lightbox** (`setupLightbox`, derives the 2560-wide URL from the thumb), the
  particle morph (`#immerse`, `setupMorph` → orb → VI → Vice City skyline), and the stacking cards (`#stack`).

## Responsive (mobile + iPad)
- Hamburger menu kicks in at **`@media (max-width: 900px)`** (so iPad portrait gets it, not the cramped
  desktop nav). Use **`overflow-x: clip`** (NOT `hidden`) on `html`/`body` — `hidden` makes them scroll
  containers and breaks the stack's `position:sticky`. Grids collapse via the 980/760/560/440 breakpoints.

## Deeper docs
**Read `.claude/skills/frontend/SKILL.md` before non-trivial UI work** — it holds the design system,
motion conventions (`data-*` hooks), and hard-won gotchas (ScrollTrigger pin `refreshPriority` ordering,
pinned-element shrink-wrap + hero centering, headless-preview quirks, GLSL single-scope variable
collisions, the Rockstar media URL pattern, etc.).

## Deploy
GitHub Pages. **Do not commit or push unless asked** — confirm first (it's a public deploy).
