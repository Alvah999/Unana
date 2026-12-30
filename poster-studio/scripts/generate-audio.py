#!/usr/bin/env python3
"""
Synthesizes an upbeat, agency-grade 24.0-second 125 BPM commercial promo track
with synced transition whooshes, impact pops, and a resolved end-card chime
for UNANA Kidswear's Ulaanbaatar Warehouse Clearance 9:16 Reel.
"""
import math
import random
import struct
import wave

SAMPLE_RATE = 48000
DURATION = 24.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION)
BPM = 125.0
BEAT = 60.0 / BPM  # 0.48s per beat

# Scene transition times (in seconds) synced to 125 BPM grid
CUT_TIMES = [3.36, 6.72, 10.56, 13.92, 17.28, 20.64]

random.seed(42)

def midi_to_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))

def soft_clip(x: float) -> float:
    return math.tanh(x * 1.15)

def build_track(output_wav: str) -> None:
    left = [0.0] * NUM_SAMPLES
    right = [0.0] * NUM_SAMPLES

    # Uplifting modern pop-house progression: Fmaj7 -> Cmaj -> Dm7 -> Bbmaj7 (2 beats each = 1 bar? No, 4 beats per chord = 1.92s)
    chords = [
        [53, 57, 60, 64, 69],  # Fmaj7
        [48, 55, 60, 64, 67],  # C
        [50, 57, 60, 65, 69],  # Dm7
        [46, 53, 58, 62, 65],  # Bbmaj7
    ]
    bass_roots = [41, 36, 38, 34]  # F2, C2, D2, Bb1

    # 1. Punchy 4-on-the-floor kick + crisp clap + hi-hat groove
    total_beats = int(DURATION / BEAT)
    for b in range(total_beats):
        t0 = b * BEAT
        if t0 >= 23.04:
            continue
        start_i = int(t0 * SAMPLE_RATE)

        # Kick drum (every beat except brief pre-drop breath at beat 21 and 42)
        if b not in (21, 42):
            kick_len = int(0.18 * SAMPLE_RATE)
            for k in range(kick_len):
                idx = start_i + k
                if idx >= NUM_SAMPLES:
                    break
                t = k / SAMPLE_RATE
                freq = 148.0 * math.exp(-t * 36.0) + 46.0
                env = math.exp(-t * 16.0) * (1.0 - math.exp(-t * 450.0))
                click = math.exp(-t * 160.0) * math.sin(2.0 * math.pi * 1200.0 * t) * 0.25
                val = (math.sin(2.0 * math.pi * freq * t) * env + click) * 0.52
                left[idx] += val
                right[idx] += val

        # Crisp snare/clap on beats 1 and 3 (0-indexed: odd beats)
        if b % 2 == 1 and b >= 2:
            clap_len = int(0.13 * SAMPLE_RATE)
            for k in range(clap_len):
                idx = start_i + k
                if idx >= NUM_SAMPLES:
                    break
                t = k / SAMPLE_RATE
                # Multi-tap clap envelope
                burst = (
                    math.exp(-((t - 0.000) * 140.0) ** 2)
                    + 0.7 * math.exp(-((t - 0.011) * 130.0) ** 2)
                    + math.exp(-t * 28.0) * 0.6
                )
                n_l = (random.random() * 2.0 - 1.0)
                n_r = (random.random() * 2.0 - 1.0)
                tone = math.sin(2.0 * math.pi * 210.0 * t) * math.exp(-t * 35.0) * 0.22
                left[idx] += (n_l * burst * 0.16 + tone)
                right[idx] += (n_r * burst * 0.16 + tone)

        # Off-beat hi-hats (8th notes)
        for sub in (0.0, 0.5):
            ht = t0 + sub * BEAT
            if ht >= 23.04:
                continue
            hi_start = int(ht * SAMPLE_RATE)
            hi_len = int((0.045 if sub == 0.0 else 0.085) * SAMPLE_RATE)
            gain = 0.045 if sub == 0.0 else 0.095
            prev_l = 0.0
            prev_r = 0.0
            for k in range(hi_len):
                idx = hi_start + k
                if idx >= NUM_SAMPLES:
                    break
                t = k / SAMPLE_RATE
                env = math.exp(-t * (65.0 if sub == 0.0 else 30.0))
                # High-pass noise via first difference
                rl = random.random() * 2.0 - 1.0
                rr = random.random() * 2.0 - 1.0
                hp_l = rl - prev_l
                hp_r = rr - prev_r
                prev_l, prev_r = rl, rr
                left[idx] += hp_l * env * gain * 0.85
                right[idx] += hp_r * env * gain * 1.0

    # 2. Warm funky bassline + bright marimba/synth chord stabs
    bar_len = BEAT * 4.0
    num_bars = int(DURATION / bar_len) + 1
    for bar in range(num_bars):
        chord = chords[bar % len(chords)]
        root = bass_roots[bar % len(bass_roots)]
        bar_t0 = bar * bar_len
        if bar_t0 >= 23.04:
            continue

        # Syncopated funky bass pattern (16th-note grid)
        bass_steps = [
            (0.0, root, 0.35),
            (0.75, root + 12, 0.22),
            (1.5, root, 0.30),
            (2.0, root + 7, 0.25),
            (2.75, root + 12, 0.22),
            (3.5, root + 5, 0.22),
        ]
        for step_b, note, dur in bass_steps:
            st = bar_t0 + step_b * BEAT
            if st >= 23.04:
                continue
            s_i = int(st * SAMPLE_RATE)
            n_len = int(dur * SAMPLE_RATE)
            hz = midi_to_hz(note)
            for k in range(n_len):
                idx = s_i + k
                if idx >= NUM_SAMPLES:
                    break
                t = k / SAMPLE_RATE
                env = (1.0 - math.exp(-t * 180.0)) * math.exp(-t * 7.5)
                sig = (
                    math.sin(2.0 * math.pi * hz * t) * 0.65
                    + math.sin(2.0 * math.pi * hz * 2.0 * t) * 0.25
                    + math.sin(2.0 * math.pi * hz * 3.0 * t) * 0.08
                ) * env * 0.28
                left[idx] += sig
                right[idx] += sig

        # Bright commercial synth pluck chords (warm stereo spread)
        stab_beats = [0.0, 0.75, 1.5, 2.5, 3.25]
        for sb in stab_beats:
            st = bar_t0 + sb * BEAT
            if st >= 23.04:
                continue
            s_i = int(st * SAMPLE_RATE)
            n_len = int(0.32 * SAMPLE_RATE)
            for ci, note in enumerate(chord):
                hz = midi_to_hz(note + 12)
                pan = -0.55 + (ci / max(1, len(chord) - 1)) * 1.1
                gl = math.cos((pan + 1.0) * math.pi / 4.0)
                gr = math.sin((pan + 1.0) * math.pi / 4.0)
                for k in range(n_len):
                    idx = s_i + k
                    if idx >= NUM_SAMPLES:
                        break
                    t = k / SAMPLE_RATE
                    env = (1.0 - math.exp(-t * 260.0)) * math.exp(-t * 11.0)
                    osc = (
                        math.sin(2.0 * math.pi * hz * t) * 0.75
                        + math.sin(2.0 * math.pi * hz * 2.0 * t) * 0.20 * math.exp(-t * 18.0)
                    )
                    val = osc * env * 0.068
                    left[idx] += val * gl
                    right[idx] += val * gr

        # Sparkly pentatonic arpeggio hook (commercial retail energy!)
        arp_notes = [chord[1] + 12, chord[2] + 12, chord[4] + 12, chord[3] + 12]
        for ai in range(8):
            st = bar_t0 + ai * 0.5 * BEAT
            if st >= 23.04 or st < 3.36:
                continue
            note = arp_notes[ai % len(arp_notes)]
            hz = midi_to_hz(note + (12 if ai % 4 == 3 else 0))
            s_i = int(st * SAMPLE_RATE)
            n_len = int(0.18 * SAMPLE_RATE)
            pan = -0.4 if ai % 2 == 0 else 0.4
            gl = math.cos((pan + 1.0) * math.pi / 4.0)
            gr = math.sin((pan + 1.0) * math.pi / 4.0)
            for k in range(n_len):
                idx = s_i + k
                if idx >= NUM_SAMPLES:
                    break
                t = k / SAMPLE_RATE
                env = (1.0 - math.exp(-t * 320.0)) * math.exp(-t * 18.0)
                val = math.sin(2.0 * math.pi * hz * t) * env * 0.055
                left[idx] += val * gl
                right[idx] += val * gr

    # 3. Opening punch chime (0.02s) + Scene Transition Whoosh & Pop Chime on every cut!
    for cut_idx, ct in enumerate(CUT_TIMES):
        # Pre-cut whoosh riser (0.28s before cut -> 0.08s after)
        w_start = max(0, int((ct - 0.28) * SAMPLE_RATE))
        w_len = int(0.36 * SAMPLE_RATE)
        lp_l, lp_r = 0.0, 0.0
        for k in range(w_len):
            idx = w_start + k
            if idx >= NUM_SAMPLES:
                break
            p = k / w_len
            # Peak right at p=0.78 (the cut)
            env = math.sin(p * math.pi) ** 1.6
            alpha = 0.04 + 0.35 * (p ** 2)
            rl = random.random() * 2.0 - 1.0
            rr = random.random() * 2.0 - 1.0
            lp_l = lp_l + alpha * (rl - lp_l)
            lp_r = lp_r + alpha * (rr - lp_r)
            left[idx] += lp_l * env * 0.22
            right[idx] += lp_r * env * 0.22

        # Bright chime pop right on cut
        c_start = int(ct * SAMPLE_RATE)
        c_len = int(0.28 * SAMPLE_RATE)
        pop_hz = midi_to_hz(77 + (cut_idx % 3) * 2)  # F5, G5, A5
        for k in range(c_len):
            idx = c_start + k
            if idx >= NUM_SAMPLES:
                break
            t = k / SAMPLE_RATE
            env = (1.0 - math.exp(-t * 400.0)) * math.exp(-t * 14.0)
            val = (
                math.sin(2.0 * math.pi * pop_hz * t) * 0.7
                + math.sin(2.0 * math.pi * pop_hz * 1.5 * t) * 0.3
            ) * env * 0.14
            left[idx] += val
            right[idx] += val

    # 4. Grand Finale Resolved Fmaj9 Shimmer Chord (23.04s - 24.0s)
    fin_start = int(23.04 * SAMPLE_RATE)
    fin_notes = [53, 60, 64, 67, 69, 72, 77]
    for ni, note in enumerate(fin_notes):
        hz = midi_to_hz(note)
        pan = -0.6 + (ni / (len(fin_notes) - 1)) * 1.2
        gl = math.cos((pan + 1.0) * math.pi / 4.0)
        gr = math.sin((pan + 1.0) * math.pi / 4.0)
        for k in range(NUM_SAMPLES - fin_start):
            idx = fin_start + k
            t = k / SAMPLE_RATE
            env = (1.0 - math.exp(-t * 180.0)) * math.exp(-t * 3.0)
            val = math.sin(2.0 * math.pi * hz * t) * env * 0.085
            left[idx] += val * gl
            right[idx] += val * gr

    # 5. Gentle fade-in (0.04s) and smooth fade-out (0.35s) + soft clip + 16-bit PCM write
    fade_in = int(0.04 * SAMPLE_RATE)
    fade_out = int(0.35 * SAMPLE_RATE)
    frames = bytearray()
    for i in range(NUM_SAMPLES):
        g = 1.0
        if i < fade_in:
            g = i / fade_in
        elif i > NUM_SAMPLES - fade_out:
            g = (NUM_SAMPLES - i) / fade_out
        sl = max(-0.98, min(0.98, soft_clip(left[i] * g)))
        sr = max(-0.98, min(0.98, soft_clip(right[i] * g)))
        frames += struct.pack("<hh", int(sl * 32767), int(sr * 32767))

    with wave.open(output_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(frames))

if __name__ == "__main__":
    build_track("/tmp/unana_reel/soundtrack_raw.wav")
    print("Generated /tmp/unana_reel/soundtrack_raw.wav")
