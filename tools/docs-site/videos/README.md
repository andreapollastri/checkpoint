# Videos

The videos of the site, in the style of [cipi.sh](https://cipi.sh/features): **hand-drawn explainers** and **demos** of
the real panel or terminal, each with its own original music and sound effects. They are drawn frame by frame on a
canvas and filmed into `docs/video/<id>.mp4` (H.264, 1280×720, 30 fps) with a poster `docs/video/<id>.jpg`.

| File | What it is |
| --- | --- |
| `videos.json` | Every video: title, kind (`explainer` / `demo`), summary, transcript (for the JSON-LD), `poster` and `thumb` times, music, and the docs pages that show it (`pages`) |
| `theme.js` | The brand: name, domain, slogan, colours (`lime*` is the accent) and the logo (from `docs/favicon.svg`) |
| `engine.js` | The hand-drawn engine: people, servers, browsers, terminals, charts, captions… (shared with cipi.sh) |
| `demo.js` | The demos: the clips of `../clips.php` over `docs/img/shots` (a storyboard picks the shots with `pick` and rewrites captions with `caps`), the terminal sessions of `terms.json`, a card per chapter and an end card with `points` |
| `storyboards/<id>.js` | One storyboard per video |
| `audio.py`, `render.py` | The soundtrack (numpy/scipy, nothing sampled or licensed) and the renderer (Playwright + Chrome + ffmpeg) |

```bash
pip install playwright numpy scipy          # and Chrome, ffmpeg, PHP
python3 tools/docs-site/videos/render.py                     # every video
python3 tools/docs-site/videos/render.py what-is --stills 3,12,20   # a few frames in /tmp, to look at
python3 tools/docs-site/videos/render.py what-is --poster-only      # only the poster
php tools/docs-site/build.php                                # then the site
```

Explainers tell one story with a person and a problem, then show the answer on the real screens (`screen()` zooms a
screenshot, `ring()` circles what matters): one idea per scene, one caption per scene, under a minute.

In a page, a video appears once, and never two big players in a row: `video_playlist([...])` on the home page (one
player, the others listed beside it), `video_card('id')` elsewhere (a compact card that plays in a dialog). A video
whose `pages` lists a docs address gets its card at the top of that page (`videos_for()` in `build.php`). Every page
with a video gets its schema.org `VideoObject`, transcript included.

Videos carry no version numbers (of the product, Laravel or PHP), so they do not age with a release. When a panel
screen changes, take the screenshots again and render the demo again; when a feature changes, edit its storyboard.
