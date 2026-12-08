# Hagar Arafa, Portfolio ("Specification sheet")

A static site: HTML, CSS and plain JavaScript. No build step, no libraries, no external fonts.
Concept: calm graphite background, hairline grid, one signal colour (vermilion), real information instead of decoration.

## Publish
1. Copy your photo into `assets/hager-arafa.jpg` (portrait, face in the middle, no border). Without it the site shows your initials.
2. Put everything in your GitHub repository (keep `index.html` at the root).
3. Vercel: import the repository, framework preset "Other", no build command, output directory `.`
4. If your site address or GitHub username changes, search `index.html` for `hager-arafa-portfolio.vercel.app` and `hegererefe111-debug` and update them.

## Files, in plain words
- `index.html`: all the content. Each `<section>` is a chapter. The `<svg>` at the top holds your logo. The `<article class="dossier">` blocks at the bottom are the project panels.
- `style.css`: the look. It starts with colour and size variables. Change `--accent` and the orange changes everywhere.
- `script.js`: the behaviour, in numbered parts: text splitting, intro, header and menu, scroll reveals, the data-cleaning figure, project panels, copy email.
- `assets/`: favicon, CV, social preview image (`og.png`), fonts (Inter Display, Inter, Latin Modern Mono), all self-hosted.

## The data-cleaning figure
In the hero, the table first shows messy sample data, then fixes it cell by cell with simple rules and drops a duplicate row.
It is illustrative sample data. To change it, edit the `<tr>` rows in `index.html`: the visible text is the clean value and `data-raw` holds the messy one.

## Add a project
1. Copy one `<li class="proj"> ... </li>` in the Work list and change number, title, stack and status.
2. Copy the matching `<article class="dossier" id="p4"> ... </article>` at the bottom, change its `id` (for example `p5`) and texts, and make the list item's `href` and `data-open` match.
3. Update the "/ 04" counts in the dossier bars.

## Check before publishing
- Your role in Shoreline Analytics: the site says you own the PostGIS database.
- The SQL list in the Toolbox (CTEs, window functions, stored procedures, triggers, transactions) came from your old site, not your CV. Keep it only if you are comfortable discussing each item.
