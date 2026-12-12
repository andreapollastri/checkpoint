# Videos

The videos of the site, in the style of [cipi.sh](https://cipi.sh/features): **hand-drawn explainers** and **demos** of
the real panel or terminal, each with its own original music and sound effects. They are drawn frame by frame on a
canvas and filmed into `docs/video/<id>.mp4` (H.264, 1280×720, 30 fps) with a poster `docs/video/<id>.jpg`.

| File | What it is |
| --- | --- |
| `videos.json` | Every video: title, kind (`explainer` / `demo`), summary, transcript (for the JSON-LD), poster time, music, and the docs pages that show it (`pages`) |
| `theme.js` | The brand: name, domain, slogan, colours (`lime*` is the accent) and the logo (from `docs/favicon.svg`) |
| `engine.js` | The hand-drawn engine: people, servers, browsers, terminals, charts, captions… (shared with cipi.sh) |
| `demo.js` | The demos: the clips of `../clips.php` over `docs/img/shots`, and the terminal sessions of `terms.json` |
| `storyboards/<id>.js` | One storyboard per video |
| `audio.py`, `render.py` | The soundtrack (numpy/scipy, nothing sampled or licensed) and the renderer (Playwright + Chrome + ffmpeg) |

```bash
pip install playwright numpy scipy          # and Chrome, ffmpeg, PHP
python3 tools/docs-site/videos/render.py                     # every video
python3 tools/docs-site/videos/render.py what-is --stills 3,12,20   # a few frames in /tmp, to look at
python3 tools/docs-site/videos/render.py what-is --poster-only      # only the poster
php tools/docs-site/build.php                                # then the site
```

In a page: `explainer('id')` (a player with its title and summary), `video_lib()` (a grid). A video whose `pages`
lists a docs address is placed at the top of that page by `build.php` (`videos_for()`). Every page with a video gets
its schema.org `VideoObject`, transcript included.

Videos carry no version numbers (of the product, Laravel or PHP), so they do not age with a release. When a panel
screen changes, take the screenshots again and render the demo again; when a feature changes, edit its storyboard.
