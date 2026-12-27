---
title: "Local development"
description: "Run, test and build the static site with Node.js 24."
sidebar:
  order: 2
---

# Local development

Run `npm ci` and `npm run dev` with Node.js 24.

## Build and preview

Run `npm run build` and serve `dist/` over HTTPS or localhost. Use `npm run preview` to check the production build locally. The service worker caches the app after the first visit.

## Tests

After building, run `npm test` with Chrome installed. Set `CHROME_CHANNEL=msedge` for Edge. The browser test checks downloads, PSD layer compositing, keyboard controls, mobile width and offline reload.

For an optional comparison, set `REFERENCE_DIR` to a local folder containing `style1-icon-512.png` and `style2-icon-512.png`. The test treats pure black lettering in the originals as the intended background shade.
