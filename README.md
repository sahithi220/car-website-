# NOCTIS

A minimal, single-page scrollytelling website for **NOCTIS**, a fictional electric car brand set in a city at blackout night where the vehicle's light signature is the only illumination.

Built entirely with **plain HTML, CSS, and vanilla JavaScript** — no frameworks, no build tools, no bundlers, and no third-party animation libraries.

---

## Live Preview / Local Setup

Because the site loads WebP frame sequences into `<canvas>` over HTTP, serve the root directory with any static local server:

- **VS Code Live Server**: Right-click `index.html` → **Open with Live Server**
- **Node (`serve`)**:
  ```bash
  npx serve .
  ```
- **Python**:
  ```bash
  python -m http.server 8080
  ```

---

## Architecture & File Structure

```text
├── index.html          # Semantic single-page markup & Google Fonts
├── styles.css          # Design tokens, flat hairline layout, responsive & reduced-motion rules
├── config.js           # Tunable heights, frame counts/paths, chapter ranges, callout coords & lineup data
├── main.js             # Preloader, rAF scrollytelling canvas renderer, HUD, cursor, grain & accordion
└── assets/
    └── frames/
        ├── hero/               # 599 WebP frames (1600px wide, q78 — 12.35 MB)
        ├── hero-mobile/        # 599 WebP frames (960px wide, q72 — 5.60 MB)
        ├── dismantle/          # 200 WebP frames (1600px wide, q78 — 9.16 MB)
        └── dismantle-mobile/   # 200 WebP frames (960px wide, q72 — 4.56 MB)
```

> **Lineup Image Placeholder Note:** All 5 models in Section 4 currently reference `assets/frames/dismantle/frame_0001.webp` as a family placeholder in `config.js` (with target `assets/cars/<model>.webp` paths documented beside each entry).

---

## Design System

Strict flat visual rules — **no gradients, no glassmorphism/blur, no drop shadows, and no rounded cards**:

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--asphalt` | `#07080A` | Primary page & stage background |
| `--graphite` | `#121418` | Allocation panel surface |
| `--fog` | `#8A8F98` | Secondary copy & HUD labels |
| `--bone` | `#EDEAE4` | Primary display & body typography |
| `--xenon` | `#CFE3FF` | Light bars, cursor, progress line, active accents |
| `--taillight` | `#E1251B` | Active chapter tick & button hover accent |
| `--hairline` | `rgba(237, 234, 228, 0.12)` | 1px structural dividers & callout lines |

- **Typography (Google Fonts):**
  - **Display:** `Archivo` variable font (`wdth 125`, expanded, weights `300`/`400`, uppercase)
  - **Body:** `Inter` (`400`, `line-height: 1.6`, `max-width: 52ch`)
  - **HUD / Mono:** `JetBrains Mono` (`400`, uppercase, `letter-spacing: 0.12em`)
- **Motion Curve:** `cubic-bezier(0.16, 1, 0.3, 1)` across transitions.

---

## Key Features

### 1. Preloader & Ordered Frame Streaming
- Displays the `NOCTIS` wordmark, a center-expanding xenon bar, and a `000`–`100` mono counter.
- Decodes and caches Hero frames `1–40` before revealing the page, then continues loading the remaining Hero (`41–599`) and Dismantle (`1–200`) frames in sequence in the background (with on-demand neighbor priority if you jump ahead).
- Automatically selects `-mobile` frame sets below `768px` viewport width.

### 2. Pinned Canvas Scrollytelling (`#hero` & `#dismantle`)
- **Single `requestAnimationFrame` loop** with scroll smoothing (`lerp 0.15`), `devicePixelRatio` capped at `2`, and nearest-loaded-frame fallback.
- **Responsive framing:** `cover`-fit on landscape screens; `contain`-fit vertically centered on `--asphalt` on portrait screens so the car is never cropped.
- **Section 1 — Hero (`600vh`):** Scrubs 599 continuous frames across 4 sky-positioned chapters, updates the left-edge mono telemetry HUD (`01/04`–`04/04`, `000`–`118 KM/H`, `0.0`–`4.2 KM`), fills the 1px bottom xenon progress bar, and fades the canvas out over the last 5% of scroll.
- **Section 3 — Dismantle (`350vh`):** Scrubs 200 frames from assembled monocoque to full exploded view, then reveals 4 SVG hairline callouts (`BODY`, `DRIVE`, `BATTERY`, `LIGHT`) anchored to the rendered vehicle coordinates starting at `70%` progress.

### 3. Statement, Lineup Accordion & Reserve
- **Section 2 — Statement (`100vh`):** Scroll-linked word-by-word opacity reveal (`15%` → `100%`).
- **Section 4 — Lineup (`100vh`):** 5-slide horizontal accordion (`01 GT-E`, `02 S`, `03 X`, `04 R`, `05 ONE`) with `80ms` hover debounce, `0.7s` `flex-grow` transitions, `12px` flat paint swatches, keyboard arrow navigation (`aria-expanded`), and `72px` vertical stacked rows on mobile (`< 768px`).
- **Section 5 — Reserve (`100vh`):** Xenon-outlined CTA with a `2px` taillight-red hover tick and an inline allocation request form synced with the selected lineup model and paint finish.

### 4. Global Polish & Accessibility
- **Custom `"Headlight"` Cursor (`pointer: fine` only):** `6px` xenon dot inside a `28px` ring (`0.18` lerp) that morphs into a `44×2px` light bar with contextual mono labels (`VIEW`, `OPEN`, `CONFIGURE`, `RESERVE`) and brightens for `120ms` on click.
- **Film Grain Overlay:** Offscreen `128×128` noise tile shifted at `~8 Hz` at `3.5%` opacity (`pointer-events: none`, no vignette).
- **Navigation:** Fixed transparent header (`mix-blend-mode: difference`) that hides on scroll down and reappears on scroll up.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Disables pinning, cursor replacement, and grain animation; renders static Hero chapter frames (`0%`, `35%`, `65%`, `100%`) and Dismantle start/end frames with simple fades.

---

## Tuning (`config.js`)

All section heights (`heroHeight`, `dismantleHeight`), frame counts/paths, hero chapter progress ranges, dismantle callout percentage coordinates (`dotX`, `dotY`, `labelX`, `labelY`), motion lerp factors, and lineup specifications live in `config.js` for rapid adjustment without touching application logic.

---

*NOCTIS is a fictional automotive brand created for design and engineering demonstration.*
