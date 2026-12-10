# arod UI 3D window showcase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the arod UI documentation preview and its shared Open Graph image feel like a dimensional floating UI window while preserving the existing documentation behavior and themes.

**Architecture:** Reconcile the local static site with the latest `Mainery-foxxie/arod-ui-docs` GitHub source, then extend the existing preview classes in `public/styles.css` instead of introducing a new component system. Replace the committed `public/og-image.png` with a 1200x630 static composition that uses the same rose/plum window language; keep metadata pointing at that asset.

**Tech Stack:** Static HTML, CSS, vanilla JavaScript, Node.js browser checks, Playwright/Chromium, PNG asset tooling available in the workspace.

**Spec:** `docs/superpowers/specs/2026-12-10-arod-3d-showcase-design.md`

## Global Constraints

- Preserve the existing API, documentation, navigation, search, clipboard, preview controls, and static-file behavior.
- Keep the existing Sakura and Midnight theme systems recognizable and functional.
- Do not add a framework, runtime dependency, backend, analytics, or runtime asset fetch.
- Keep the preview readable and usable on mobile, at 200% text size, with visible focus, reduced motion, and forced-colors support.
- Use the GitHub `Mainery-foxxie/arod-ui-docs` `main` version as the source baseline before editing.
- The social asset must remain a 1200x630 PNG and use factual existing product copy only.

## Review Focus

- Latest GitHub files may be newer than the local copy; reconcile by comparison before writing so current theme and preview behavior survive.
- The 3D treatment must not cause page-wide horizontal overflow at desktop, mobile, or 200% text sizing; cover in browser checks and screenshot review.
- Hover/tilt depth must not remove keyboard focus visibility or alter preview control semantics; cover with the existing interaction checks and focused screenshot review.
- Reduced-motion users must receive a static raised window without transforms that animate; cover with a reduced-motion browser assertion or CSS inspection.
- Social clients may crop the OG image; keep the wordmark and primary window inside the 1200x630 safe area and assert dimensions/metadata in the verification task.

---

### Task 1: Reconcile the GitHub source baseline

**Files:**
- Modify: `public/index.html`
- Modify: `public/styles.css`
- Modify: `public/app.js`
- Modify: `public/docs.js`
- Modify: `public/favicon.svg`
- Modify: `public/favicon.png`
- Modify: `public/logo.png`
- Modify: `public/luau.png`
- Modify: `public/discord-icon.png`
- Modify: `public/og-image.png`
- Modify: `tests/browser-check.cjs`
- Modify: `README.md`
- Modify: `vercel.json`

**Interfaces:**
- Consumes: public `main` branch at `https://github.com/Mainery-foxxie/arod-ui-docs.git`.
- Produces: a local working tree whose public files match the latest GitHub baseline before the 3D patch.

- [x] **Step 1: Snapshot the current local state**

  Record the current file list, hashes/sizes, and any uncommitted local differences. Do not delete the existing directory until the comparison is complete.

- [x] **Step 2: Fetch and compare the GitHub `main` tree**

  Use a temporary clone or archive outside the project and compare every public/runtime file plus tests and config. Identify whether the remote version or local version is newer for each file.

- [x] **Step 3: Reconcile the workspace to the remote baseline**

  Preserve any local-only documentation/spec files, but bring the deployable site and test/config files to the latest remote state. Confirm that `public/og-image.png` exists before the visual edit.

- [x] **Step 4: Run the baseline browser check**

  Run `node tests/browser-check.cjs` from the project root.

  Expected: the GitHub baseline check passes, or any pre-existing failure is recorded before the visual patch.

### Task 2: Add the dimensional window treatment

**Files:**
- Modify: `public/styles.css` around `.demo-preview`, `.demo-window`, `.demo-titlebar`, `.demo-content`, responsive media queries, and reduced-motion rules.
- Modify: `public/app.js` only if a semantic wrapper or decorative layer cannot be expressed with pseudo-elements/CSS.
- Test: `tests/browser-check.cjs` only for assertions needed by a new user-visible behavior.

**Interfaces:**
- Consumes: the reconciled `.demo-preview` / `.demo-window` markup and existing theme custom properties.
- Produces: the same preview controls with a layered, raised window presentation and no API changes.

- [x] **Step 1: Capture the baseline preview at desktop and mobile sizes**

  Use the existing browser-check screenshots or the Impeccable screenshot workflow to inspect the current preview before editing.

- [x] **Step 2: Implement the CSS-only 3D frame**

  Add a restrained perspective/lift, tonal frame layers, a rose edge highlight, and an ambient shadow using the existing palette. Keep the active window surface as the readable focal plane. Use pseudo-elements or existing wrappers so no decorative nodes enter the accessibility tree.

- [x] **Step 3: Add interaction-safe states**

  Preserve existing control dimensions and focus outlines. If any hover lift is added, scope it to pointer-capable hover and keep the preview static under `prefers-reduced-motion: reduce`.

- [x] **Step 4: Adjust narrow layouts**

  Ensure the preview fits its column at widths down to 320px and at 200% root text size. Reduce perspective/shadow spread rather than allowing overflow.

- [x] **Step 5: Run the focused interaction and overflow checks**

  Run `node tests/browser-check.cjs`.

  Expected: all navigation, search, clipboard, mobile menu, preview controls, local-file, and no-overflow assertions pass.

### Task 3: Replace the shared OG image with the 3D composition

**Files:**
- Modify: `public/og-image.png`
- Verify: `public/index.html` Open Graph and Twitter image metadata.
- Modify: `tests/browser-check.cjs` if the existing test harness needs a small static asset assertion.

**Interfaces:**
- Consumes: the selected 3D window visual language, existing logo/assets, and factual copy already present in the page metadata.
- Produces: `public/og-image.png`, exactly 1200x630, with the arod UI identity and raised window clearly visible when cropped.

- [x] **Step 1: Create the 1200x630 composition**

  Build a static PNG with a quiet rose/plum ground, the arod UI wordmark and factual description on the left, and a large floating window on the right. Keep all important text and the window within a social-preview safe area. Use existing assets where available and do not invent product claims.

- [x] **Step 2: Validate the asset and metadata**

  Assert the PNG signature and dimensions with a small Node or existing image utility check. Assert `public/index.html` points both `og:image` and `twitter:image` to `/og-image.png` or the existing relative equivalent.

- [x] **Step 3: Check the asset visually**

  Open the PNG at full size and at a reduced link-preview size. Confirm the title remains readable, the window is the dominant subject, and no crop cuts the identifying content.

### Task 4: Rendered quality and regression verification

**Files:**
- Modify: only files required by findings from verification.

**Interfaces:**
- Consumes: completed 3D preview and OG asset.
- Produces: verified static site ready for the user to push to GitHub/Vercel.

- [x] **Step 1: Run the full browser suite**

  Run `node tests/browser-check.cjs`.

  Expected: all checks pass with no uncaught page errors.

- [x] **Step 2: Verify reduced motion and forced colors**

  Inspect the computed preview styles with reduced motion enabled and run the existing forced-colors-compatible focus paths. Expected: no animated lift is required for understanding, and focused controls remain visible.

- [x] **Step 3: Run Impeccable visual detection**

  Run `& 'C:\Users\M Alwi Azziqra\.config\opencode\skills\impeccable\scripts\impeccable.cmd' detect --json public/index.html public/styles.css public/app.js`.

  Review findings and fix only issues introduced by the 3D treatment.

- [x] **Step 4: Review the final diff and report the changed files**

  Confirm the patch is limited to the approved preview/OG scope, then report test commands and results plus any remaining asset/rendering limitation.

## Revision after visual feedback

The user rejected the first hand-drawn card and requested a correction. The
final PNG uses the actual `.demo-window` as a texture on a beveled mesh. The
development-only `tools/render-share-image.cjs` produces this image with
Playwright and Three.js, with checks for browser errors and PNG dimensions.
The page serves only the PNG. The real website keeps a subtle static transform
with its existing mobile, reduced-motion, and forced-colors fallbacks.

Final review also found a pre-existing overflow at 753–900px with 200% text.
The landing hero now defaults to a stacked layout, switches to columns only
when its article container has 35rem available, and uses flexible tablet grid
columns. The browser suite covers those widths.
