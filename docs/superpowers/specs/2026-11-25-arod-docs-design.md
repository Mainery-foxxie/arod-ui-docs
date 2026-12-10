# arod UI documentation — Sakura design

Date: 2026-11-25
Status: approved by the user; subsequently clarified that hosting will be Vercel.

## Intent

Create a usable documentation website for the user's arod Luau UI library, inspired by the reading and navigation structure of the supplied Kavo GitBook. The user specifically requested a Sakura-pink theme and the frontend-design skill. Readers should be able to find a control, understand its arguments, and copy a correct example.

## Evidence and constraints

- Reference: https://xheptcofficial.gitbook.io/kavo-library
- API source inspected: https://raw.githubusercontent.com/Religius-Star/Main/refs/heads/main/ui%20libary/arod.luau
- The supplied example is the content brief; source signatures and behavior resolve API details.
- There is no existing project in the session's working directory. Proposed output: `C:\Users\M Alwi Azziqra\arod-ui-docs`.
- The website must work as static files, without a backend, account, or build step. Hosting target: Vercel.
- The library currently has eight built-in themes; Sakura must be registered with AddTheme before it is selected or a theme picker is created.

## Approaches

1. Standalone HTML, CSS, and JavaScript documentation site: full control over Sakura styling, opens locally, and deploys to GitHub Pages. This is the recommended implementation choice, made by the agent because the user specified the outcome and delegated frontend design.
2. GitBook-ready Markdown: straightforward to import, but layout and theme control depend on GitBook. Less suitable for the explicitly requested visual design.
3. A framework and documentation generator: helpful for a larger publishing workflow, but adds dependencies and a build process that this brief does not require.

## Goals

- Responsive GitBook-like documentation with grouped sidebar navigation, a main reading column, and an on-page contents rail on wide screens.
- Working documentation search, direct hash links to pages and sections, previous/next navigation, syntax-colored Luau examples, and copy buttons with success or failure feedback.
- Real documentation for loading and starting the library; windows; labels and sections; buttons; toggles; sliders; single and multi dropdowns; textboxes; keybinds; folders; icons; themes; configuration registration and management; auto load; and library search.
- A complete copyable example using Sakura, icons, folders, configs, and search.
- Short argument/reference tables and clear notes about meaningful behavior: sliders have no icon parameter, programmatic setters and config loading do not run control callbacks, and config persistence requires the runtime's file APIs.
- Explain that a keybind's callback runs when a binding is chosen or cleared; the current implementation does not dispatch an action whenever the bound key is pressed. Multi-dropdown setters accept a list directly, so examples must respect the configured limit themselves.
- A small browser illustration of the library's controls on the introduction page. Its controls can be tried in the browser, and its caption clearly identifies it as a preview rather than an execution environment.

## Non-goals and failure cases

- Do not change or publish the upstream Luau library, create a GitBook account, or deploy the website.
- No backend, analytics, login, package installation, or framework.
- Do not copy Kavo's branding, prose, API, or unsupported controls such as tabs or color pickers.
- Do not present Sakura as an existing built-in theme or imply that copying snippets executes them in the browser.
- Empty search results and clipboard failures must provide a usable next step.

## Visual direction

The memorable element is a quiet Sakura reading surface: a small blossom wordmark and a soft petal composition beside a compact control preview. Navigation and reference content stay restrained and easy to scan.

Palette:

- Petal background: `#fff9fb`
- Paper: `#ffffff`
- Fine rose border: `#f2dce5`
- Blossom: `#f3b4cb`
- Deep rose accent: `#a72d5d`
- Plum ink: `#392631`

Type: Lora for the introduction headline, Nunito Sans for body and navigation, and JetBrains Mono for code, with system fallbacks when online fonts are unavailable. Headings and text are left aligned; body lines remain below 80 characters.

Layout:

```text
blossom / arod UI        Documentation                   Search    GitHub
---------------------------------------------------------------------
Getting started       Getting started                      On this page
  Introduction        Build something lovely.              Overview
  Quick start         Luau UI documentation.                Installation
Components            [Start building] [View source]        Your first UI
  Windows             [compact Sakura control preview]     Next steps
  Buttons             Installation
  Toggles             [copyable Luau code]
  ...                 Your first window
Customization         [copyable Luau code]
  Themes              [Previous]                  [Next]
  Icons
Advanced
  Configs
  Search
  Full example
```

At narrow widths, the same sidebar becomes a dismissible navigation panel and the on-page rail moves out of the reading layout. Wide code remains horizontally scrollable without widening the page. Motion only clarifies user actions and respects reduced-motion preferences.

## Implementation choices left to the builder

- Exact spacing, font sizes, responsive thresholds, and small icon paths.
- Organize the site as `public/index.html`, `public/styles.css`, `public/docs.js`, `public/app.js`, a short README, and one small browser-check script. Keep Vercel's output directory set to `public` so development notes and tests are not served.
- Use static, trusted documentation data and escaped dynamic text. Keep search input out of HTML insertion.
- Use semantic links and buttons, visible focus, appropriate current-page attributes, a skip link, accessible search, and clipboard fallback. Native platform controls are preferred when they solve the interaction.
- Preserve local-file support: avoid module imports and runtime fetches for local documentation content.
- Use the inspected upstream source as reference only; the library is not bundled or executed in the site.

## Validation

- Check every documented core signature against the inspected source.
- Verify all pages, deep links, search matching and no-results, copy feedback, previous/next links, mobile navigation, keyboard dismissal, and demo controls.
- Inspect desktop and mobile screenshots, page overflow, browser console errors, and rendered contrast/focus behavior.
- State that Luau snippets were source-checked but not executed in Roblox if no compatible Roblox runtime is available.

## Workflow checklist

- [x] Inspect the supplied reference, sample, and API source.
- [x] Search and read relevant modern web guidance.
- [x] Compare implementation approaches and choose a recommendation.
- [x] Write a concrete design with color, type, layout, content, and validation.
- [x] Complete the independent builder check: reviewer reported "nothing important left".
- [x] Obtain the user's design approval: "Build it (Recommended)".
- [ ] Write the implementation plan.
- [ ] Build and verify the site.
