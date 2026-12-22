"""Nhạc nền + hiệu ứng âm thanh cho video quảng cáo Love Story — tổng hợp hoàn toàn bằng numpy (không dùng mẫu âm thanh có bản quyền).

Mốc hiệu ứng lấy từ timeline.json (cùng file video.js dùng) → tiếng khớp hình.
Cách dùng: python3 audio.py [out/music.wav]
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
TL = json.loads((HERE / "timeline.json").read_text(encoding="utf-8"))
SR = 48000
DUR = TL["duration"]
N = int(SR * DUR)
BEAT = 60 / TL["bpm"]  # 0,6 s
BAR = BEAT * 4
rng = np.random.default_rng(16)


# ---------- Hàm dựng âm cơ bản ----------
def t_axis(dur):
    return np.arange(int(SR * dur)) / SR


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def env_ad(dur, attack=0.005, decay=None, curve=4.0):
    """Đường bao bật nhanh rồi tắt dần theo hàm mũ."""
    t = t_axis(dur)
    decay = decay or dur
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    d = np.exp(-curve * np.clip(t - attack, 0, None) / decay)
    return a * d


def env_adsr(dur, a, r):
    t = t_axis(dur)
    e = np.ones_like(t)
    e *= np.clip(t / a, 0, 1)
    e *= np.clip((dur - t) / r, 0, 1)
    return e


def sine_sweep(dur, f0, f1, curve="exp"):
    t = t_axis(dur)
    if curve == "exp":
        f = f0 * (f1 / f0) ** (t / dur)
    else:
        f = f0 + (f1 - f0) * (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def band_noise(dur, lo, hi):
    """Nhiễu trắng lọc dải bằng FFT."""
    n = int(SR * dur)
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    out = np.fft.irfft(spec, n)
    return out / (np.max(np.abs(out)) + 1e-9)


def swept_noise(dur, lo0, lo1, width=1.6, steps=24):
    """Nhiễu có dải tần quét dần (tiếng whoosh / riser)."""
    n = int(SR * dur)
    out = np.zeros(n)
    seg = n // steps
    win = np.hanning(seg * 2)
    for i in range(steps):
        k = i / (steps - 1)
        centre = lo0 * (lo1 / lo0) ** k
        chunk = band_noise(seg * 2 / SR, centre / width, centre * width)[: seg * 2] * win
        s = i * seg
        e = min(n, s + seg * 2)
        out[s:e] += chunk[: e - s]
    return out / (np.max(np.abs(out)) + 1e-9)


def bell(f, dur=1.0, bright=1.0):
    t = t_axis(dur)
    tone = (np.sin(2 * np.pi * f * t) + 0.45 * bright * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-6 * t)
            + 0.25 * bright * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-10 * t))
    return tone * env_ad(dur, 0.002, dur, 5)


def place(buf, sig, at, gain=1.0, pan=0.0):
    """Đặt tín hiệu mono vào bộ đệm stereo tại giây `at` (pan -1 trái … 1 phải)."""
    s = int(at * SR)
    if s >= buf.shape[1]:
        return
    if s < 0:
        sig = sig[-s:]
        s = 0
    e = min(buf.shape[1], s + len(sig))
    left = np.cos((pan + 1) * np.pi / 4)
    right = np.sin((pan + 1) * np.pi / 4)
    buf[0, s:e] += sig[: e - s] * gain * left * 1.414
    buf[1, s:e] += sig[: e - s] * gain * right * 1.414


# ---------- Hiệu ứng âm thanh ----------
def sfx_heartbeat():
    def thump(f0):
        return sine_sweep(0.16, f0, 40) * env_ad(0.16, 0.004, 0.16, 5)
    out = np.zeros(int(SR * 0.6))
    a = thump(95)
    b = thump(80) * 0.75
    out[: len(a)] += a
    s = int(0.24 * SR)
    out[s: s + len(b)] += b
    return out


def sfx_whoosh(dur=0.55):
    sig = swept_noise(dur, 300, 3500)
    t = t_axis(dur)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    return sig * e


def sfx_swish():
    return sfx_whoosh(0.28) * 0.8


def sfx_pop(f0=900, f1=260, dur=0.09):
    tone = sine_sweep(dur, f0, f1) * env_ad(dur, 0.002, dur, 4)
    tone[: int(SR * 0.004)] += band_noise(0.004, 2000, 8000) * 0.3  # tiếng "tách" ở đầu
    return tone


def sfx_bubble():
    return sfx_pop(1400, 600, 0.08) * 0.8


def sfx_tap():
    low = sine_sweep(0.14, 380, 110) * env_ad(0.14, 0.002, 0.14, 4)
    click = band_noise(0.14, 1500, 6000) * env_ad(0.14, 0.001, 0.02, 6)
    return low + click * 0.4


def sfx_bubbles():
    out = np.zeros(int(SR * 0.9))
    for i in range(9):
        at = i * 0.07 + rng.uniform(0, 0.03)
        p = sfx_pop(rng.uniform(900, 1800), rng.uniform(400, 700), 0.07) * rng.uniform(0.4, 0.8)
        s = int(at * SR)
        out[s: s + len(p)] += p
    return out


def mix(*parts):
    """Cộng các tín hiệu có độ dài khác nhau (đệm 0 cho bằng nhau)."""
    out = np.zeros(max(len(p) for p in parts))
    for p in parts:
        out[: len(p)] += p
    return out


def sfx_ting():
    return mix(bell(hz(91), 1.1) * 0.7, bell(hz(98), 0.9) * 0.35)


def sfx_chime():
    out = np.zeros(int(SR * 1.3))
    for i, m in enumerate([84, 88, 91, 96]):
        b = bell(hz(m), 0.9) * (0.6 - i * 0.08)
        s = int(i * 0.07 * SR)
        out[s: s + len(b)] += b
    return out


def sfx_bell():
    out = np.zeros(int(SR * 1.0))
    for i, m in enumerate([88, 84]):
        b = bell(hz(m), 0.8, 0.6) * 0.6
        s = int(i * 0.12 * SR)
        out[s: s + len(b)] += b
    return out


def sfx_tick():
    return bell(hz(100), 0.05, 0.3) * 0.5 + band_noise(0.05, 3000, 9000) * env_ad(0.05, 0.001, 0.01, 6) * 0.3


def sfx_ticks(dur, n):
    """n tiếng tick, thưa dần theo outCubic (khớp số chạy chậm lại trên màn)."""
    out = np.zeros(int(SR * (dur + 0.1)))
    for i in range(1, n + 1):
        p = 1 - (1 - i / n) ** (1 / 3)
        tk = sfx_tick() * (0.55 + 0.45 * i / n)
        s = int(p * dur * SR)
        out[s: s + len(tk)] += tk[: len(out) - s]
    return out


def sfx_buzz():
    """Máy rung 2 nhịp: sine 165 Hz bão hoà mềm (ít hài, không chói)."""
    out = np.zeros(int(SR * 0.6))
    for k in range(2):
        t = t_axis(0.2)
        z = np.tanh(2.5 * np.sin(2 * np.pi * 165 * t)) * (0.75 + 0.25 * np.sin(2 * np.pi * 30 * t))
        z *= env_adsr(0.2, 0.01, 0.04)
        s = int(k * 0.26 * SR)
        out[s: s + len(z)] += z * 0.5
    return out


def sfx_shutter():
    a = band_noise(0.05, 800, 7000) * env_ad(0.05, 0.001, 0.03, 5)
    b = band_noise(0.06, 500, 5000) * env_ad(0.06, 0.001, 0.04, 5) * 0.8
    out = np.zeros(int(SR * 0.2))
    out[: len(a)] += a
    s = int(0.085 * SR)
    out[s: s + len(b)] += b
    return out


def sfx_pin():
    whistle = sine_sweep(0.22, 1800, 600) * env_adsr(0.22, 0.02, 0.05) * 0.25
    thud = sine_sweep(0.18, 220, 70) * env_ad(0.18, 0.002, 0.18, 5)
    out = np.zeros(int(SR * 0.6))
    out[: len(whistle)] += whistle
    s = int(0.2 * SR)
    out[s: s + len(thud)] += thud
    s2 = int(0.36 * SR)
    out[s2: s2 + len(thud)] += thud[: len(out) - s2] * 0.3
    return out


def sfx_rise():
    dur = 1.6
    t = t_axis(dur)
    s = sine_sweep(dur, 330, 990) * (t / dur) ** 1.5 * 0.25
    s += swept_noise(dur, 1500, 6000) * (t / dur) ** 2 * 0.12
    return s


def sfx_paper():
    """Giấy sột soạt: nhiễu dải trung–cao, biên độ giật cục ngẫu nhiên."""
    dur = 0.7
    n = band_noise(dur, 1200, 7000)
    steps = rng.uniform(0.15, 1.0, 40) ** 2
    crinkle = np.repeat(steps, len(n) // 40 + 1)[: len(n)]
    crinkle = np.convolve(crinkle, np.ones(200) / 200, mode="same")
    return n * crinkle * env_adsr(dur, 0.08, 0.3) * 0.45


def sfx_stamp():
    low = sine_sweep(0.25, 140, 45) * env_ad(0.25, 0.002, 0.25, 4)
    return low + band_noise(0.25, 200, 2500) * env_ad(0.25, 0.001, 0.06, 5) * 0.5


def sfx_unlock():
    out = np.zeros(int(SR * 1.2))
    for i, f in enumerate([2400, 1600]):
        c = band_noise(0.03, f / 1.5, f * 1.5) * env_ad(0.03, 0.001, 0.015, 5) * 0.6
        s = int(i * 0.08 * SR)
        out[s: s + len(c)] += c
    sp = sfx_sparkle() * 0.6
    s = int(0.15 * SR)
    out[s: s + len(sp)] += sp[: len(out) - s]
    return out


def sfx_check():
    a = bell(hz(96), 0.25, 0.4) * 0.45
    b = bell(hz(103), 0.25, 0.4) * 0.35
    out = np.zeros(int(SR * 0.4))
    out[: len(a)] += a
    s = int(0.06 * SR)
    out[s: s + len(b)] += b
    return out


def sfx_sparkle():
    out = np.zeros(int(SR * 1.0))
    notes = [108, 103, 100, 96, 103, 108, 100]
    for i, m in enumerate(notes):
        b = bell(hz(m), 0.35, 0.5) * rng.uniform(0.15, 0.3)
        s = int((i * 0.06 + rng.uniform(0, 0.02)) * SR)
        out[s: s + len(b)] += b[: len(out) - s]
    return out


def sfx_riser():
    dur = 2.4
    t = t_axis(dur)
    s = swept_noise(dur, 400, 9000, steps=40) * (t / dur) ** 2.2 * 0.6
    s += sine_sweep(dur, 110, 880) * (t / dur) ** 2 * 0.2
    return s


def sfx_hit():
    dur = 2.0
    t = t_axis(dur)
    boom = sine_sweep(0.6, 90, 35) * env_ad(0.6, 0.002, 0.6, 3)
    crash = band_noise(dur, 3000, 14000) * np.exp(-2.2 * t) * 0.35
    out = crash
    out[: len(boom)] += boom
    return out


SFX = {
    "heartbeat": (sfx_heartbeat, 0.95, 0.0),
    "whoosh": (sfx_whoosh, 0.32, -0.25),  # đỉnh tiếng gió trùng lúc đổi cảnh
    "swish": (sfx_swish, 0.3, -0.1),
    "pop": (sfx_pop, 0.55, 0.0),
    "bubble": (sfx_bubble, 0.5, 0.0),
    "tap": (sfx_tap, 0.7, 0.0),
    "bubbles": (sfx_bubbles, 0.45, 0.0),
    "ting": (sfx_ting, 0.45, 0.0),
    "chime": (sfx_chime, 0.45, 0.0),
    "bell": (sfx_bell, 0.45, 0.0),
    "buzz": (sfx_buzz, 0.5, 0.0),
    "shutter": (sfx_shutter, 0.7, 0.0),
    "pin": (sfx_pin, 0.6, -0.2),  # tiếng huýt trước, cú chạm đúng lúc ghim rơi xuống
    "rise": (sfx_rise, 0.6, 0.0),
    "paper": (sfx_paper, 0.6, 0.1),
    "stamp": (sfx_stamp, 0.8, 0.0),
    "unlock": (sfx_unlock, 0.6, 0.0),
    "check": (sfx_check, 0.6, 0.0),
    "sparkle": (sfx_sparkle, 0.55, 0.0),
    "riser": (sfx_riser, 0.55, 0.0),
    "hit": (sfx_hit, 0.9, 0.0),
}


def build_sfx(buf):
    pans = {"p1": -0.3, "p2": 0.3, "p3": -0.3, "p4": 0.3, "w1": -0.25, "w2": 0.25, "w3": -0.25, "w4": 0.25, "c1": -0.1, "c3": 0.1}
    for sc in TL["scenes"]:
        cues = {k: v[0] for k, v in sc["cues"].items()}
        for name, (at, kind) in sc["cues"].items():
            if not kind:
                continue
            t0 = sc["start"] + at
            if kind == "ticks":
                # Đếm ngày: 24 tick trong 1,8 s; thư hẹn giờ: 6 ngày lật; lịch: 3 ô sáng lên
                if sc["id"] == "days":
                    sig = sfx_ticks(cues["done"] - cues["count"], 24)
                elif sc["id"] == "letter":
                    sig = sfx_ticks(cues["open"] - 0.2 - cues["flip"], 6)
                else:
                    sig = np.zeros(int(SR * 0.8))
                    for i in range(3):
                        p = sfx_pop(1200 + i * 200, 500, 0.08) * 0.7
                        s = int(i * 0.25 * SR)
                        sig[s: s + len(p)] += p
                place(buf, sig, t0, 0.5)
                continue
            fn, gain, offset = SFX[kind]
            place(buf, fn(), t0 + offset, gain, pans.get(name, 0.0))


# ---------- Nhạc nền ----------
CHORDS = [  # F – C – Dm – B♭ (I–V–vi–IV ở giọng Fa trưởng)
    (53, [65, 69, 72]),
    (48, [64, 67, 72]),
    (50, [65, 69, 74]),
    (46, [65, 70, 74]),
]


def pad_note(f, dur):
    t = t_axis(dur)
    out = np.zeros_like(t)
    for det in (-0.12, 0.12):
        ff = f * 2 ** (det / 12)
        for h in range(1, 7):
            out += np.sin(2 * np.pi * ff * h * t + h) / (h ** 1.3)
    return out * env_adsr(dur, 0.35, 0.6) * 0.08


def pluck(f, dur=0.35):
    t = t_axis(dur)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-12 * t) + 0.15 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-18 * t)
    return s * env_ad(dur, 0.003, dur, 5)


def kick():
    return sine_sweep(0.32, 130, 42) * env_ad(0.32, 0.002, 0.32, 3.5) + band_noise(0.32, 2000, 6000) * env_ad(0.32, 0.001, 0.008, 6) * 0.2


def clap():
    out = np.zeros(int(SR * 0.3))
    for i in range(3):
        n = band_noise(0.3, 900, 4500) * env_ad(0.3, 0.001, 0.12 if i == 2 else 0.015, 5)
        s = int(i * 0.011 * SR)
        out[s:] += n[: len(out) - s]
    return out * 0.5


def hat():
    return band_noise(0.06, 7000, 15000) * env_ad(0.06, 0.001, 0.04, 6) * 0.35


def build_music(buf):
    drums_on = lambda t: (4.8 <= t < 50.4) or (52.8 <= t < 57.6)   # nghỉ trống trước cú hit + đoạn kết ngân
    kick_sig, clap_sig, hat_sig = kick(), clap(), hat()
    side = np.ones(N)
    bar_count = int(DUR / BAR) + 1
    for b in range(bar_count):
        t_bar = b * BAR
        if t_bar >= DUR:
            break
        root, tones = CHORDS[b % 4]
        last = t_bar >= 57.6
        intro = t_bar < 4.8
        # Pad
        pad_gain = 0.55 if intro else 1.0
        dur = BAR + (2.4 if last else 0.4)
        for m in tones:
            place(buf, pad_note(hz(m), dur), t_bar, pad_gain, -0.2 if m == tones[0] else 0.2)
        if intro:
            continue
        # Bass: nốt gốc mỗi phách, nhấn phách 1 & 3
        for k in range(4):
            if last and k > 0:
                break
            tb = t_bar + k * BEAT
            dur_b = BEAT * (4 if last else 0.9)
            tb_axis = t_axis(dur_b)
            bass = (np.sin(2 * np.pi * hz(root) * tb_axis) + 0.3 * np.sin(2 * np.pi * hz(root) * 2 * tb_axis))
            bass = np.tanh(bass * 1.4) * env_adsr(dur_b, 0.01, 0.12) * (0.32 if k % 2 == 0 else 0.22)
            place(buf, bass, tb, 1.0)
        # Arpeggio móc dây: móc 8 nốt / ô nhịp (nốt móc đơn)
        arp = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[1] + 12 + 12 if tones[1] + 24 < 100 else tones[1] + 12]
        pattern = [0, 1, 2, 3, 2, 1, 2, 3]
        if not last and not (50.4 <= t_bar < 52.8):
            for k, idx in enumerate(pattern):
                place(buf, pluck(hz(arp[idx])) * 0.16, t_bar + k * BEAT / 2, 1.0, -0.35 if k % 2 else 0.35)
        # Trống
        for k in range(8):
            t = t_bar + k * BEAT / 2
            if not drums_on(t):
                continue
            if k % 4 == 0:
                place(buf, kick_sig, t, 0.55)
                s = int(t * SR)
                e = min(N, s + int(0.25 * SR))
                side[s:e] = np.minimum(side[s:e], 0.55 + 0.45 * np.linspace(0, 1, e - s))
            if k % 4 == 2:
                place(buf, clap_sig, t, 0.32)
            if k % 2 == 1:
                place(buf, hat_sig, t, 0.6, 0.25)
    # Hợp âm cuối: Fa trưởng (thêm nốt 9) ngân tới hết
    for m in [53, 65, 67, 69, 72]:
        place(buf, pad_note(hz(m), DUR - 57.6) * 1.2, 57.6, 1.0, 0.0)
    place(buf, bell(hz(89), 2.4) * 0.2, 57.6, 1.0, 0.0)
    return side


def main():
    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "out" / "music.wav"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    music = np.zeros((2, N))
    side = build_music(music)
    music *= side  # nén theo nhịp trống (sidechain)
    fx = np.zeros((2, N))
    build_sfx(fx)
    # Nhạc lùi nhẹ khi có hiệu ứng
    fx_env = np.convolve(np.abs(fx).max(axis=0), np.ones(2400) / 2400, mode="same")
    duck = 1 - np.clip(fx_env * 1.2, 0, 0.35)
    mix = music * 0.9 * duck + fx
    # Mờ dần 1,5 s cuối
    fade = np.ones(N)
    fade[-int(1.5 * SR):] = np.linspace(1, 0, int(1.5 * SR)) ** 1.5
    mix *= fade
    mix /= np.max(np.abs(mix)) + 1e-9
    mix *= 0.89  # −1 dBFS
    data = (mix.T * 32767).astype(np.int16)
    with wave.open(str(out_path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    print("Đã ghi", out_path)


if __name__ == "__main__":
    main()
