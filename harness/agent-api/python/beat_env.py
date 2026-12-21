"""
Beat-Anything Python Environment API (Gymnasium-compatible).
Supports standard gymnasium.Env when gymnasium is installed, with a zero-dependency NumPy fallback.
"""

import json
import numpy as np

try:
    import gymnasium as gym
    from gymnasium import spaces
    HAS_GYMNASIUM = True
    _BaseEnv = gym.Env
except ImportError:
    HAS_GYMNASIUM = False
    _BaseEnv = object
    spaces = None

WINDOWS = {
    "PERFECT": 0.052,
    "GREAT": 0.098,
    "GOOD": 0.148,
    "MISS": 0.175,
}


class BeatEnv(_BaseEnv):
    """Gymnasium-compatible rhythm environment: obs = 4-lane time-to-next-note vector, action = 0..15 bitmask."""

    metadata = {"render_modes": ["ansi"]}

    def __init__(self, chart_path, difficulty="normal", dt=0.02, start_time=0.0, end_time=None, render_mode=None):
        super().__init__()
        with open(chart_path, "r", encoding="utf-8") as f:
            chart = json.load(f)
        raw = chart.get("difficulties", {}).get(difficulty) or chart.get("notes", [])
        self.raw_notes = sorted(raw, key=lambda n: (n["t"], n["lane"]))
        self.dt = float(dt)
        self.start_time = float(start_time)
        self.end_time = float(end_time if end_time is not None else chart.get("duration", 60.0))
        self.render_mode = render_mode
        self.action_space_n = 16
        self.obs_dim = 4
        if HAS_GYMNASIUM:
            self.action_space = spaces.Discrete(16)
            self.observation_space = spaces.Box(low=-0.25, high=2.5, shape=(4,), dtype=np.float32)
        self.reset()

    def reset(self, *, seed=42, options=None):
        if HAS_GYMNASIUM:
            super().reset(seed=seed)
        self.rng = np.random.default_rng(seed)
        self.t = self.start_time
        self.done = False
        self.score = 0
        self.combo = 0
        self.max_combo = 0
        self.false_presses = 0
        self.counts = {"PERFECT": 0, "GREAT": 0, "GOOD": 0, "MISS": 0}
        self.notes = [
            {"t": float(n["t"]), "lane": int(n["lane"]), "hit": False, "missed": False}
            for n in self.raw_notes
            if self.start_time <= float(n["t"]) <= self.end_time
        ]
        return self._observe(), {}

    def _observe(self):
        obs = np.full(4, 2.0, dtype=np.float32)
        for n in self.notes:
            if n["hit"] or n["missed"]:
                continue
            d = n["t"] - self.t
            if d > 1.2:
                break
            if d >= -WINDOWS["MISS"] and d < obs[n["lane"]]:
                obs[n["lane"]] = d
        return obs

    def step(self, action_mask):
        reward = 0.0
        for lane in range(4):
            if not (int(action_mask) & (1 << lane)):
                continue
            best = None
            best_abs = 1e9
            for n in self.notes:
                if n["lane"] != lane or n["hit"] or n["missed"]:
                    continue
                d = n["t"] - self.t
                ad = abs(d)
                if ad <= WINDOWS["MISS"] and ad < best_abs:
                    best = n
                    best_abs = ad
                if d > WINDOWS["MISS"]:
                    break
            if best is None:
                self.false_presses += 1
                reward -= 0.15
            elif best_abs <= WINDOWS["PERFECT"]:
                best["hit"] = True
                self.counts["PERFECT"] += 1
                self.combo += 1
                self.max_combo = max(self.max_combo, self.combo)
                self.score += 1000
                reward += 1.0
            elif best_abs <= WINDOWS["GREAT"]:
                best["hit"] = True
                self.counts["GREAT"] += 1
                self.combo += 1
                self.max_combo = max(self.max_combo, self.combo)
                self.score += 700
                reward += 0.7
            elif best_abs <= WINDOWS["GOOD"]:
                best["hit"] = True
                self.counts["GOOD"] += 1
                self.combo += 1
                self.max_combo = max(self.max_combo, self.combo)
                self.score += 400
                reward += 0.4
            else:
                best["missed"] = True
                self.counts["MISS"] += 1
                self.combo = 0
                reward -= 0.8

        self.t += self.dt
        for n in self.notes:
            if not n["hit"] and not n["missed"] and (n["t"] - self.t) < -WINDOWS["MISS"]:
                n["missed"] = True
                self.counts["MISS"] += 1
                self.combo = 0
                reward -= 0.8

        terminated = self.t >= self.end_time + 0.3
        self.done = terminated
        return self._observe(), reward, terminated, False, self.get_metrics()

    def render(self):
        obs = self._observe()
        bars = ["#" if abs(v) <= 0.09 else ("." if v < 0.5 else " ") for v in obs]
        return f"t={self.t:5.2f}s | [{''.join(bars)}] | score={self.score} combo={self.combo}"

    def close(self):
        pass

    def get_metrics(self):
        tot = sum(self.counts.values())
        denom = tot + 0.5 * self.false_presses
        acc = 100.0 if denom == 0 else (
            (self.counts["PERFECT"] + 0.72 * self.counts["GREAT"] + 0.42 * self.counts["GOOD"]) / denom
        ) * 100.0
        return {
            "score": self.score,
            "accuracy": round(acc, 2),
            "maxCombo": self.max_combo,
            "counts": dict(self.counts),
            "falsePresses": self.false_presses,
            "totalNotes": len(self.notes),
            "gymnasium": HAS_GYMNASIUM,
        }
