---
title: "Icon Generator"
description: "Create HMLabs project icons in your browser."
sidebar:
  order: 1
---

# Icon Generator

[Open the Icon Generator](https://icon-generator.hmlabs.eu/)

Choose **Stacked** or **Offset** and enter one block per line, up to six. Offset has an **Uppercase** toggle. Each rectangle fits the text with adjustable padding. Text matches the background by default. Open **Appearance** to choose a separate text color.

The editor uses locally installed Impact. If Impact is missing, it shows a warning and uses Arial Black or a system sans-serif. The generator ships no font files. Use a licensed local installation for consistent results.

## Export

| Format | Use                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| PNG    | Publish a finished icon at 512 or 1024 px.                                                                                      |
| SVG    | Edit text and rectangles. Install the same font for a matching appearance.                                                      |
| PSD    | A 512 px composite with named raster layers for the background, prefix, rectangles and text. Move or edit each layer as pixels. |

For an Affinity document, use **File > Open** to open the SVG or PSD, then **File > Save As**. The generator has no direct `.af` export. See [Affinity's PSD guide](https://www.affinity.studio/blog/how-to-open-a-psd-file).

[Local development](./setup) · [Source code](https://github.com/HMLabs-Gaming/icon-generator)
