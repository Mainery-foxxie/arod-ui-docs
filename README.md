# arod UI docs

English and Indonesian API reference for the arod Roblox Luau UI library, with Midnight and Sakura themes.

## Open locally

Open `public/index.html` in a browser. The docs, examples, styles, and navigation work as static files; fonts use local fallbacks when Google Fonts cannot be reached.

## Deploy to Vercel

Import this folder as a Vercel project. `vercel.json` sets the output directory to `public`, so the plan files, test code, and README stay out of the public site.

In Project Settings, use the **Other** framework preset, leave the Build Command and Install Command empty, and set the Output Directory to `public`. No build step or project dependencies are needed. The same project can be deployed from this folder with `vercel` or `vercel --prod` if the Vercel CLI is already installed.

The production site is at https://arod-ui-docslol.vercel.app. Local edits need to be deployed before they appear there.

## Check the docs

`node tests/browser-check.cjs` runs the site in Chromium and checks page navigation, search, copying, mobile navigation, the interactive preview, 200% text sizing, and direct local-file loading. Browser checks require Node.js, Playwright, and an installed Chrome/Chromium browser; the docs themselves have no application dependencies.

Edit `public/docs.js` to change documentation text or add pages, `public/styles.css` for presentation, and `public/app.js` for site interactions.

## Share image

`public/og-image.png` is the 1200×630 social preview. `node tools/render-share-image.cjs` rebuilds it from the site's actual preview controls and renders a beveled frame with Three.js. This development tool requires Playwright, Three.js, Chromium, and access to the site's Google Fonts. Set `CHROME_PATH` to use a specific Chromium executable. The renderer checks its output dimensions and closes the browser and local server when finished.

The deployed site serves the PNG directly; Three.js is used only to generate that file.
