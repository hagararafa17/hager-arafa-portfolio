# Hagar Arafa, Portfolio ("Pharos")

A static site: HTML, CSS and plain JavaScript. No build step, no libraries, no external fonts.
Concept: the lighthouse of Alexandria. Your portrait is the lamp, a beam sweeps across a field of data points.

## Publish
1. Copy your photo into `assets/hager-arafa.jpg` (square-ish, face in the middle, no border). Without it the site shows your initials.
2. Put everything in your GitHub repository (keep `index.html` at the root).
3. Vercel: import the repository, framework preset "Other", no build command, output directory `.`
4. If your site address or GitHub username changes, search `index.html` for `hager-arafa-portfolio.vercel.app` and `hegererefe111-debug` and update them.

## Files, in plain words
- `index.html`: all the content. Each `<section>` is a chapter (hero, about, work, toolbox, path, contact). The `<svg>` at the top holds your logo and the photo filter. The `<article class="dossier">` blocks at the bottom are the project panels.
- `style.css`: the look. It starts with colour and size variables ("tokens"). Change `--brass` and the gold changes everywhere.
- `script.js`: the behaviour, in numbered parts: text splitting, intro, the dot field and beam, the portrait lens, header and menu, scroll reveals, project panels, cursor and small details.
- `assets/`: favicon, CV, social preview image (`og.png`), and the fonts (Inter Display, Lora Italic, Inter, Latin Modern Mono), all self-hosted.

## Add a project
1. In `index.html`, copy one `<li class="proj"> ... </li>` in the Work list and change the number, title, stack and status.
2. Copy the matching `<article class="dossier" id="p4"> ... </article>` at the bottom, change its `id` (for example `p5`), its texts, and the `data-open` / `href` of the new list item to match.
3. Update the "/ 04" counts in the dossier bars.

## Things to check before publishing
- Your role in Shoreline Analytics: the site says you own the PostGIS database.
- The SQL list in the Toolbox (CTEs, window functions, stored procedures, triggers, transactions) came from your old site, not your CV. Keep it only if you are comfortable discussing each item.
