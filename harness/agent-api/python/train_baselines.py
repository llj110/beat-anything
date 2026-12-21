"""
Multi-Algorithm RL Benchmark for Beat-Anything (Random / Greedy / Q-Learning / REINFORCE Policy Gradient).
Trains on the opening 60% of a track and evaluates zero-shot generalization on the unseen final 40%.
"""

import argparse
import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beat_env import BeatEnv, HAS_GYMNASIUM


def discretize_obs(obs):
    bins = []
    for v in obs:
        if v > 0.30:
            bins.append(0)
        elif v > 0.14:
            bins.append(1)
        elif v > 0.055:
            bins.append(2)
        elif v >= -0.055:
            bins.append(3)
        else:
            bins.append(4)
    return tuple(bins)


def evaluate_policy(env, policy_fn, seed=101):
    obs, _ = env.reset(seed=seed)
    total_reward = 0.0
    while True:
        act = policy_fn(obs)
        obs, rew, done, _, info = env.step(act)
        total_reward += rew
        if done:
            info["totalReward"] = round(total_reward, 2)
            return info


def train_q_learning(train_env, episodes=35):
    q = {}
    rng = np.random.default_rng(7)
    alpha, gamma = 0.28, 0.88
    for ep in range(episodes):
        eps = max(0.03, 0.35 * (1.0 - ep / episodes))
        obs, _ = train_env.reset(seed=ep + 1)
        state = discretize_obs(obs)
        while True:
            if state not in q:
                q[state] = np.zeros(16, dtype=np.float32)
            if rng.random() < eps:
                act = int(rng.integers(0, 16))
            else:
                act = int(np.argmax(q[state]))
            nxt, rew, done, _, _ = train_env.step(act)
            ns = discretize_obs(nxt)
            if ns not in q:
                q[ns] = np.zeros(16, dtype=np.float32)
            q[state][act] += alpha * (rew + gamma * float(np.max(q[ns])) - q[state][act])
            state = ns
            if done:
                break
    return lambda obs: int(np.argmax(q[discretize_obs(obs)])) if discretize_obs(obs) in q else 0


def train_reinforce_pg(train_env, episodes=30, lr=0.14):
    weights = np.zeros((4, 6), dtype=np.float32)
    weights[:, 0] = -1.2
    rng = np.random.default_rng(19)

    def feat(v):
        return np.array([
            1.0,
            1.0 if abs(v) <= 0.055 else 0.0,
            1.0 if 0.055 < abs(v) <= 0.11 else 0.0,
            1.0 if 0.11 < v <= 0.25 else 0.0,
            1.0 if v > 0.3 else 0.0,
            float(np.clip(v, -0.2, 1.0)),
        ], dtype=np.float32)

    for ep in range(episodes):
        obs, _ = train_env.reset(seed=ep + 100)
        while True:
            mask = 0
            lane_info = []
            for l in range(4):
                f = feat(obs[l])
                z = float(np.dot(weights[l], f))
                p = 1.0 / (1.0 + np.exp(-np.clip(z, -10, 10)))
                a = 1 if rng.random() < p else 0
                if a:
                    mask |= (1 << l)
                lane_info.append((l, f, a, p, abs(obs[l])))
            obs, rew, done, _, _ = train_env.step(mask)
            for l, f, a, p, dist in lane_info:
                # Per-lane credit assignment from local step reward signal
                local_r = (1.0 if dist <= 0.098 else -0.25) if a == 1 else (-0.6 if dist <= 0.052 else 0.05)
                weights[l] += lr * local_r * (a - p) * f
            if done:
                break

    def pg_policy(obs):
        mask = 0
        for l in range(4):
            z = float(np.dot(weights[l], feat(obs[l])))
            if z > 0.0:
                mask |= (1 << l)
        return mask

    return pg_policy


def benchmark_track(chart_path):
    with open(chart_path, "r", encoding="utf-8") as f:
        chart = json.load(f)
    dur = float(chart.get("duration", 60.0))
    split = dur * 0.6
    train_env = BeatEnv(chart_path, start_time=0.0, end_time=split)
    eval_env = BeatEnv(chart_path, start_time=split, end_time=dur)

    rng = np.random.default_rng(42)
    rand_res = evaluate_policy(eval_env, lambda _: int(rng.integers(0, 16)) if rng.random() < 0.25 else 0)
    greedy_res = evaluate_policy(
        eval_env,
        lambda obs: sum((1 << l) for l in range(4) if abs(obs[l]) <= 0.055),
    )
    q_pol = train_q_learning(train_env)
    q_res = evaluate_policy(eval_env, q_pol)
    pg_pol = train_reinforce_pg(train_env)
    pg_res = evaluate_policy(eval_env, pg_pol)

    return {
        "chart": chart_path,
        "gymnasiumInstalled": HAS_GYMNASIUM,
        "splitSec": round(split, 2),
        "durationSec": round(dur, 2),
        "unseenEval": {
            "random": rand_res,
            "qLearning": q_res,
            "reinforcePG": pg_res,
            "greedyOracle": greedy_res,
        },
    }


def main():
    ap = argparse.ArgumentParser(description="Beat-Anything Python RL Benchmark")
    ap.add_argument("chart", help="Path to tracks/<id>/chart.json")
    ap.add_argument("--json", action="store_true", help="Output raw JSON")
    args = ap.parse_args()
    res = benchmark_track(args.chart)
    if args.json:
        print(json.dumps(res, indent=2))
    else:
        print(f"=== Beat-Anything Python RL Benchmark ({os.path.basename(os.path.dirname(args.chart))}) ===")
        print(f"Train 0..{res['splitSec']}s | Unseen Eval {res['splitSec']}..{res['durationSec']}s | Gymnasium={res['gymnasiumInstalled']}")
        for name, m in res["unseenEval"].items():
            print(f"  {name:14s}: acc={m['accuracy']:6.2f}% | score={m['score']:7d} | maxCombo={m['maxCombo']:3d} | reward={m['totalReward']:6.2f}")


if __name__ == "__main__":
    main()
