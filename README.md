# @themartianapp/glass

Framework-free Apple Liquid Glass CSS primitives and Rounded-Rectangle SDF Snell border-refraction engine for desktop webviews and web apps.

## Install

```bash
bun add github:themartianapp/glass#v0.1.1
# or
npm install github:themartianapp/glass#v0.1.1
```

## Usage

Import the stylesheet once (wrapped in `@layer glass`, so app layout rules cleanly override sizing/positioning without specificity conflicts):

```ts
import "@themartianapp/glass/glass.css";
import { initGlass } from "@themartianapp/glass";

// Optional: enables automatic SDF border refraction in Chromium / Edge / WebView2
// for any `.glass[data-glass-lens]` element (including dynamically mounted DOM).
initGlass(document);
```

Drop classes onto any floating toolbar capsule, pill, popover, or action button:

```html
<div class="glass glass-pill" data-glass-lens>...</div>
<button class="glass glass-clear glass-pill glass-interactive" data-glass-lens>Jump</button>
<button class="glass glass-tinted glass-pill glass-interactive">Send</button>
```

## Classes & Tokens

- `.glass` — Base Liquid Glass surface (1px outer dark hairline, dual opposing Fresnel rim arcs on `::after` leaving `::before` free, soft frosted inner bevel wall, tight `3.8px` optical frost).
- `.glass-pill` — Capsule (`border-radius: 9999px`).
- `.glass-clear` — Ultra-light floating pill over dense scrolling content.
- `.glass-prominent` — Higher-opacity/blur floating bar, sheet, or menu.
- `.glass-tinted` — Brand-coloured glass CTA pill (`--glass-tint`).
- `.glass-interactive` — Subtle hover lift, active press compression, and optional cursor glint (`data-glass-glint="on"` on an ancestor + `initGlass(document, { glint: true })`).

Override tokens on `:root` (or per theme/component):

```css
:root {
  --glass-base: color-mix(in srgb, var(--color-on-accent) 6%, var(--color-surface-raised));
  --glass-tint: var(--color-brand);
  --glass-blur: 8.2px;
  --glass-alpha: 42%;
  --glass-saturate: 145%;
  --glass-brightness: 0.85;
  --glass-rim-strength: 0;
  --glass-rim-width: 1.7px;
}
```

## Engine Behaviour

| Engine | Visual result |
| --- | --- |
| Chromium / Edge / WebView2 | Full live SDF Snell border refraction + subtle RGB chromatic dispersion (`backdrop-filter: url(#mg-sdf-...) blur(...)`) + dual-arc Fresnel rim + outer dark hairline. |
| Safari / macOS WKWebView / Firefox | Dual-arc Fresnel rim + soft frosted inner bevel + 1px outer dark hairline + tight optical frost (`backdrop-filter: blur(...) saturate(...)`). |
| `prefers-reduced-transparency: reduce` | Automatic crisp solid fallback (`--glass-fallback-bg` / `--glass-fallback-border`). |

## Interactive Playground

Open [`examples/playground.html`](examples/playground.html) directly in Chrome or Safari to inspect both the live DOM SDF lens and a universal 2x Retina Snell pixel shader side-by-side with live optical sliders.
