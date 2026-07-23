# Grand Theft Auto VI — "Welcome to Leonida"

*A cinematic, scroll-driven **fan concept** landing page for GTA VI — a Vice City sunset /
synthwave tribute built as a pure static site with an award-site motion layer.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-open-ff2e88?style=for-the-badge)](https://sairamsrujan.github.io/gta6-leonida/)
&nbsp;
![Static site](https://img.shields.io/badge/build-none-1f6feb?style=for-the-badge)
![WebGL](https://img.shields.io/badge/WebGL-Three.js-7b2ff7?style=for-the-badge)
![Motion](https://img.shields.io/badge/motion-GSAP_+_Lenis-88ce02?style=for-the-badge)

> ⚠️ **Unofficial fan tribute.** Not affiliated with or endorsed by Rockstar Games or
> Take-Two Interactive. All trademarks and official media belong to their respective owners.

---

## Highlights

- **WebGL shader hero with a scroll-driven day → night cycle** — a hand-written GLSL
  synthwave sky/sun/ocean. As you scroll, the warm sun sinks into sunset, the sky deepens
  to night and a softly-shaded **moon rises** over a mirrored water reflection. Mouse-reactive,
  with grain + vignette; **⌘K → "Toggle Day / Night"**. Falls back to a CSS hero if WebGL is off.
- **Scroll-scrubbed reel** (rockstargames.com/VI style) — scrolling drives a pinned video
  **frame-by-frame** ("a motion, not a video"). The clip is encoded **all-intra** (every frame
  a keyframe) + faststart, so every seek is instant and scrubbing stays smooth.
- **Scroll-morphing particle system** (Three.js) — thousands of GPU particles morph
  **orb → VI logo → Vice City skyline** through a pinned section.
- **Pre-order ribbon + live countdowns** — a dismissible top ribbon and countdowns to
  **pre-orders on June 25, 2026** and the **Nov 19, 2026** worldwide launch.
- **Official cover-art showcase · downloadable wallpapers · gallery lightbox** — the revealed
  key art, a grid of official press artwork linking full-res, and a keyboard-navigable lightbox.
- **Interactive 3D car** (Three.js) — a neon low-poly vehicle in "The Garage" with
  drag-to-rotate orbit + idle spin, built procedurally from primitives.
- **The full motion layer** — Lenis smooth scrolling, pinned hero scrub, horizontal-scroll
  regions, sticky-stacking cards, split-text reveals, parallax, scroll-progress bar, count-up
  stats, velocity-reactive ticker, custom cursor + magnetic buttons + 3D tilt, a **command
  palette (⌘K)**, an ambient Web-Audio pad, and a live Vice City clock in the nav.
- **Fully responsive** — desktop, iPad and mobile; hamburger nav ≤ 900px; hover-only flourishes
  gated behind pointer/hover media queries; heavy effects trimmed on small screens.

Every motion feature **degrades gracefully**: if the CDNs or JS fail, or the visitor prefers
reduced motion, the full content still renders with native scroll — content is never hidden by
base CSS.

## Run it

Pure static — **no build step, no package manager.** Open `index.html`, or serve locally:

```bash
python3 -m http.server 5173
# then visit http://localhost:5173
```

> The **scroll-scrubbed reel** seeks into the video as you scroll, which needs a server that
> supports **HTTP range requests**. GitHub Pages does (the live site is fine), but some
> `http.server` builds don't — so this repo ships a tiny range-capable dev server:
> ```bash
> python3 .claude/serve.py 5183   # then visit http://localhost:5183
> ```

## What's inside

```
index.html        # structure, all sections, SEO/OG meta, CDN script tags
css/styles.css    # design tokens (:root) + components + responsive + reduced-motion (kept last)
js/main.js        # one IIFE; every effect a guarded setupX() (GSAP / Lenis / Three.js)
assets/
  reel.mp4        # scroll-scrubbed clip — all-intra H.264, 720p, faststart
  favicon.svg
```

## Tech

**HTML / CSS / JS** — no framework, no bundler. Motion loaded from CDN: **GSAP + ScrollTrigger**,
**Lenis** (smooth scroll) and **Three.js** (the hero shader, particle morph and 3D car).
Official GTA VI press screenshots and artwork are hotlinked from rockstargames.com (their CDN
serves only whitelisted image widths); every `<img>` falls back to a gradient if a link breaks.

## Customize

- **Dates & trailer** → top of `js/main.js`: `LAUNCH`, `PREORDER`, `TRAILER_ID`
- **Colors & gradients** → `:root` in `css/styles.css`
- **Swap the reel** → replace `assets/reel.mp4` (keep it **all-intra + ~720p + faststart** so
  scrubbing stays smooth) and bump the `?v=` on `#reelVideo`'s `data-scrub-src`
- Remove the CDN motion libraries and the site still works — static content + native scroll

## Credits

A fan concept — **built with Claude, directed by a human.** Official GTA VI media
© Rockstar Games / Take-Two Interactive, used here in an unofficial, clearly-labelled tribute.
