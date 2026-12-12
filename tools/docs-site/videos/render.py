#!/usr/bin/env python3
"""Render the videos: hand-drawn explainers and product demos (demo-*), each with its own music and sound effects.

    python3 tools/docs-site/videos/render.py                  # every video in videos.json
    python3 tools/docs-site/videos/render.py what-is triage
    python3 tools/docs-site/videos/render.py what-is --stills 3,12,20   # a few frames to look at, in /tmp
    python3 tools/docs-site/videos/render.py what-is --audio-only       # new soundtrack, same picture
    python3 tools/docs-site/videos/render.py what-is --poster-only      # only the poster, at "poster" seconds

Each storyboard (storyboards/<id>.js) draws frame by frame on a canvas: explainers with engine.js (video.html),
demos with demo.js (demo.html), which types out the sessions of terms.json and films the clips of
tools/docs-site/clips.php over the screenshots of docs/img/shots. The colours, logo and names come from theme.js.
The soundtrack is made by
audio.py: original music in the style named in videos.json ("music"), plus sound effects at the moments the engine
reports (something appears, a check mark, a caption, typing…). It is muxed in without encoding the picture again. The page is filmed by
stepping its clock and taking JPEG frames, piped to ffmpeg: docs/video/<id>.mp4 (H.264, 1280x720, 30 fps)
and its poster docs/video/<id>.jpg (the frame at "poster" seconds in videos.json). Needs Python with Playwright,
numpy and scipy, Chrome (CHROME=/path/to/chrome), ffmpeg and PHP. Then run php build.php: it reads "seconds" from
videos.json, which this script updates.
"""
import asyncio, base64, functools, http.server, json, os, subprocess, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(SITE))
OUT = os.path.join(ROOT, "docs", "video")
META = os.path.join(HERE, "videos.json")


def serve() -> int:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]


def page_of(vid: str) -> str:
    """Explainers are drawn by engine.js (video.html); product demos by demo.js (demo.html)."""
    page = "demo.html" if vid.startswith("demo-") else "video.html"
    return f"{BASE}/tools/docs-site/videos/{page}?v={vid}"


def export_clips() -> None:
    """The clips of clips.php and the address shown above each screenshot, as JSON for demo.js."""
    if not os.path.exists(os.path.join(SITE, "clips.php")):
        return
    php = ("require 'helpers.php'; $c = require 'clips.php'; $u = [];"
           "foreach ($c as $k) foreach ($k['shots'] as $s) { try { $u[$s['img']] = shot_url($s['img']); } catch (Throwable $e) {} }"
           "echo json_encode(['clips' => $c, 'urls' => $u], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);")
    out = subprocess.run(["php", "-r", php], cwd=SITE, capture_output=True, text=True, check=True).stdout
    os.makedirs(os.path.join(HERE, ".cache"), exist_ok=True)
    open(os.path.join(HERE, ".cache", "clips.json"), "w", encoding="utf-8").write(out[out.index("{"):])


async def soundtrack(pg, vid: str, meta: dict) -> None:
    """Score the video from its sound events and mux the audio into the existing MP4."""
    sys.path.insert(0, HERE)
    import audio
    sound = await pg.evaluate("soundEvents()")
    duration = sound["frames"] / 30
    music = meta[vid].get("music", {"style": "bright", "seed": 1})
    end_at = sound["scenes"][-1] if len(sound["scenes"]) > 1 else duration - 4
    if sound.get("demo"):
        end_at = sound["scenes"][-1] + .3
    x = audio.score(duration, sound, music["style"], music["seed"], end_at)
    wav = f"/tmp/{vid}.wav"
    audio.write_wav(wav, x)
    src = os.path.join(OUT, f"{vid}.mp4")
    tmp = os.path.join(OUT, f"{vid}.tmp.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, src)
    os.remove(wav)
    print(f"{vid}: soundtrack ({music['style']}), {len(sound['events'])} frames with events")


async def thumb(frame, vid: str, meta: dict) -> None:
    """A small picture from the middle of the video ("thumb" seconds), for the cards and the playlist."""
    if "thumb" not in meta[vid]:
        return
    d = await frame(round(meta[vid]["thumb"] * 30), .9)
    path = os.path.join(OUT, f"{vid}-thumb.jpg")
    open(path, "wb").write(base64.b64decode(d.split(",", 1)[1]))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-vf", "scale=640:-2", "-q:v", "4", path + ".jpg"], check=True)
    os.replace(path + ".jpg", path)


async def render(pg, vid: str, meta: dict, stills: list[float] | None, audio_only: bool = False) -> None:
    await pg.goto(page_of(vid))
    await pg.wait_for_function("window.READY", timeout=60000)
    info = await pg.evaluate("window.READY")
    if audio_only:
        await soundtrack(pg, vid, meta)
        return
    frame = lambda n, q=.92: pg.evaluate(f"frameJPEG({n}, {q})")
    if POSTER_ONLY:
        d = await frame(round(meta[vid].get("poster", 4) * 30), .86)
        open(os.path.join(OUT, f"{vid}.jpg"), "wb").write(base64.b64decode(d.split(",", 1)[1]))
        await thumb(frame, vid, meta)
        print(f"{vid}: poster")
        return
    if stills:
        for t in stills:
            d = await frame(round(t * 30))
            path = f"/tmp/{vid}_{t:05.1f}.jpg"
            open(path, "wb").write(base64.b64decode(d.split(",", 1)[1]))
            print(path)
        return
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(OUT, f"{vid}.tmp.mp4")
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmp],
                          stdin=subprocess.PIPE)
    t0 = time.time()
    for n in range(info["frames"]):
        ff.stdin.write(base64.b64decode((await frame(n)).split(",", 1)[1]))
    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit(f"{vid}: ffmpeg failed")
    os.replace(tmp, os.path.join(OUT, f"{vid}.mp4"))
    d = await frame(round(meta[vid].get("poster", 4) * 30), .86)
    open(os.path.join(OUT, f"{vid}.jpg"), "wb").write(base64.b64decode(d.split(",", 1)[1]))
    await thumb(frame, vid, meta)
    meta[vid]["seconds"] = round(info["frames"] / 30, 1)
    print(f"{vid}: {info['frames']} frames in {time.time() - t0:.0f}s")
    await pg.goto(page_of(vid))
    await pg.wait_for_function("window.READY", timeout=60000)
    await soundtrack(pg, vid, meta)


async def main() -> None:
    global BASE, POSTER_ONLY
    POSTER_ONLY = "--poster-only" in sys.argv
    from playwright.async_api import async_playwright
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    stills = None
    if "--stills" in sys.argv:
        stills = [float(x) for x in sys.argv[sys.argv.index("--stills") + 1].split(",")]
        args = [a for a in args if a != sys.argv[sys.argv.index("--stills") + 1]]
    meta = json.load(open(META, encoding="utf-8"))
    ids = args or list(meta)
    export_clips()
    BASE = f"http://127.0.0.1:{serve()}"
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox", "--force-device-scale-factor=1"])
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("pageerror", lambda e: print("page error:", e))
        for vid in ids:
            await render(pg, vid, meta, stills, "--audio-only" in sys.argv)
        await b.close()
    if not stills:
        # only the measured lengths go back, into the file as it is now (it may have been edited during the render)
        fresh = json.load(open(META, encoding="utf-8"))
        for vid in ids:
            if vid in fresh and "seconds" in meta.get(vid, {}):
                fresh[vid]["seconds"] = meta[vid]["seconds"]
        json.dump(fresh, open(META, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
        open(META, "a").write("\n")


if __name__ == "__main__":
    asyncio.run(main())
