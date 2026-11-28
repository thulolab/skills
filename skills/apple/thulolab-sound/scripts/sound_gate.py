#!/usr/bin/env python3
import argparse
import fnmatch
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SAMPLE_RATE = 44100
AUDIO_SUFFIXES = {".wav", ".caf", ".aif", ".aiff", ".m4a", ".mp3", ".flac", ".ogg"}
BANDS = [(0, 250), (250, 1000), (1000, 2500), (2500, 5000), (5000, 1e9)]
CUE_MAX_SECONDS = 3.0
DEFAULT_PROFILE = Path(__file__).resolve().parent.parent / "assets" / "gate-profile.json"


def decode(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SAMPLE_RATE), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def loudness(path, pad_seconds):
    pad = f"apad=whole_dur={pad_seconds}," if pad_seconds else ""
    graph = f"{pad}ebur128=peak=true:metadata=1,ametadata=mode=print:key=lavfi.r128.M:file=-"
    run = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", graph, "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    momentary = [float(v) for v in re.findall(r"lavfi\.r128\.M=(-?\d+\.?\d*)", run.stdout)]
    momentary = [v for v in momentary if v > -70]
    summary = run.stderr.rsplit("Summary:", 1)[-1]
    integrated = re.search(r"I:\s+(-?\d+\.?\d*) LUFS", summary)
    range_lu = re.search(r"LRA:\s+(-?\d+\.?\d*) LU", summary)
    true_peak = re.search(r"Peak:\s+(-?\d+\.?\d*) dBFS", summary)
    return {
        "momentary_max_lufs": max(momentary) if momentary else -70.0,
        "integrated_lufs": float(integrated.group(1)) if integrated else -70.0,
        "lra_lu": float(range_lu.group(1)) if range_lu else 0.0,
        "true_peak_dbtp": float(true_peak.group(1)) if true_peak else 0.0,
    }


def db(value):
    return 10 * np.log10(max(value, 1e-30))


def envelope(x, window_ms):
    size = max(int(SAMPLE_RATE * window_ms / 1000), 1)
    padded = np.pad(np.abs(x), (size // 2, size - size // 2 - 1))
    return np.lib.stride_tricks.sliding_window_view(padded, size).max(axis=1)


def attack_ms(x, start_seconds, span_seconds):
    first = int(start_seconds * SAMPLE_RATE)
    env = envelope(x, 3.0)[first : first + int(span_seconds * SAMPLE_RATE)]
    if len(env) == 0 or env.max() <= 0:
        return 0.0
    peak_index = int(np.argmax(env))
    rise = env[: peak_index + 1]
    low = int(np.argmax(rise >= 0.1 * env[peak_index]))
    high = int(np.argmax(rise >= 0.9 * env[peak_index]))
    return (high - low) / SAMPLE_RATE * 1000


def critical_bandwidth(frequency):
    return 25 + 75 * (1 + 1.4 * (frequency / 1000) ** 2) ** 0.69


def frame_peaks(frame, prominence_db=6):
    size = 1 << int(np.ceil(np.log2(len(frame) * 8)))
    spectrum = np.abs(np.fft.rfft(frame * np.hanning(len(frame)), size))
    freqs = np.fft.rfftfreq(size, 1 / SAMPLE_RATE)
    keep = (freqs > 150) & (freqs < 8000)
    s, f = spectrum[keep], freqs[keep]
    level = 20 * np.log10(np.maximum(s, 1e-12))
    candidates = np.nonzero((s[1:-1] > s[:-2]) & (s[1:-1] >= s[2:]))[0] + 1
    peaks = []
    for i in candidates:
        lo = i
        while lo > 0 and s[lo - 1] <= s[lo]:
            lo -= 1
        hi = i
        while hi < len(s) - 1 and s[hi + 1] <= s[hi]:
            hi += 1
        if level[i] - max(level[lo], level[hi]) >= prominence_db:
            peaks.append((f[i], s[i]))
    return peaks


def roughness(x):
    window = min(len(x), int(0.25 * SAMPLE_RATE))
    hop = int(0.05 * SAMPLE_RATE)
    frames = [x[i : i + window] for i in range(0, max(len(x) - window, 0) + 1, hop)]
    all_peaks = [frame_peaks(frame) for frame in frames]
    top = max((a for peaks in all_peaks for _, a in peaks), default=1.0)
    close_pairs, worst = set(), 0.0
    for peaks in all_peaks:
        peaks = [(f, a / top) for f, a in peaks if a / top > 10 ** (-30 / 20)]
        score = 0.0
        for i in range(len(peaks)):
            for j in range(i + 1, len(peaks)):
                (fi, ai), (fj, aj) = peaks[i], peaks[j]
                gap = abs(fj - fi)
                s_ = 0.24 / (0.0207 * min(fi, fj) + 18.96)
                score += ai * aj * (np.exp(-3.5 * s_ * gap) - np.exp(-5.75 * s_ * gap))
                if 2.5 < gap < 0.25 * critical_bandwidth((fi + fj) / 2):
                    close_pairs.add((round(min(fi, fj) / 5) * 5, round(max(fi, fj) / 5) * 5))
        worst = max(worst, score)
    return float(worst), len(close_pairs)


def flux_envelope(x):
    n_fft, hop = 2048, 512
    x = x[: SAMPLE_RATE * 120]
    count = 1 + (len(x) - n_fft) // hop
    if count < 8:
        return np.zeros(0), SAMPLE_RATE / hop
    window = np.hanning(n_fft).astype(np.float32)
    blocks = []
    for start in range(0, count, 1024):
        stop = min(start + 1024, count)
        index = np.arange(start, stop)[:, None] * hop + np.arange(n_fft)[None, :]
        frames = x[index].astype(np.float32) * window
        blocks.append(np.log1p(30.0 * np.abs(np.fft.rfft(frames, axis=1))))
    logmag = np.concatenate(blocks)
    return np.maximum(np.diff(logmag, axis=0), 0).sum(axis=1), SAMPLE_RATE / hop


def local_median(env, fps):
    size = int(0.5 * fps) | 1
    padded = np.pad(env, size // 2, mode="edge")
    return np.median(np.lib.stride_tricks.sliding_window_view(padded, size), axis=1) + 1e-9


def pick_onsets(env, threshold, fps, min_gap_seconds=0.12):
    local_max = np.nonzero((env[1:-1] > threshold[1:-1]) & (env[1:-1] >= env[:-2]) & (env[1:-1] > env[2:]))[0] + 1
    kept, last = [], -10**9
    for i in local_max:
        if i - last >= min_gap_seconds * fps:
            kept.append(int(i))
            last = i
    return kept


def tempo_bpm(env, fps):
    if len(env) < int(4 * fps):
        return None
    centered = env - env.mean()
    spectrum = np.fft.rfft(centered, 2 * len(centered))
    auto = np.fft.irfft(np.abs(spectrum) ** 2)[: len(centered)]
    low, high = int(fps * 60 / 200), int(fps * 60 / 60)
    lag = low + int(np.argmax(auto[low:high]))
    return float(60 * fps / lag)


def onset_metrics(x, seconds):
    env, fps = flux_envelope(x)
    if len(env) == 0:
        return {"onsets_per_s": 0.0, "sharp_onsets_per_s": 0.0, "tempo_bpm": None, "strongest_onset_s": 0.0}
    median = local_median(env, fps)
    threshold = np.maximum(median * 1.8, median + 0.5 * np.std(env))
    onsets = pick_onsets(env, threshold, fps)
    sharp = pick_onsets(env, median * 4, fps)
    span = len(env) / fps
    return {
        "onsets_per_s": len(onsets) / span,
        "sharp_onsets_per_s": len(sharp) / span,
        "tempo_bpm": tempo_bpm(env, fps),
        "strongest_onset_s": float(np.argmax(env) / fps),
    }


def measure(path, pad_seconds=0.0):
    x = decode(path)
    seconds = len(x) / SAMPLE_RATE
    spectrum = np.abs(np.fft.rfft(x)) ** 2
    freqs = np.fft.rfftfreq(len(x), 1 / SAMPLE_RATE)
    total = spectrum.sum()
    bands = [db(spectrum[(freqs >= lo) & (freqs < hi)].sum() / total) for lo, hi in BANDS]
    is_cue = seconds <= CUE_MAX_SECONDS
    onsets = onset_metrics(x, seconds)
    attack_from = 0.0 if is_cue else max(onsets["strongest_onset_s"] - 0.05, 0.0)
    rough, pairs = roughness(x) if is_cue else (None, None)
    result = {
        "file": Path(path).name,
        "seconds": seconds,
        "peak_dbfs": float(20 * np.log10(max(np.abs(x).max(), 1e-12))),
        "centroid_hz": float((freqs * spectrum).sum() / total),
        "bands_db": bands,
        "hi_body_db": bands[3] - max(bands[1], bands[2]),
        "above_8k_db": db(spectrum[freqs > 8000].sum() / total),
        "share_above_6k_pct": float(spectrum[freqs > 6000].sum() / total * 100),
        "attack_ms": attack_ms(x, attack_from, 0.095 if is_cue else 0.15),
        "roughness": rough,
        "close_pairs": pairs,
        "first_sample": float(x[0]),
        "last_sample": float(x[-1]),
    }
    result.update(loudness(path, pad_seconds if is_cue else 0))
    result.update(onsets)
    return result


def audio_files(folder):
    return sorted(p for p in Path(folder).iterdir() if p.suffix.lower() in AUDIO_SUFFIXES)


def role_of(name, assign):
    for pattern, role in assign:
        if fnmatch.fnmatch(name, pattern):
            return role
    return None


def number(value, spec):
    return "-" if value is None else format(value, spec)


def print_table(rows):
    print(f"{'file':22s} {'sec':>5s} {'Mmax':>6s} {'I':>6s} {'LRA':>4s} {'peak':>6s} {'tp':>6s} {'cent':>5s} {'hiBody':>7s} {'>6k%':>5s} {'atk':>5s} {'on/s':>5s} {'sharp':>5s} {'bpm':>5s} {'rough':>6s}")
    for r in rows:
        print(
            f"{r['file']:22s} {r['seconds']:5.1f} {r['momentary_max_lufs']:6.1f} {r['integrated_lufs']:6.1f} {r['lra_lu']:4.1f} "
            f"{r['peak_dbfs']:6.1f} {r['true_peak_dbtp']:6.1f} {r['centroid_hz']:5.0f} {r['hi_body_db']:7.1f} "
            f"{r['share_above_6k_pct']:5.2f} {r['attack_ms']:5.1f} {r['onsets_per_s']:5.2f} {r['sharp_onsets_per_s']:5.2f} "
            f"{number(r['tempo_bpm'], '5.0f'):>5s} {number(r['roughness'], '6.3f'):>6s}"
        )


def run_measure(args):
    rows = [measure(path, args.pad) for path in args.files]
    if args.json:
        print(json.dumps(rows, indent=1))
    else:
        print_table(rows)
    return 0


def within(value, bounds):
    return bounds[0] <= value <= bounds[1]


def failures(row, limits):
    found = []
    if "momentary_max_lufs" in limits and not within(row["momentary_max_lufs"], limits["momentary_max_lufs"]):
        found.append(f"momentary max {row['momentary_max_lufs']:.1f} LUFS outside {limits['momentary_max_lufs']}")
    if "seconds_max" in limits and row["seconds"] > limits["seconds_max"]:
        found.append(f"length {row['seconds']:.2f} s over {limits['seconds_max']}")
    if "attack_ms" in limits and not within(row["attack_ms"], limits["attack_ms"]):
        found.append(f"attack {row['attack_ms']:.1f} ms outside {limits['attack_ms']}")
    if "centroid_hz" in limits and not within(row["centroid_hz"], limits["centroid_hz"]):
        found.append(f"centroid {row['centroid_hz']:.0f} Hz outside {limits['centroid_hz']}")
    if "peak_dbfs_max" in limits and row["peak_dbfs"] > limits["peak_dbfs_max"]:
        found.append(f"sample peak {row['peak_dbfs']:.1f} dBFS over {limits['peak_dbfs_max']}")
    if "true_peak_dbtp_max" in limits and row["true_peak_dbtp"] > limits["true_peak_dbtp_max"]:
        found.append(f"true peak {row['true_peak_dbtp']:.1f} dBTP over {limits['true_peak_dbtp_max']}")
    if "above_8k_db_max" in limits and row["above_8k_db"] > limits["above_8k_db_max"]:
        found.append(f"energy above 8 kHz {row['above_8k_db']:.1f} dB over {limits['above_8k_db_max']}")
    if "hi_body_db_max" in limits and row["hi_body_db"] > limits["hi_body_db_max"]:
        found.append(f"2.5 to 5 kHz band sits {row['hi_body_db']:.1f} dB from the body, limit {limits['hi_body_db_max']}")
    if "roughness_max" in limits and row["roughness"] is not None and row["roughness"] > limits["roughness_max"]:
        found.append(f"roughness {row['roughness']:.3f} over {limits['roughness_max']}")
    if "edge_abs_max" in limits and max(abs(row["first_sample"]), abs(row["last_sample"])) > limits["edge_abs_max"]:
        found.append("start or end is not at zero")
    return found


def run_gate(args):
    profile = json.loads(Path(args.profile).read_text())
    rows = [measure(path, profile["pad_seconds"]) for path in audio_files(args.folder)]
    if not rows:
        print(f"no audio files in {args.folder}", file=sys.stderr)
        return 1
    bad = 0
    by_role = {}
    for row in rows:
        role = role_of(row["file"], profile["assign"])
        row["role"] = role
        if role is None:
            row["failures"] = ["no role matches this file name in the profile assign list"]
        else:
            limits = {**profile["common"], **profile["roles"][role]}
            row["failures"] = failures(row, limits)
            by_role.setdefault(role, []).append(row["momentary_max_lufs"])
        bad += bool(row["failures"])
    order_failures = []
    means = [(role, float(np.mean(by_role[role]))) for role in profile["order"] if role in by_role]
    for (low_role, low), (high_role, high) in zip(means, means[1:]):
        if low >= high:
            order_failures.append(f"{low_role} ({low:.1f}) is not quieter than {high_role} ({high:.1f})")
    if args.json:
        print(json.dumps({"rows": rows, "order_failures": order_failures}, indent=1))
    else:
        print_table(rows)
        for row in rows:
            for message in row["failures"]:
                print(f"FAIL {row['file']}: {message}")
        for message in order_failures:
            print(f"FAIL order: {message}")
        print("gate failed" if bad or order_failures else "gate passed")
    return 1 if bad or order_failures else 0


def sha_prefix(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()[:12]


def ledger_rows(ledger):
    approved = {}
    for line in Path(ledger).read_text().splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if line.lstrip().startswith("|") and len(cells) >= 6:
            approved[(cells[0], cells[1])] = cells[5].lower()
    return approved


def run_ledger(args):
    approved = ledger_rows(args.ledger)
    missing = 0
    for path in audio_files(args.folder):
        key = (path.name, sha_prefix(path))
        if approved.get(key) == "approved":
            print(f"approved  {path.name}  {key[1]}")
        else:
            missing += 1
            print(f"MISSING   | {path.name} | {key[1]} | device | listener | YYYY-MM-DD | approved |")
    print("ledger incomplete" if missing else "ledger complete")
    return 1 if missing else 0


def run_sheet(args):
    count = len(args.files)
    inputs = [part for path in args.files for part in ("-i", str(path))]
    chains = ";".join(
        f"[{i}:a]showspectrumpic=s={args.width}x{args.height}:stop={args.stop}:scale=log:legend=0[v{i}]" for i in range(count)
    )
    stack = "".join(f"[v{i}]" for i in range(count)) + f"vstack=inputs={count}[out]" if count > 1 else "[v0]null[out]"
    run = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", f"{chains};{stack}", "-map", "[out]", "-frames:v", "1", args.output]
    )
    return run.returncode


def main():
    parser = argparse.ArgumentParser(prog="sound_gate")
    commands = parser.add_subparsers(dest="command", required=True)

    measure_parser = commands.add_parser("measure")
    measure_parser.add_argument("files", nargs="+")
    measure_parser.add_argument("--pad", type=float, default=0.0)
    measure_parser.add_argument("--json", action="store_true")
    measure_parser.set_defaults(run=run_measure)

    gate_parser = commands.add_parser("gate")
    gate_parser.add_argument("folder")
    gate_parser.add_argument("--profile", default=str(DEFAULT_PROFILE))
    gate_parser.add_argument("--json", action="store_true")
    gate_parser.set_defaults(run=run_gate)

    ledger_parser = commands.add_parser("ledger")
    ledger_parser.add_argument("folder")
    ledger_parser.add_argument("ledger")
    ledger_parser.set_defaults(run=run_ledger)

    sheet_parser = commands.add_parser("sheet")
    sheet_parser.add_argument("output")
    sheet_parser.add_argument("files", nargs="+")
    sheet_parser.add_argument("--width", type=int, default=900)
    sheet_parser.add_argument("--height", type=int, default=160)
    sheet_parser.add_argument("--stop", type=int, default=6000)
    sheet_parser.set_defaults(run=run_sheet)

    args = parser.parse_args()
    sys.exit(args.run(args))


if __name__ == "__main__":
    main()
