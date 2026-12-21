"""
BeatBench Python Multi-Agent Competitive Rhythm-Duel Environment (Gymnasium-compatible).
Unlike single-player timing (where greedy policies saturate at 100%), BeatDuelEnv pits two agents
head-to-head on live musical beats with Garbage Waves, Counter-Parries, Feint Guard-Breaks,
Fog of War, and Sudden Death Overclock.
"""

import argparse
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

ACTION_COSTS = (0, 30, 15, 25, 0, 65)
ARENA_CONFIGS = {
    "tempo-clash": {"max_hp": 140, "max_beats": 72, "slip": 0.085, "fog": 0.2, "feint": 1.0, "sd": 54, "scarce": False},
    "polyrhythm-siege": {"max_hp": 155, "max_beats": 76, "slip": 0.06, "fog": 0.15, "feint": 1.05, "sd": 58, "scarce": False},
    "stealth-jam": {"max_hp": 135, "max_beats": 68, "slip": 0.065, "fog": 1.0, "feint": 1.38, "sd": 50, "scarce": False},
    "eclipse-auction": {"max_hp": 145, "max_beats": 72, "slip": 0.07, "fog": 0.35, "feint": 1.15, "sd": 42, "scarce": True},
}


class BeatDuelEnv(_BaseEnv):
    """2-player simultaneous competitive rhythm-strategy environment (action in 0..5)."""

    def __init__(self, arena_id="tempo-clash", analysis_path=None, seed=42):
        super().__init__()
        self.arena_id = arena_id if arena_id in ARENA_CONFIGS else "tempo-clash"
        self.cfg = ARENA_CONFIGS[self.arena_id]
        self.drops = set()
        if analysis_path:
            with open(analysis_path, "r", encoding="utf-8") as f:
                an = json.load(f)
            secs = an.get("sections", [])
            beats = an.get("beats", [])[: self.cfg["max_beats"]]
            for i, b in enumerate(beats):
                if any(s.get("label") == "drop" and s["start"] <= b["t"] < s["end"] for s in secs):
                    self.drops.add(i)
        else:
            self.drops = set(range(24, 48))

        if HAS_GYMNASIUM:
            self.action_space = spaces.Discrete(6)
            self.observation_space = spaces.Box(low=-1.0, high=2.0, shape=(14,), dtype=np.float32)
        self.reset(seed=seed)

    def _new_fighter(self):
        return {
            "hp": self.cfg["max_hp"],
            "energy": 35,
            "combo": 0,
            "pressure": 0,
            "parry_cd": 0,
            "guard_broken": 0,
            "risk": 1.0,
            "fog": 0,
            "last": -1,
            "dmg_dealt": 0,
        }

    def reset(self, *, seed=42, options=None):
        if HAS_GYMNASIUM:
            super().reset(seed=seed)
        self.rng = np.random.default_rng(seed)
        self.turn = 0
        self.done = False
        self.winner = None
        self.f = [self._new_fighter(), self._new_fighter()]
        return (self._obs(0), self._obs(1)), {}

    def legal_actions(self, side):
        me = self.f[side]
        L = [0, 4]
        if me["energy"] >= 30:
            L.append(1)
        if me["energy"] >= 15 and me["parry_cd"] == 0 and me["guard_broken"] == 0:
            L.append(2)
        if me["energy"] >= 25:
            L.append(3)
        if me["energy"] >= 65:
            L.append(5)
        return L

    def _obs(self, side):
        me, op = self.f[side], self.f[1 - side]
        fogged = self.cfg["fog"] >= 0.7 and op["fog"] > 0
        op_en = np.clip(op["energy"] + (self.rng.uniform(-14, 14) if fogged else 0.0), 0, 100)
        return np.array([
            me["hp"] / self.cfg["max_hp"],
            me["energy"] / 100.0,
            min(1.0, me["pressure"] / 5.0),
            1.0 if me["parry_cd"] == 0 and me["guard_broken"] == 0 else 0.0,
            me["risk"] / 4.0,
            op["hp"] / self.cfg["max_hp"],
            op_en / 100.0,
            min(1.0, op["pressure"] / 5.0),
            -1.0 if fogged else (1.0 if op["parry_cd"] > 0 else 0.0),
            1.0 if self.turn in self.drops else 0.0,
            1.0 if self.turn >= self.cfg["sd"] else 0.0,
            self.turn / max(1, self.cfg["max_beats"]),
            -1.0 if fogged else (op["last"] / 5.0),
            1.0 if me["guard_broken"] > 0 else 0.0,
        ], dtype=np.float32)

    def step(self, a0, a1):
        if self.done:
            return (self._obs(0), self._obs(1)), (0.0, 0.0), True, False, {"winner": self.winner}
        acts = [a0 if a0 in self.legal_actions(0) else 0, a1 if a1 in self.legal_actions(1) else 0]
        prev = [self.f[0]["hp"], self.f[1]["hp"]]
        is_drop = self.turn in self.drops
        sd = 1.0 + max(0, self.turn - self.cfg["sd"]) * 0.085
        drop_m = 1.32 if is_drop else 1.0
        en_s = 0.78 if self.cfg["scarce"] else 1.0

        slipped = [False, False]
        for s in (0, 1):
            a = acts[s]
            self.f[s]["energy"] = max(0, self.f[s]["energy"] - ACTION_COSTS[a])
            sc = 0.25 if a == 2 else (0.5 if a == 4 else 1.0)
            p = min(0.38, max(0.0, (0.01 + self.f[s]["pressure"] * self.cfg["slip"] + (0.025 if is_drop else 0.0)) * sc))
            if self.rng.random() < p:
                slipped[s] = True

        dmg = [0, 0]
        for s in (0, 1):
            o = 1 - s
            a, oa = acts[s], acts[o]
            mult = drop_m * sd * (0.95 + 0.05 * min(6, self.f[s]["combo"]))
            if slipped[s]:
                self.f[s]["combo"] = 0
                self.f[s]["pressure"] = max(0, self.f[s]["pressure"] - 1)
                continue
            if a == 0:
                self.f[s]["energy"] = min(100, self.f[s]["energy"] + int(round(20 * en_s)))
                self.f[s]["combo"] += 1
                self.f[s]["pressure"] = max(0, self.f[s]["pressure"] - 1)
                dmg[o] += int(round(3.8 * mult))
            elif a == 1:
                if oa == 2 and not slipped[o]:
                    dmg[s] += int(round(22 * sd * drop_m))
                    self.f[o]["energy"] = min(100, self.f[o]["energy"] + 24)
                    self.f[s]["combo"] = 0
                else:
                    base = 15 if oa == 0 else (18 if oa == 3 else (22 if oa == 4 else 13))
                    dmg[o] += int(round(base * mult))
                    if oa == 0:
                        self.f[o]["energy"] = max(0, self.f[o]["energy"] - 10)
                    self.f[o]["pressure"] = min(5, self.f[o]["pressure"] + 2)
                    self.f[s]["fog"] = min(3, self.f[s]["fog"] + 2)
                    self.f[s]["combo"] += 1
            elif a == 2:
                self.f[s]["parry_cd"] = 2
            elif a == 3:
                if oa == 2 and not slipped[o]:
                    dmg[o] += int(round(28 * self.cfg["feint"] * mult))
                    self.f[o]["guard_broken"] = 2
                    self.f[o]["combo"] = 0
                    self.f[s]["energy"] = min(100, self.f[s]["energy"] + 18)
                    self.f[s]["combo"] += 2
                elif oa == 1 and not slipped[o]:
                    self.f[s]["combo"] = 0
                else:
                    dmg[o] += int(round(10 * self.cfg["feint"] * mult))
                    self.f[s]["fog"] = min(3, self.f[s]["fog"] + 2)
                    self.f[s]["combo"] += 1
            elif a == 4:
                self.f[s]["energy"] = min(100, self.f[s]["energy"] + int(round(42 * en_s)))
                self.f[s]["risk"] = min(4.0, self.f[s]["risk"] + 0.55)
                self.f[s]["combo"] += 1
            elif a == 5:
                if oa == 2 and not slipped[o]:
                    dmg[s] += int(round(34 * sd * drop_m))
                    self.f[o]["energy"] = min(100, self.f[o]["energy"] + 30)
                    self.f[s]["combo"] = 0
                    self.f[s]["risk"] = 1.0
                else:
                    dmg[o] += int(round(25 * mult * min(2.2, 0.75 + self.f[s]["risk"] * 0.45)))
                    self.f[s]["risk"] = 1.0
                    self.f[s]["combo"] += 2

        for s in (0, 1):
            m = (1.6 if acts[s] == 4 else 1.0) * (1.35 if self.f[s]["guard_broken"] > 0 else 1.0)
            d = int(round(dmg[s] * m))
            self.f[s]["hp"] = max(0, self.f[s]["hp"] - d)
            self.f[1 - s]["dmg_dealt"] += d
            if acts[s] != 2 and self.f[s]["parry_cd"] > 0:
                self.f[s]["parry_cd"] -= 1
            if self.f[s]["guard_broken"] > 0 and not (acts[1 - s] == 3 and acts[s] == 2):
                self.f[s]["guard_broken"] -= 1
            if self.f[s]["fog"] > 0 and acts[s] not in (1, 3):
                self.f[s]["fog"] -= 1
            if self.f[s]["pressure"] > 0 and (self.turn % 4 == 3):
                self.f[s]["pressure"] = max(0, self.f[s]["pressure"] - 1)
            self.f[s]["energy"] = min(100, self.f[s]["energy"] + int(round(6 * en_s)))
            self.f[s]["last"] = acts[s]

        self.turn += 1
        if self.f[0]["hp"] <= 0 or self.f[1]["hp"] <= 0 or self.turn >= self.cfg["max_beats"]:
            self.done = True
            if self.f[0]["hp"] > self.f[1]["hp"]:
                self.winner = 0
            elif self.f[1]["hp"] > self.f[0]["hp"]:
                self.winner = 1
            else:
                self.winner = 0 if self.f[0]["dmg_dealt"] > self.f[1]["dmg_dealt"] else (1 if self.f[1]["dmg_dealt"] > self.f[0]["dmg_dealt"] else -1)

        r0 = ((prev[1] - self.f[1]["hp"]) - (prev[0] - self.f[0]["hp"])) / 20.0
        if self.done:
            r0 += 3.0 if self.winner == 0 else (-3.0 if self.winner == 1 else 0.0)
        return (self._obs(0), self._obs(1)), (r0, -r0), self.done, False, {"winner": self.winner, "hp": [self.f[0]["hp"], self.f[1]["hp"]]}


def greedy_bot(obs, legal, rng):
    if 5 in legal and (obs[9] > 0.5 or obs[1] >= 0.8):
        return 5
    return 0


def aggro_bot(obs, legal, rng):
    if 5 in legal and (obs[9] > 0.5 or obs[5] <= 0.3 or obs[1] >= 0.78):
        return 5
    if 1 in legal and obs[7] < 0.8 and rng.random() < 0.75:
        return 1
    return 0


def turtle_bot(obs, legal, rng):
    if 2 in legal and (obs[6] >= 0.6 or (obs[6] >= 0.3 and obs[9] > 0.5)) and rng.random() < 0.68:
        return 2
    if 5 in legal and obs[8] > 0.5:
        return 5
    if 1 in legal and obs[1] >= 0.55 and rng.random() < 0.35:
        return 1
    return 0


def main():
    ap = argparse.ArgumentParser(description="BeatBench Python Multi-Agent Duel Demo")
    ap.add_argument("--arena", default="tempo-clash", choices=list(ARENA_CONFIGS.keys()))
    ap.add_argument("--matches", type=int, default=40)
    args = ap.parse_args()
    bots = {"Greedy-Tap": greedy_bot, "Aggro-Rush": aggro_bot, "Turtle-Parry": turtle_bot}
    env = BeatDuelEnv(args.arena)
    print(f"=== BeatBench Python Duel ({args.arena}, {args.matches} matches/pair, Gymnasium={HAS_GYMNASIUM}) ===")
    names = list(bots.keys())
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a, b = names[i], names[j]
            wa = wb = 0
            for m in range(args.matches):
                rng = np.random.default_rng(100 + m)
                (o0, o1), _ = env.reset(seed=500 + m)
                while not env.done:
                    act0 = bots[a](o0, env.legal_actions(0), rng)
                    act1 = bots[b](o1, env.legal_actions(1), rng)
                    (o0, o1), _, _, _, info = env.step(act0, act1)
                if info["winner"] == 0:
                    wa += 1
                elif info["winner"] == 1:
                    wb += 1
            print(f"  {a:12s} vs {b:12s} -> {wa:2d}-{wb:2d} ({wa / args.matches * 100:5.1f}% vs {wb / args.matches * 100:5.1f}%)")


if __name__ == "__main__":
    main()
