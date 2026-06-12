# Grand Theft Auto VI — Concept Site

A cinematic, **scroll-driven** single-page **fan concept** for GTA VI — Vice City
sunset aesthetic with an award-site motion layer: buttery smooth scrolling, a pinned
hero that plays as you scroll, horizontal-scroll regions, sticky-stacking cards,
split-text reveals, parallax, a custom cursor, magnetic buttons and 3D tilt.

Built with **HTML / CSS / JS** + **GSAP ScrollTrigger** & **Lenis** (via CDN).
No build step. Every effect degrades gracefully — if the CDNs or JS fail, or the
visitor prefers reduced motion, the full content still renders with native scroll.

> ⚠️ Unofficial fan tribute. Not affiliated with or endorsed by Rockstar Games or
> Take-Two Interactive. All trademarks belong to their respective owners.

## Run it

It's static — open `index.html`, or serve locally:

```bash
# Python
python3 -m http.server 5173
# then visit http://localhost:5173

# or Node
npx serve .
```

## What's inside

```
index.html        # structure + SEO/OG meta + GSAP/Lenis CDN tags
css/styles.css    # design system + motion components + responsive + reduced-motion
js/main.js        # GSAP/Lenis orchestration, all effects, guarded fallbacks
assets/favicon.svg
```

## Motion / interaction layer

- **WebGL shader hero with a day→night cycle** — a real-time GLSL synthwave sky that
  transitions **as you scroll**: the warm sun sinks (sunset), the sky deepens to night,
  and a softly-shaded **moon rises** while the starfield brightens. Mouse-reactive,
  with grain + vignette. Falls back to the CSS hero if WebGL is unavailable.
- **Scroll-morphing particle system** (Three.js) — ~13k GPU particles in the
  "A world that takes shape" section that morph **sphere → VI logo → city skyline**
  as you scroll through the pinned section.
- **Interactive 3D car** (Three.js) — a neon-lit low-poly vehicle in "The Garage"
  with **drag-to-rotate** orbit + idle auto-rotate, built procedurally from primitives.
- **WebGL liquid-ripple gallery** — hovering a gallery image runs a real-time
  ripple/displacement shader (textures lazy-loaded per image; falls back to the static
  image if WebGL/CORS is unavailable).
- All Three.js / WebGL features degrade gracefully (gradient backdrops, static images)
  when unavailable or under reduced-motion.
- **Lenis smooth scrolling** — inertial, "buttery" momentum scroll
- **Pinned hero scrub** — the VI logo scales + fades, sun rises, palms part as you scroll in
- **Horizontal-scroll regions** — a pinned, sideways-scrolling tour of Leonida
- **Sticky-stacking cards** — "three ways to play" stack and scale as you pass
- **Section scroll-snap** — Lenis-aware, gentle proximity snap to major sections
- **Page-transition curtain** — paneled wipe + VI logo on nav navigation
- **Image-trail cursor** — postcards trail the pointer across the gallery
- **Ambient audio toggle** — a Web Audio synth pad (no audio file), with EQ-bar button
- **Split-text reveals** — section headings mask up word-by-word
- **Parallax** layers, **count-up stats**, **velocity-reactive ticker** (skews with scroll speed)
- **Custom cursor** with hover labels, **magnetic** buttons, **3D tilt** cards
- **Scroll progress bar**, animated FAQ accordion, scroll-reveal everywhere

## Real media

All imagery is now **official GTA VI press screenshots** hotlinked from
rockstargames.com (via their Next.js image optimizer — note it only serves
whitelisted widths: 640/1280/1440/1600/1920/…). Jason & Lucia character stills,
one screenshot per Leonida region, trailer poster, stack cards, gallery, and the
image-trail cursor. Screenshots © Rockstar Games / Take-Two Interactive — credited
in the footer; this remains a clearly-labelled fan tribute. Each `<img>` falls back
to its gradient if a link breaks. (No CORS on their CDN, so the gallery WebGL ripple
quietly falls back to static images.)

**Ambient video** (Pexels, verified hotlinks): the trailer poster plays a live night-city
aerial loop, each "Live the dream" card runs a themed loop (night drive / palm beach /
everglades), the story section has a low-opacity ocean backdrop, and the Vice City region
card plays on hover (desktop). All video is `preload="none"`, lazy-activated by
ScrollTrigger, paused off-screen, removed under reduced-motion / Save-Data — the
photo layer always remains as fallback.

## Editorial design pass

WebGL hero now renders an **ocean with a specular sun/moon reflection** that follows
the day→night scroll cycle; detailed palm silhouettes; SVG line-icon set (no emoji);
mono `meta-label` captions (region coordinates, gallery FIG numbers); 3-column footer;
hairline nav with outline CTA; reduced tint opacities so photography reads realistic.

## Content sections

Hero · stats · countdown · trailer · characters (Jason & Lucia) · Leonida regions ·
features · "live the dream" stack · gallery · editions · FAQ · pre-order · footer.

- **Live countdown** to Nov 19, 2026 (flips to "OUT NOW" after)
- **Trailer modal** — embeds the official Rockstar Trailer 1 (verified via YouTube oEmbed)
- **Newsletter** with client-side validation
- Accessible: skip link, focus states, `aria` on nav/modal, full `prefers-reduced-motion` path

## Intelligence layer

- **Official VI logo** in the hero (press PNG, text fallback)
- **Command palette** — ⌘K / Ctrl-K / `/`: jump anywhere, play trailer, toggle sound, toggle day/night, build notes
- **Chapter HUD** — right-edge wayfinding rail, scroll-synced (desktop)
- **Time-aware sky** — visitors after 7 PM land on the night/moon hero; live `Vice City · 9:42 PM EST` clock in the nav
- **Live intel ticker** — drifting "active units / heat / wanted levels" stats
- **Text decode** on kickers & nav, **card spotlight** following the cursor, **rare night lightning** in the shader
- **Countdown humanizer** ("That's ~23 weekends…") and a **colophon / Build Notes** overlay (footer link)

## Customize

- Launch date / trailer ID → top of `js/main.js` (`LAUNCH`, `TRAILER_ID`)
- Colors & gradients → `:root` in `css/styles.css`
- Motion libraries are loaded from CDN in `index.html`; remove them and the site
  still works (static + native scroll).
