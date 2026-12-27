# HMLabs Icon Generator

Run `npm ci` and `npm run dev` with Node.js 24. Use `npm run build` to produce the static site in `dist/`. Serve that directory over HTTPS or localhost. The production service worker caches the app after the first visit. Use `npm run preview` to check the build locally.

Choose Stacked or Offset, then type one block per line (up to six). Offset has an uppercase toggle. The rectangles fit measured text with adjustable padding. Text follows the background color by default. Open Appearance to set a separate text color.

Impact is read from the local system. If it is unavailable the editor shows a warning and uses Arial Black or a system sans-serif. No font files are included. Use a properly licensed local installation for consistent results.

## Export

- PNG at 512 or 1024 pixels square.
- SVG with separate editable text and rectangles. Install the same font on the receiving computer to preserve the layout.
- PSD at 512 pixels square with a composite image and named raster layers for the background, prefix, rectangles and text. The layers can be moved and edited as pixels.

For an Affinity document, open the SVG or PSD with File > Open and use File > Save As to save a native document. The generator has no native .af writer. See [Affinity's PSD guide](https://www.affinity.studio/blog/how-to-open-a-psd-file).

## Tests

Run `npm run build` followed by `npm test` with Chrome installed. Set `CHROME_CHANNEL` to `msedge` to use Edge. Set `REFERENCE_DIR` to a local folder containing both original style PNGs for optional comparison. The comparison treats pure black lettering as the intended background shade. The browser test checks downloads, PSD layer compositing, keyboard controls, mobile width and offline reload.
