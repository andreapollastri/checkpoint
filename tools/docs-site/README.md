# checkpoint.web.ap.it — the docs site

The site Netlify publishes from `docs/` is **built**, not written by hand: change the sources here, run the build,
and commit both. It shares the look and the machinery of [larapilot.web.ap.it](https://larapilot.web.ap.it/),
[studio.web.ap.it](https://studio.web.ap.it/), [hackly.web.ap.it](https://hackly.web.ap.it/),
[boogle.web.ap.it](https://boogle.web.ap.it/), [indiestats.web.ap.it](https://indiestats.web.ap.it/) and
[newsletter.web.ap.it](https://newsletter.web.ap.it/), in Checkpoint's crimson.

| Source | What it is |
| --- | --- |
| `pages/home.php`, `pages/404.php` | The home page and the page for an address that is not there |
| `readme-pages.php` | **The docs.** The `## ` sections of `README.md` are pages, and so is `CHANGELOG.md`: one text to keep right. The map at the top says which section goes to which address |
| `partials/layout.php` | The shell of every page: head and SEO, header, docs sidebar and table of contents, footer with the family, search |
| `helpers.php` | `shot()`, `clips()`, `term()`, `install_player()`, `code()`, `callout()`, `table()`, `cards()`, `icon()`, `logo()`, the addresses of the screenshots (`shot_url()`) and the order of the docs (`nav_sections()`) |
| `family.php` | The products of the family, scrolling in the footer — the same band on every site of the family |
| `clips.php` | Clips over screenshots: none — Checkpoint lives in a terminal, and the home page replays terminal sessions (`term()`) |
| `install-steps.php` | The installation step by step, for the terminal of the home page |
| `legacy.json` | The anchors of the old one-page site (`/#install`, `/#doc-ci`…) and the page each one lives on now |
| `assets/` | `site.css`, `site.js` (search, theme, clips, terminal), and the fonts — Geist, Geist Mono, Caveat (OFL) |
| `media.mjs` | The icons from `docs/favicon.svg` (and, if a page ever needs one, screenshots from `.shots/` as WebP) |
| `og.mjs` | One 1200×630 social card per page in `docs/og/` |

## Build

```bash
php tools/docs-site/build.php      # always: pages, search.json, sitemap.xml, robots.txt, llms.txt, llms-full.txt, manifest
cd tools/docs-site && npm install  # sharp, playwright-core — only for the Node steps
node media.mjs                     # when the logo changed
node og.mjs --chrome=/path/to/chrome   # when a title changed
```

`build.php` needs only PHP 8.1. It writes every page to `docs/<path>/index.html` and the search index the ⌘K dialog
reads, checks every link between the pages, and reports each one that leads nowhere. Preview with
`php -S 127.0.0.1:8090 -t docs`, then open what you changed in light and dark, on a laptop and on a phone.

**Changing the docs means changing `README.md` or `CHANGELOG.md`** and building again; the version in the header is
the newest release of the changelog. Keep the sections that become pages free of raw HTML blocks (`<details>`,
`<table>`): the site does not draw them.

## Videos

The explainers and demos of the site (`docs/video/`) are rendered from `videos/`: see [videos/README.md](videos/README.md). The product sections of the home page (videos, security & GDPR, who it is for, works with) are the `mk_*()` helpers of `helpers.php`.
