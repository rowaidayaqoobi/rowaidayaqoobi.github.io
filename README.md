# Rowaida Yaqoobi's portfolio website

Everything on the site comes from the `content` folder. Change it, and the pages, menu, counts, filters and ordering update themselves.

## Change the content

- **Text, jobs, skills, certificates:** edit `content/site.json`. To add a certificate or job, copy an existing block and change it. Dates look like `2026-04`. The newest item goes first automatically. Only certificates with an image are shown.
- **Pictures:** put them in `content/images` and write the file name in `site.json`.
- **Design and teaching samples:** put images or PDFs in `content/work/design`, `content/work/teaching` or `content/work/translation`. A "Selected work" section then appears by itself. The file name becomes the caption, so `eid-sale-poster.jpg` shows as "Eid sale poster". Start names with `01-`, `02-` to set the order.

If something is wrong, such as a missing image or a badly written date, the build stops and names the problem. The published site stays as it was.

## Colours

The site uses one theme: Midnight Navy (`#14243A`) with a lime accent. The colours are at the top of `src/style.css`.

## Publish with GitHub Pages

1. Create a repository and upload these files, including the `.github` folder. The main branch must be called `main`. On GitHub's free plan the repository must be public.
2. In the repository, open Settings, then Pages, and set Source to "GitHub Actions".
3. Open the Actions tab and run "Build and publish the website" once.

After that, every change saved to `main` is checked and published automatically.

## Build it on a computer

Install Node.js 20 or newer, then run `node build.mjs`. The finished site is in `dist`, which any web host can serve.

## Logo

`logo` in `site.json` names three files in `content/images`: `mark` (monogram, used in the menu), `full` (monogram and name, used in the footer) and `icon` (browser tab and phone home screen). The first two have transparent backgrounds with cream lettering so they read on the navy theme.

## Portrait

To change the picture, add a square image (1200 pixels or larger) to `content/images` and change `portrait` in `site.json`.
