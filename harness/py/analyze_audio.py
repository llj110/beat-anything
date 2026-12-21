#!/usr/bin/env python3
"""
Beat-Anything Precision Audio Analyzer (Librosa + NumPy + SciPy)
Extracts deterministic BPM, beat grid, 3-band onset events, musical sections,
drop timestamps, key estimate, and 10Hz reactive energy curves from any audio file.
"""

import argparse
import json
import math
import os
import subprocess
import sys
import warnings

warnings.filterwarnings("ignore")

import numpy as np
import librosa

KEY_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
# Krumhansl-Schmuckler major/minor profiles
MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def estimate_key(y, sr):
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
    chroma_mean = chroma.mean(axis=1)
    if np.linalg.norm(chroma_mean) < 1e-8:
        return "C minor"
    chroma_norm = chroma_mean / np.linalg.norm(chroma_mean)
    best_score = -1e9
    best_key = "C minor"
    for i in range(12):
        maj = np.roll(MAJOR_PROFILE, i)
        maj = maj / np.linalg.norm(maj)
        score_maj = float(np.dot(chroma_norm, maj))
        if score_maj > best_score:
            best_score = score_maj
            best_key = f"{KEY_NAMES[i]} major"
        mn = np.roll(MINOR_PROFILE, i)
        mn = mn / np.linalg.norm(mn)
        score_min = float(np.dot(chroma_norm, mn))
        if score_min > best_score:
            best_score = score_min
            best_key = f"{KEY_NAMES[i]} minor"
    return best_key


def trim_audio_if_needed(src_path, out_audio_path, max_duration, fade_sec=2.5):
    dur = librosa.get_duration(path=src_path)
    if out_audio_path is None:
        return src_path, dur
    os.makedirs(os.path.dirname(os.path.abspath(out_audio_path)), exist_ok=True)
    if max_duration and dur > max_duration + 5:
        fade_start = max(0.0, max_duration - fade_sec)
        cmd = [
            "ffmpeg", "-y", "-i", src_path,
            "-t", f"{max_duration:.2f}",
            "-af", f"afade=t=out:st={fade_start:.2f}:d={fade_sec:.2f}",
            "-b:a", "192k",
            out_audio_path,
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return out_audio_path, max_duration
    else:
        if os.path.abspath(src_path) != os.path.abspath(out_audio_path):
            cmd = ["ffmpeg", "-y", "-i", src_path, "-c", "copy", out_audio_path]
            res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if res.returncode != 0:
                subprocess.run(
                    ["ffmpeg", "-y", "-i", src_path, "-b:a", "192k", out_audio_path],
                    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
                )
        return out_audio_path, dur


def normalize_arr(arr):
    arr = np.asarray(arr, dtype=np.float64)
    p95 = float(np.percentile(arr, 96)) if len(arr) > 0 else 1.0
    mn = float(np.min(arr)) if len(arr) > 0 else 0.0
    denom = max(p95 - mn, 1e-6)
    return np.clip((arr - mn) / denom, 0.0, 1.0)


def analyze_track(audio_path, out_json_path, max_duration=None, out_audio_path=None):
    target_audio, _ = trim_audio_if_needed(audio_path, out_audio_path, max_duration)

    sr = 22050
    hop_length = 512
    y, sr = librosa.load(target_audio, sr=sr, mono=True)
    duration = float(librosa.get_duration(y=y, sr=sr))

    # Harmonic-percussive separation for crisp beat/onset extraction
    y_harm, y_perc = librosa.effects.hpss(y)

    # STFT & 3-band energies (sub/bass <250Hz, mid 250-2500Hz, high >2500Hz)
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop_length))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    sub_mask = freqs < 250
    mid_mask = (freqs >= 250) & (freqs < 2500)
    high_mask = freqs >= 2500

    sub_raw = np.sqrt(np.mean(S[sub_mask, :] ** 2, axis=0))
    mid_raw = np.sqrt(np.mean(S[mid_mask, :] ** 2, axis=0))
    high_raw = np.sqrt(np.mean(S[high_mask, :] ** 2, axis=0))
    rms_raw = librosa.feature.rms(S=S)[0]

    onset_env = librosa.onset.onset_strength(y=y_perc, sr=sr, hop_length=hop_length)
    onset_env_full = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop_length)

    sub_norm = normalize_arr(sub_raw)
    mid_norm = normalize_arr(mid_raw)
    high_norm = normalize_arr(high_raw)
    rms_norm = normalize_arr(rms_raw)
    flux_norm = normalize_arr(onset_env_full)

    frame_times = librosa.frames_to_time(np.arange(len(rms_norm)), sr=sr, hop_length=hop_length)

    # Tempo & beats
    tempo_est, beat_frames = librosa.beat.beat_track(
        onset_envelope=onset_env, sr=sr, hop_length=hop_length, trim=False
    )
    bpm = float(np.atleast_1d(tempo_est)[0])
    # Keep BPM in comfortable rhythm-game range [80, 185]
    while bpm < 78 and bpm > 0:
        bpm *= 2.0
    while bpm > 190:
        bpm /= 2.0
    if bpm <= 0:
        bpm = 120.0

    beat_times = librosa.frames_to_time(beat_frames, sr=sr, hop_length=hop_length)
    if len(beat_times) < 8:
        step = 60.0 / bpm
        beat_times = np.arange(0.5, duration - 0.5, step)

    beat_interval = float(np.median(np.diff(beat_times))) if len(beat_times) > 1 else 60.0 / bpm
    refined_bpm = 60.0 / beat_interval if beat_interval > 0 else bpm

    # Determine downbeat offset (0..3) by finding highest average sub-bass beat index
    beat_sub_scores = [0.0, 0.0, 0.0, 0.0]
    for idx, bt in enumerate(beat_times):
        f_idx = int(np.argmin(np.abs(frame_times - bt)))
        beat_sub_scores[idx % 4] += float(sub_norm[f_idx] + 0.5 * flux_norm[f_idx])
    downbeat_phase = int(np.argmax(beat_sub_scores))

    beats = []
    for idx, bt in enumerate(beat_times):
        f_idx = int(np.argmin(np.abs(frame_times - bt)))
        bar = (idx - downbeat_phase) // 4
        beat_in_bar = (idx - downbeat_phase) % 4
        strength = float(0.45 * sub_norm[f_idx] + 0.35 * flux_norm[f_idx] + 0.2 * rms_norm[f_idx])
        beats.append({
            "t": round(float(bt), 4),
            "bar": int(max(0, bar)),
            "beatInBar": int(beat_in_bar),
            "strength": round(strength, 3),
        })

    # Build 1/2-beat (eighth-note) grid for quantization
    grid_times = []
    for i in range(len(beat_times) - 1):
        t0, t1 = float(beat_times[i]), float(beat_times[i + 1])
        grid_times.append(t0)
        grid_times.append(0.5 * (t0 + t1))
    if len(beat_times) > 0:
        grid_times.append(float(beat_times[-1]))
    grid_times = np.array(grid_times, dtype=np.float64)

    # Onset detection (percussive + melodic peaks)
    onset_frames = librosa.onset.onset_detect(
        onset_envelope=onset_env_full,
        sr=sr,
        hop_length=hop_length,
        backtrack=False,
        delta=0.06,
        wait=max(2, int(0.08 * sr / hop_length)),
    )
    onset_times = librosa.frames_to_time(onset_frames, sr=sr, hop_length=hop_length)

    onsets = []
    for ot in onset_times:
        if ot < 1.2 or ot > duration - 1.0:
            continue
        f_idx = int(np.argmin(np.abs(frame_times - ot)))
        s_v = float(sub_norm[f_idx])
        m_v = float(mid_norm[f_idx])
        h_v = float(high_norm[f_idx])
        fl_v = float(flux_norm[f_idx])
        strength = float(0.4 * fl_v + 0.25 * s_v + 0.2 * m_v + 0.15 * h_v)
        if s_v >= m_v and s_v >= h_v:
            band = "sub"
        elif m_v >= h_v:
            band = "mid"
        else:
            band = "high"

        nearest_idx = int(np.argmin(np.abs(grid_times - ot)))
        nearest_t = float(grid_times[nearest_idx])
        dist_ms = abs(ot - nearest_t) * 1000.0
        # Snap to nearest 1/2 beat if close enough, otherwise keep true onset time
        snapped_t = nearest_t if dist_ms <= 45.0 else float(ot)

        onsets.append({
            "t": round(float(ot), 4),
            "snappedT": round(float(snapped_t), 4),
            "gridDistMs": round(float(dist_ms), 1),
            "strength": round(strength, 3),
            "band": band,
            "sub": round(s_v, 3),
            "mid": round(m_v, 3),
            "high": round(h_v, 3),
        })

    # 10 Hz energy curve for lightweight browser reactivity + section detection
    curve_dt = 0.1
    n_curve = int(math.ceil(duration / curve_dt))
    curve_t = np.arange(n_curve) * curve_dt
    energy_sub = np.interp(curve_t, frame_times, sub_norm)
    energy_mid = np.interp(curve_t, frame_times, mid_norm)
    energy_high = np.interp(curve_t, frame_times, high_norm)
    energy_rms = np.interp(curve_t, frame_times, rms_norm)
    energy_flux = np.interp(curve_t, frame_times, flux_norm)

    # Musical section segmentation (~6-8 sections aligned to bars)
    bar_starts = [b["t"] for b in beats if b["beatInBar"] == 0]
    if len(bar_starts) < 6:
        bar_starts = list(np.linspace(0.0, duration, 8))
    # Group every 4 bars (or 8 bars for longer tracks) into structural sections
    bars_per_sec = 4 if len(bar_starts) <= 36 else 8
    sec_bounds = [0.0]
    for i in range(bars_per_sec, len(bar_starts), bars_per_sec):
        if bar_starts[i] - sec_bounds[-1] >= 6.0 and duration - bar_starts[i] >= 5.0:
            sec_bounds.append(float(bar_starts[i]))
    sec_bounds.append(duration)

    raw_sections = []
    for i in range(len(sec_bounds) - 1):
        s0, s1 = sec_bounds[i], sec_bounds[i + 1]
        mask = (curve_t >= s0) & (curve_t < s1)
        if not np.any(mask):
            continue
        avg_e = float(np.mean(energy_rms[mask]))
        peak_e = float(np.max(energy_rms[mask]))
        sub_e = float(np.mean(energy_sub[mask]))
        mid_e = float(np.mean(energy_mid[mask]))
        high_e = float(np.mean(energy_high[mask]))
        dom = "sub" if (sub_e >= mid_e and sub_e >= high_e) else ("mid" if mid_e >= high_e else "high")
        raw_sections.append({
            "id": i,
            "start": round(s0, 3),
            "end": round(s1, 3),
            "avgEnergy": round(avg_e, 3),
            "peakEnergy": round(peak_e, 3),
            "subEnergy": round(sub_e, 3),
            "dominantBand": dom,
        })

    # Label sections musically (intro, verse, build, drop, bridge, outro)
    energies = [s["avgEnergy"] for s in raw_sections]
    e_hi = float(np.percentile(energies, 68)) if energies else 0.65
    e_lo = float(np.percentile(energies, 32)) if energies else 0.35

    sections = []
    for idx, sec in enumerate(raw_sections):
        if idx == 0 and sec["avgEnergy"] < e_hi:
            label = "intro"
        elif idx == len(raw_sections) - 1 and sec["avgEnergy"] < e_hi:
            label = "outro"
        elif sec["avgEnergy"] >= e_hi:
            label = "drop"
        elif idx + 1 < len(raw_sections) and raw_sections[idx + 1]["avgEnergy"] >= e_hi and sec["avgEnergy"] >= e_lo:
            label = "build"
        elif sec["avgEnergy"] <= e_lo:
            label = "bridge"
        else:
            label = "verse"
        sec["label"] = label
        sections.append(sec)

    # Guarantee at least one drop section (pick highest energy non-intro/outro section)
    if not any(s["label"] == "drop" for s in sections) and len(sections) >= 3:
        best_mid = max(sections[1:-1], key=lambda s: s["avgEnergy"])
        best_mid["label"] = "drop"

    # Extract drop timestamps (transitions into drop sections or sharp energy rises)
    drops = []
    for idx, sec in enumerate(sections):
        if sec["label"] == "drop":
            prev_is_drop = idx > 0 and sections[idx - 1]["label"] == "drop"
            if not prev_is_drop:
                drops.append({
                    "t": sec["start"],
                    "intensity": round(float(sec["peakEnergy"]), 3),
                    "preBuildStart": round(max(0.0, sec["start"] - 4 * beat_interval), 3),
                })

    key_est = estimate_key(y_harm, sr)

    result = {
        "schemaVersion": "1.0.0",
        "meta": {
            "sourceFile": os.path.basename(target_audio),
            "duration": round(duration, 3),
            "bpm": round(float(refined_bpm), 2),
            "beatInterval": round(float(beat_interval), 4),
            "key": key_est,
            "energyMean": round(float(np.mean(energy_rms)), 3),
            "energyPeak": round(float(np.max(energy_rms)), 3),
            "beatCount": len(beats),
            "onsetCount": len(onsets),
        },
        "sections": sections,
        "drops": drops,
        "beats": beats,
        "onsets": onsets,
        "energyCurve": {
            "dt": curve_dt,
            "sub": [round(float(x), 3) for x in energy_sub],
            "mid": [round(float(x), 3) for x in energy_mid],
            "high": [round(float(x), 3) for x in energy_high],
            "rms": [round(float(x), 3) for x in energy_rms],
            "flux": [round(float(x), 3) for x in energy_flux],
        },
    }

    os.makedirs(os.path.dirname(os.path.abspath(out_json_path)), exist_ok=True)
    with open(out_json_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)

    print(
        f"[analyze_audio] OK: {os.path.basename(target_audio)} | "
        f"dur={duration:.1f}s | BPM={refined_bpm:.1f} | key={key_est} | "
        f"beats={len(beats)} | onsets={len(onsets)} | drops={len(drops)}"
    )


def main():
    parser = argparse.ArgumentParser(description="Beat-Anything librosa audio analyzer")
    parser.add_argument("input_audio", help="Path to MP3/WAV/OGG audio file")
    parser.add_argument("-o", "--output", required=True, help="Output analysis.json path")
    parser.add_argument("--max-duration", type=float, default=None, help="Trim long tracks to N seconds with fade-out")
    parser.add_argument("--out-audio", default=None, help="Optional destination path for copied/trimmed audio")
    args = parser.parse_args()
    analyze_track(args.input_audio, args.output, args.max_duration, args.out_audio)


if __name__ == "__main__":
    main()
