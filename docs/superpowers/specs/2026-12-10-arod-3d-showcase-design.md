# arod UI 3D window showcase

Date: 2026-12-10
Status: approved; the user requested a visual correction after reviewing the first image.

## Intent

Give the arod UI documentation a stronger first impression by turning its
preview into a small floating UI window. The same visual language should also
improve the Open Graph image used when the site is shared in Discord or other
link previews, where the current composition reads flat and underuses the
available space.

## Goals

- Make the first documentation preview feel dimensional without making it
  harder to read or interact with.
- Keep the existing Sakura and Midnight themes recognizable and functional.
- Reuse the existing preview controls and trusted documentation copy.
- Give the OG image a clear 3D window focal point at 1200x630.
- Preserve responsive behavior, keyboard focus, reduced-motion behavior, and
  static-file deployment.

## Non-goals

- No API, documentation, navigation, search, or clipboard behavior changes.
- No new framework, runtime dependency, backend, analytics, or runtime asset fetch.
- No full-page redesign or replacement of the Sakura reading surface.
- No decorative animation that competes with documentation reading.

## Approaches

1. **3D window showcase (selected):** deepen the existing `.demo-window` with a
   layered frame, perspective, restrained lift, ambient shadow, and a small
   Sakura accent. Use the same visual grammar in the OG image. This keeps the
   library preview as the subject and fits the current documentation identity.
2. **Sticker/card collage:** treat the logo and screenshot as layered cards with
   tilt and sticker-like shadows. It would be more playful, but it weakens the
   API-reference tone and would require more new decoration.
3. **Glass terminal:** use a dark glass panel, grid, glow, and code-oriented
   composition. It would create stronger contrast, but it would compete with
   the existing Sakura/Midnight system and make the preview feel like a
   different product.

## Visual direction

Palette stays within the existing system: petal `#fff9fb`, paper `#ffffff`,
rose line `#f2dce5`, blossom `#f3b4cb`, rose `#a72d5d`, and plum ink
`#392631`. Depth comes from tonal layers, perspective, and shadow rather than
from adding a new neon color.

The documentation preview should read like this:

```text
                 soft ambient shadow
       ┌────────────────────────────────┐
       │ ● ● ●   Petal UI          Ready│  ← raised title bar
       ├────────────────────────────────┤
       │  Movement                       │
       │  Auto sprint              [on]  │
       │  Walk speed       ━━━━━●  48    │  ← real controls remain usable
       │  Team                   Sakura  │
       │  Run action                       │
       └────────────────────────────────┘
          layered rose frame / slight lift
```

The OG image uses a pale Sakura background, the existing fox logo and arod UI
wordmark on the left, and the actual preview controls inside a three-dimensional
beveled frame on the right. The correction replaces the rejected hand-drawn,
wide window with the product's real portrait proportions. A development-only
renderer produces the static PNG; the site has no new runtime dependencies.

## Implementation surface

- `public/styles.css`: extend only the existing preview and relevant landing
  presentation styles with the 3D frame, depth, hover/focus states, and
  reduced-motion fallback.
- `public/app.js`: add only the semantic structure needed for the raised
  window frame if the current preview markup cannot express it with CSS.
- `public/index.html`: keep social metadata accurate and point the OG tags at
  the final shared asset.
- `public/og-image.png` (or an equivalent static PNG): replace the flat shared
  image with the committed 1200x630 composition based on the selected visual
  direction.
- `tests/browser-check.cjs`: extend checks only if the preview gains a new
  user-visible interaction; visual treatment alone needs no new behavior test.

The latest GitHub `Mainery-foxxie/arod-ui-docs` version is the source of truth
for the final edit. Existing local work must be reconciled before applying
the patch so newer assets and theme behavior are not accidentally removed.

## Validation

- Run the existing browser checks.
- Inspect a desktop and mobile render, including both themes if supported by
  the current source.
- Check 200% text sizing, keyboard focus, reduced motion, and page overflow.
- Run the Impeccable detector on the changed UI files.
- Confirm the OG image has the required 1200x630 dimensions and that its text
  remains legible at a small link-preview size.
