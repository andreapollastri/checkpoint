"""The soundtrack of the videos: original music and sound effects, synthesised with numpy.

Nothing is sampled or licensed. The music is a simple, clean jazz trio: an electric piano (FM), a walking double
bass and brushes, through a small room. The bass walks in quarter notes, the piano plays on beats 1 and 3, the
brushes keep 2 and 4, and a short melody stays on the beat; everything sits in the middle and low register. Each
video gets its own key, tempo and changes from a seeded style, so the set sounds like one band. Sound effects follow
what is drawn, softly: a pop when something appears, two piano notes on a check mark, a whoosh on captions and scene
changes, a pencil while lines draw, keys while a terminal types, clicks in the demos.

    score(duration, events, style) -> float32 stereo array at SR, ready for write_wav()
    bed(path, duration, style, seed)  a long background without melody (the narrated Academy videos)
"""
from __future__ import annotations

import math
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
MAJOR = [0, 2, 4, 5, 7, 9, 11]
PENTA = [0, 2, 4, 7, 9]


def hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def t_(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR)) / SR


def bp(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x: np.ndarray, f: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x: np.ndarray, f: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


# ----------------------------------------------------------------------------------------------- instruments
_CACHE: dict = {}


def rhodes(m: int, dur: float = 2.0, vel: float = .7) -> np.ndarray:
    """Electric piano (a tine, FM): warm, round, a little bell on the attack, darker when played softly."""
    key = ("rh", m, round(dur, 1), round(vel, 1))
    if key in _CACHE:
        return _CACHE[key]
    t = t_(dur)
    f = hz(m)
    index = (.35 + 1.1 * vel) * np.exp(-t / .22) + .18
    y = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    y += .22 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .35)
    y *= np.exp(-t / (2.4 * (262 / f) ** .4))
    a, r = int(.004 * SR), min(len(t) // 3, int(.08 * SR))
    y[:a] *= np.linspace(0, 1, a)
    y[-r:] *= np.linspace(1, 0, r)
    y = lp(y, 2200 + 1800 * vel)
    y /= (np.abs(y).max() + 1e-9)
    _CACHE[key] = y
    return y


def upright(m: int, dur: float = .6) -> np.ndarray:
    """Plucked double bass: a soft thump, a round fundamental, upper partials that die fast."""
    key = ("ub", m, round(dur, 2))
    if key in _CACHE:
        return _CACHE[key]
    t = t_(dur)
    f = hz(m)
    y = np.zeros_like(t)
    for k in range(1, 9):
        if f * k < 3000:
            y += (1 / k ** 1.25) * np.sin(2 * np.pi * f * k * t + .3 * k) * np.exp(-t / (1.3 / k ** .9))
    y += .5 * lp(noise(dur, m), 160) * np.exp(-t / .025) / 3
    a, r = int(.006 * SR), min(len(t) // 3, int(.06 * SR))
    y[:a] *= np.linspace(0, 1, a)
    y[-r:] *= np.linspace(1, 0, r)
    y = lp(y, 1300)
    y /= (np.abs(y).max() + 1e-9)
    _CACHE[key] = y
    return y


def noise(dur: float, seed: int) -> np.ndarray:
    return np.random.default_rng(seed).standard_normal(int(dur * SR))


def brush_tap(seed: int) -> np.ndarray:
    t = t_(.22)
    y = bp(noise(.22, seed), 700, 6000) * (np.minimum(1, t / .004) * np.exp(-t / .055))
    return y / (np.abs(y).max() + 1e-9)


def brush_swish(dur: float, seed: int) -> np.ndarray:
    t = t_(dur)
    k = t / dur
    y = bp(noise(dur, seed), 600, 5500) * np.sin(np.pi * k) ** 1.5 * (.6 + .4 * k)
    return y / (np.abs(y).max() + 1e-9)


def soft_kick() -> np.ndarray:
    t = t_(.3)
    f = 52 + 40 * np.exp(-t / .03)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .12)
    return lp(y, 160) / .9


def reverb_ir(seconds: float = 1.6, seed: int = 9) -> np.ndarray:
    t = t_(seconds)
    rng = np.random.default_rng(seed)
    ir = rng.standard_normal((len(t), 2)) * np.exp(-t / (seconds / 5.5))[:, None]
    ir = lp(ir, 3800)
    ir[:int(.014 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum())


IR = None


def reverb(x: np.ndarray) -> np.ndarray:
    global IR
    if IR is None:
        IR = reverb_ir()
    out = np.zeros((len(x), 2))
    for ch in range(2):
        out[:, ch] = fftconvolve(x[:, ch], IR[:, ch])[:len(x)]
    return out


# ----------------------------------------------------------------------------------------------- mixing helpers
class Bus:
    def __init__(self, n: int):
        self.dry = np.zeros((n, 2))
        self.wet = np.zeros((n, 2))

    def add(self, sig: np.ndarray, at: float, gain: float = 1.0, pan: float = 0.0, send: float = 0.0) -> None:
        i = int(at * SR)
        if i >= len(self.dry) or i + len(sig) <= 0:
            return
        if sig.ndim == 1:
            l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
            sig = np.stack([sig * l, sig * r], 1) * 1.414
        j = min(len(self.dry), i + len(sig))
        s = sig[max(0, -i):j - i] * gain
        self.dry[max(0, i):j] += s
        if send:
            self.wet[max(0, i):j] += s * send

    def mix(self) -> np.ndarray:
        return self.dry + reverb(self.wet)


# ----------------------------------------------------------------------------------------------- the music: a jazz trio
# Electric piano, double bass and brushes. Simple on purpose: the bass walks in quarter notes, the piano plays
# on beats 1 and 3, the brushes keep time on 2 and 4, and a short melody (videos only) sings on the beat.
# Everything sits in the middle and low register: nothing shrill, nothing pushed off the beat.
VOICING = {  # intervals above the root, rootless (the bass plays the root)
    "maj7": [4, 7, 11, 14],   # 3 5 7 9
    "m7":   [3, 7, 10, 14],   # b3 5 b7 9
    "7":    [4, 7, 10, 14],   # 3 5 b7 9
    "69":   [4, 7, 9, 14],    # 3 5 6 9: the last chord
}
# A section, then a B section (IV iii ii V), in an A A B A form of 16 bars
STYLES = {
    # key: MIDI of the tonic (melody register), bpm, A: four bars of (semitones above the key, quality)
    "bright":  dict(key=60, bpm=112, A=[(0, "maj7"), (9, "m7"), (2, "m7"), (7, "7")]),
    "steady":  dict(key=65, bpm=104, A=[(2, "m7"), (7, "7"), (0, "maj7"), (9, "m7")]),
    "airy":    dict(key=62, bpm=100, A=[(0, "maj7"), (5, "maj7"), (2, "m7"), (7, "7")]),
    "playful": dict(key=58, bpm=118, A=[(0, "maj7"), (9, "7"), (2, "m7"), (7, "7")]),
    "drive":   dict(key=67, bpm=122, A=[(2, "m7"), (7, "7"), (0, "maj7"), (9, "7")]),
    "warm":    dict(key=63, bpm=94, A=[(0, "maj7"), (9, "m7"), (2, "m7"), (7, "7")]),
    "calm":    dict(key=57, bpm=88, A=[(0, "maj7"), (9, "m7"), (2, "m7"), (7, "7")]),
}
B_SECTION = [(5, "maj7"), (4, "m7"), (2, "m7"), (7, "7")]


def chord_at(style: dict, b: int) -> tuple[int, str]:
    sec = (b // 4) % 4
    return (B_SECTION if sec == 2 else style["A"])[b % 4]


def place(pcs: list[int], prev: list[int] | None, lo: int = 53, hi: int = 71) -> list[int]:
    """The inversion of a voicing closest to the previous one (smooth voice leading), inside lo..hi."""
    best, cost = None, 1e9
    for rot in range(len(pcs)):
        order = pcs[rot:] + pcs[:rot]
        for start in range(lo, lo + 12):
            if start % 12 != order[0] % 12:
                continue
            v = [start]
            for pc in order[1:]:
                n = v[-1] + 1
                while n % 12 != pc % 12:
                    n += 1
                v.append(n)
            if v[-1] > hi:
                continue
            c = sum(abs(a - b) for a, b in zip(v, prev)) if prev else abs(sum(v) / len(v) - (lo + hi) / 2)
            if c < cost:
                best, cost = v, c
    return best or sorted(lo + (p % 12) for p in pcs)


def near(pc: int, target: float, lo: int, hi: int) -> int:
    """The note of pitch class pc closest to target, inside lo..hi (the range widens if it holds none)."""
    while True:
        cands = [n for n in range(lo, hi + 1) if n % 12 == pc % 12]
        if cands:
            return min(cands, key=lambda n: abs(n - target))
        lo, hi = lo - 6, hi + 6


class Trio:
    """Plays bars of the form into a Bus; keeps the voice leading and the bass line between bars."""

    def __init__(self, style: dict, seed: int, melody: bool = True):
        self.s, self.melody = style, melody
        self.rng = np.random.default_rng(seed)
        self.beat = 60 / style["bpm"]
        self.bar = 4 * self.beat
        self.prev_v = None
        self.prev_bass = style["key"] - 24 + 2
        self.prev_mel = style["key"] + 7

    def hum(self) -> float:
        return float(self.rng.normal(0, .006))

    def play(self, bus: Bus, b: int, t0: float, until: float, intro: bool = False) -> None:
        s, beat, key = self.s, self.beat, self.s["key"]
        root, q = chord_at(s, b)
        nroot, _ = chord_at(s, b + 1)
        pcs = [(key + root + i) % 12 for i in VOICING[q]]
        v = place(pcs, self.prev_v)
        self.prev_v = v
        # piano: beats 1 and 3 (the last bar of each phrase holds one chord)
        hits = [(0, 3.6, .62)] if b % 4 == 3 else [(0, 1.8, .62), (2, 1.7, .48)]
        for pos, ln, vel in hits:
            at = t0 + pos * beat
            if at < until:
                for i, m in enumerate(v):
                    bus.add(rhodes(m, ln * beat + .5, vel), at + i * .007 + self.hum(), .24 * (.75 if intro else 1), -.18, .22)
        # bass: root, a chord tone, the fifth, then a half step into the next root
        r = near(key + root, self.prev_bass, 33, 48)
        third = near(key + root + VOICING[q][0], r + 3, r, min(50, r + 9))
        fifth = near(key + root + 7, r + 6, max(31, r - 6), min(50, r + 9))
        nxt = near(key + nroot, fifth, 33, 48)
        approach = nxt + (1 if fifth > nxt else -1)
        for k, m in enumerate((r, third, fifth, approach)):
            at = t0 + k * beat
            if at < until:
                bus.add(upright(int(m), beat * 1.05), at + self.hum(), .3 * (.85 if k else 1), 0, .04)
        self.prev_bass = nxt
        # brushes: a sweep through every two beats, a tap on 2 and 4, the bass drum feathered on 1 and 3
        if not intro:
            for k in range(4):
                at = t0 + k * beat
                if at >= until:
                    continue
                if k % 2 == 0:
                    bus.add(brush_swish(2 * beat, b * 4 + k), at, .07, .3, .15)
                    bus.add(soft_kick(), at, .07, 0, 0)
                else:
                    bus.add(brush_tap(b * 4 + k), at + self.hum(), .13, .25, .2)
        # melody: a few notes on the beat, chord tones and ninths, moving by small steps
        if self.melody and b >= 2 and b % 4 != 3:
            tones = [(key + root + i) % 12 for i in ([0] + VOICING[q])]
            slots = [(0, 1.9), (2, 1.9)] if b % 4 < 2 else [(0, 3.6)]
            for pos, ln in slots:
                at = t0 + pos * beat
                if at >= until - .05:
                    continue
                target = self.prev_mel + self.rng.choice([-3, -2, -1, 1, 2, 3])
                m = min((near(pc, target, 62, 76) for pc in tones), key=lambda n: abs(n - target) + (4 if n == self.prev_mel else 0))
                self.prev_mel = m
                bus.add(rhodes(m, ln * beat + .6, .85), at + self.hum(), .36, .22, .3)


def compose(duration: float, end_at: float, style: dict, seed: int) -> np.ndarray:
    """A whole piece for one video: groove until the closing card, then a last chord that rings out."""
    n = int((duration + 3) * SR)
    bus = Bus(n)
    trio = Trio(style, seed, melody=True)
    beat, bar, key = trio.beat, trio.bar, style["key"]
    end_hit = max(bar, math.ceil((end_at + .15) / beat) * beat)
    b = 0
    while b * bar < end_hit - 1e-6:
        trio.play(bus, b, b * bar, end_hit, intro=(b == 0))
        b += 1
    # the ending: a 6/9 chord on the tonic over the root, a sweep, one high note answering
    tail = max(3.0, duration - end_hit + .5)
    v = place([(key + i) % 12 for i in VOICING["69"]], trio.prev_v)
    for i, m in enumerate(v):
        bus.add(rhodes(m, tail, .6), end_hit + i * .012, .22, -.18, .3)
    bus.add(upright(near(key, trio.prev_bass, 33, 45), min(tail, 3.0)), end_hit, .34, 0, .05)
    bus.add(soft_kick(), end_hit, .08, 0, 0)
    bus.add(brush_swish(min(tail, 2.5), 999), end_hit, .05, .3, .2)
    bus.add(rhodes(near(key + 14, 74, 68, 79), min(tail, 3.0), .55), end_hit + 2 * beat, .22, .25, .35)
    out = bus.mix()[:int(duration * SR)]
    fi = int(.03 * SR)
    out[:fi] *= np.linspace(0, 1, fi)[:, None]
    fo = int(min(1.8, max(.4, duration - end_hit)) * SR)
    out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    return out


def bed(path: str, duration: float, style_name: str, seed: int, chunk_bars: int = 24) -> None:
    """A long background (no melody) for the narrated Academy videos, written to a WAV a chunk at a time.
    Every other 16-bar chorus drops the brushes, so a half-hour tour breathes."""
    style = STYLES[style_name]
    trio = Trio(style, seed, melody=False)
    bar = trio.bar
    nbars = int(math.ceil(duration / bar))
    total = int(duration * SR)
    tail = np.zeros((int(4 * SR), 2))
    written = 0
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        for c0 in range(0, nbars, chunk_bars):
            c1 = min(nbars, c0 + chunk_bars)
            span = (c1 - c0) * bar
            bus = Bus(int((span + 4) * SR))
            for b in range(c0, c1):
                quiet = (b // 16) % 2 == 1
                trio.play(bus, b, (b - c0) * bar, span + 4, intro=(b == 0) or quiet)
            x = bus.mix()
            x[:len(tail)] += tail
            body = int(span * SR)
            tail = x[body:body + int(4 * SR)].copy()
            chunk = x[:body]
            if written == 0:
                fi = int(1.5 * SR)
                chunk[:fi] *= np.linspace(0, 1, fi)[:, None]
            chunk = chunk[:max(0, total - written)]
            if written + len(chunk) >= total:
                fo = min(len(chunk), int(3 * SR))
                chunk[-fo:] *= np.linspace(1, 0, fo)[:, None]
            # a fixed level (about -20 dBFS RMS for this trio): the mix with the voice sets the final balance
            y = np.tanh(chunk * .9) / .9
            w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
            written += len(chunk)
            if written >= total:
                break


# ----------------------------------------------------------------------------------------------- sound effects
def sfx_pop(f0: float, seed: int) -> np.ndarray:
    """A soft, round "bloop", in the middle register."""
    t = t_(.16)
    f = f0 * (1 + .3 * (1 - np.exp(-t / .03)))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .05)
    y[:int(.005 * SR)] *= np.linspace(0, 1, int(.005 * SR))
    y = lp(y, 2200)
    return y / np.abs(y).max()


def sfx_whoosh(dur: float, seed: int, lo: float = 500, hi: float = 3500) -> np.ndarray:
    t = t_(dur)
    x = noise(dur, seed)
    a = bp(x, lo, lo * 2.2)
    b = bp(x, hi / 2.2, hi)
    k = t / dur
    y = a * (1 - k) + b * k
    env = np.sin(np.pi * np.clip(k, 0, 1)) ** 1.6
    y = y * env
    pan = np.stack([y * (1 - k * .6), y * (.4 + k * .6)], 1)
    return pan / np.abs(pan).max()


def sfx_stamp(seed: int) -> np.ndarray:
    t = t_(.3)
    y = lp(noise(.3, seed), 600) * np.exp(-t / .04) * 2 + np.sin(2 * np.pi * 75 * t) * np.exp(-t / .08)
    return y / np.abs(y).max()


def sfx_error() -> np.ndarray:
    t = t_(.32)
    f = np.where(t < .12, hz(55), hz(50))
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + np.sin(2 * np.pi * np.cumsum(f) / SR)
    y = lp(y, 1400) * np.exp(-t / .12)
    return y / np.abs(y).max()


def sfx_key(seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    t = t_(.03)
    y = bp(rng.standard_normal(len(t)), 1200 + rng.uniform(0, 900), 4800) * np.exp(-t / .004)
    y += .4 * np.sin(2 * np.pi * (180 + rng.uniform(0, 60)) * t) * np.exp(-t / .01)
    return y / np.abs(y).max()


def sfx_click(seed: int) -> np.ndarray:
    t = t_(.06)
    y = bp(noise(.06, seed), 1500, 6000) * np.exp(-t / .004)
    y2 = bp(noise(.06, seed + 1), 1200, 5000) * np.exp(-np.maximum(t - .045, 0) / .004) * (t > .045)
    return (y + .6 * y2) / np.abs(y + .6 * y2).max()


def pencil(n_frames: int, fps: int, seed: int) -> np.ndarray:
    dur = n_frames / fps + .05
    t = t_(dur)
    rng = np.random.default_rng(seed)
    grain = lp(rng.standard_normal(len(t)), 30) * 8
    y = bp(noise(dur, seed), 1200, 3800) * (.5 + .5 * np.tanh(grain))
    env = np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .04).clip(0)
    return y * env


def sfx(bus: Bus, events: list, fps: int, key: int, seed: int, scenes: list[float]) -> None:
    rng = np.random.default_rng(seed + 7)
    last = {}
    pent = [key + p for p in PENTA] + [key + 12 + p for p in PENTA[:3]]
    pop_i = 0
    # pencil while lines draw: merge runs of drawing frames
    runs, start, prev = [], None, None
    for e in events:
        if e.get("draw"):
            if start is None or e["f"] != prev + 1:
                if start is not None:
                    runs.append((start, prev))
                start = e["f"]
            prev = e["f"]
    if start is not None:
        runs.append((start, prev))
    for a, b in runs:
        if b - a >= 6:
            bus.add(pencil(b - a + 1, fps, a), a / fps, .02, rng.uniform(-.3, .3), .05)
    for i, s in enumerate(scenes[1:]):
        bus.add(sfx_whoosh(.55, 100 + i, 250, 2000), s - .45, .14, 0, .25)
    for e in events:
        t = e["f"] / fps
        if e.get("keys"):
            for k in range(min(int(e["keys"]), 4)):
                bus.add(sfx_key(e["f"] * 4 + k), t + k / fps / max(1, min(int(e["keys"]), 4)) + rng.uniform(0, .006), .1, .15, .04)
        for typ, x in e["ev"]:
            pan = (x / 1280 * 2 - 1) * .6
            if typ in last and t - last[typ] < .06:
                continue
            last[typ] = t
            if typ == "pop":
                m = pent[pop_i % len(pent)] if rng.random() < .7 else pent[int(rng.integers(0, len(pent)))]
                pop_i += 1
                bus.add(sfx_pop(hz(m), e["f"]), t, .2, pan, .2)
            elif typ == "tick":
                bus.add(rhodes(key + 12, .9, .6), t, .16, pan, .3)
                bus.add(rhodes(key + 16, .9, .6), t + .08, .12, pan, .3)
            elif typ == "error":
                bus.add(sfx_error(), t, .2, pan, .1)
            elif typ == "sparkle":
                for j, m in enumerate((key + 12, key + 16, key + 19)):
                    bus.add(rhodes(m, 1.4, .6), t + j * .08, .13, pan, .35)
            elif typ == "stamp":
                bus.add(sfx_stamp(e["f"]), t + .08, .55, pan, .15)
            elif typ == "ring":
                for j in range(2):
                    bus.add(rhodes(key + 19, .8, .6), t + j * .18, .14, pan, .35)
                    bus.add(rhodes(key + 16, .8, .6), t + j * .18 + .08, .12, pan, .35)
            elif typ == "whoosh":
                bus.add(sfx_whoosh(.4, e["f"], 400, 2400), t - .05, .11, 0, .2)
            elif typ == "enter":
                bus.add(sfx_key(e["f"] + 99), t, .2, .15, .05)
            elif typ == "click":
                bus.add(sfx_click(e["f"]), t, .45, pan, .05)
            elif typ == "move":
                bus.add(sfx_whoosh(.5, e["f"], 250, 1800), t, .09, pan, .2)


def master(x: np.ndarray) -> np.ndarray:
    x = hp(x, 35, 2)
    # gentle glue: soft knee, then level to about -16 dBFS RMS, peaks at -1 dBFS
    rms = np.sqrt((x ** 2).mean() + 1e-12)
    x = x * (10 ** (-16 / 20) / rms)
    x = np.tanh(x * 1.1) / 1.1
    peak = np.abs(x).max()
    if peak > 10 ** (-1 / 20):
        x *= 10 ** (-1 / 20) / peak
    return x.astype(np.float32)


def score(duration: float, sound: dict, style_name: str, seed: int, end_at: float, fps: int = 30) -> np.ndarray:
    style = STYLES[style_name]
    music = compose(duration, end_at, style, seed)
    fx = Bus(len(music))
    sfx(fx, sound["events"], fps, style["key"], seed, sound.get("scenes", []))
    mix = music + fx.mix()[:len(music)]
    return master(mix)


def write_wav(path: str, x: np.ndarray) -> None:
    y = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())
