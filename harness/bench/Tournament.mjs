import fs from 'node:fs';
import path from 'node:path';
import { ARENAS, BeatDuelEnv } from './DuelEngine.mjs';
import {
  AggroRushAgent,
  ExpectimaxAdaptiveAgent,
  GreedyTapAgent,
  QLearningDuelAgent,
  RandomAgent,
  TurtleParryAgent,
  createAgentRoster,
} from './Agents.mjs';

export function loadArenaAnalyses(rootDir) {
  const map = {};
  for (const arena of ARENAS) {
    const p = path.join(rootDir, 'tracks', arena.trackId, 'analysis.json');
    map[arena.id] = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
  }
  return map;
}

export function trainQLearningDuelist(analysesMap, episodesPerArena = 45) {
  const learner = new QLearningDuelAgent();
  const opponents = [new RandomAgent(), new GreedyTapAgent(), new AggroRushAgent(), new TurtleParryAgent(), new ExpectimaxAdaptiveAgent()];
  let seed = 1001;
  for (const arena of ARENAS) {
    const env = new BeatDuelEnv(arena.id, analysesMap[arena.id], { seed });
    for (let ep = 0; ep < episodesPerArena; ep++) {
      learner.epsilon = Math.max(0.04, 0.38 * (1 - ep / episodesPerArena));
      const opp = opponents[ep % opponents.length];
      learner.reset(seed + ep);
      opp.reset(seed + ep * 7 + 3);
      let [obs0, obs1] = env.reset(seed + ep * 13);
      while (!env.done) {
        const a0 = learner.act(obs0);
        const a1 = opp.act(obs1);
        const res = env.step(a0, a1);
        learner.learn(res.rewards[0], res.obs[0], res.done);
        opp.observeResult(res.event, 1);
        [obs0, obs1] = res.obs;
      }
    }
    seed += 500;
  }
  learner.epsilon = 0.0;
  return learner.q;
}

export function playHeadToHead(arenaId, analysis, agentA, agentB, seed = 42) {
  const env = new BeatDuelEnv(arenaId, analysis, { seed });
  agentA.reset(seed * 3 + 1);
  agentB.reset(seed * 3 + 2);
  let [obs0, obs1] = env.reset(seed);
  while (!env.done) {
    const a0 = agentA.act(obs0);
    const a1 = agentB.act(obs1);
    const res = env.step(a0, a1);
    agentA.observeResult(res.event, 0);
    agentB.observeResult(res.event, 1);
    [obs0, obs1] = res.obs;
  }
  return env.getSummary();
}

export function runBeatBenchTournament(rootDir, { matchesPerPair = 8, trainEpisodes = 50 } = {}) {
  const analyses = loadArenaAnalyses(rootDir);
  const qTable = trainQLearningDuelist(analyses, trainEpisodes);
  const roster = createAgentRoster(qTable);
  const n = roster.length;

  const elo = Object.fromEntries(roster.map((a) => [a.id, 1200]));
  const stats = Object.fromEntries(
    roster.map((a) => [a.id, { id: a.id, name: a.name, nameZh: a.nameZh, tier: a.tier, styleDesc: a.styleDesc, wins: 0, losses: 0, draws: 0, games: 0, parries: 0, feints: 0, bursts: 0 }])
  );
  const matrix = {};
  for (const a of roster) {
    matrix[a.id] = {};
    for (const b of roster) matrix[a.id][b.id] = { wins: 0, games: 0, winRate: null };
  }
  const perArena = {};

  let seedCounter = 2026;
  for (const arena of ARENAS) {
    const arenaWins = Object.fromEntries(roster.map((a) => [a.id, { wins: 0, games: 0 }]));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let m = 0; m < matchesPerPair; m++) {
          // Alternate P1/P2 seats for zero first-player bias
          const swap = m % 2 === 1;
          const pA = swap ? roster[j] : roster[i];
          const pB = swap ? roster[i] : roster[j];
          const sum = playHeadToHead(arena.id, analyses[arena.id], pA, pB, seedCounter++);

          const sA = sum.winner === 0 ? 1 : sum.winner === 1 ? 0 : 0.5;
          const sB = 1 - sA;

          const eA = 1 / (1 + Math.pow(10, (elo[pB.id] - elo[pA.id]) / 400));
          const k = 24;
          elo[pA.id] += k * (sA - eA);
          elo[pB.id] += k * (sB - (1 - eA));

          stats[pA.id].games++;
          stats[pB.id].games++;
          stats[pA.id].parries += sum.parries[0];
          stats[pB.id].parries += sum.parries[1];
          stats[pA.id].feints += sum.feints[0];
          stats[pB.id].feints += sum.feints[1];
          stats[pA.id].bursts += sum.bursts[0];
          stats[pB.id].bursts += sum.bursts[1];

          arenaWins[pA.id].games++;
          arenaWins[pB.id].games++;
          matrix[pA.id][pB.id].games++;
          matrix[pB.id][pA.id].games++;

          if (sA === 1) {
            stats[pA.id].wins++;
            stats[pB.id].losses++;
            arenaWins[pA.id].wins++;
            matrix[pA.id][pB.id].wins++;
          } else if (sB === 1) {
            stats[pB.id].wins++;
            stats[pA.id].losses++;
            arenaWins[pB.id].wins++;
            matrix[pB.id][pA.id].wins++;
          } else {
            stats[pA.id].draws++;
            stats[pB.id].draws++;
            arenaWins[pA.id].wins += 0.5;
            arenaWins[pB.id].wins += 0.5;
            matrix[pA.id][pB.id].wins += 0.5;
            matrix[pB.id][pA.id].wins += 0.5;
          }
        }
      }
    }
    perArena[arena.id] = {
      id: arena.id,
      title: arena.title,
      titleZh: arena.titleZh,
      trackId: arena.trackId,
      mechanic: arena.mechanic,
      mechanicZh: arena.mechanicZh,
      tagline: arena.tagline,
      taglineZh: arena.taglineZh,
      winRates: Object.fromEntries(
        Object.entries(arenaWins).map(([id, v]) => [id, Number(((v.wins / Math.max(1, v.games)) * 100).toFixed(1))])
      ),
    };
  }

  // Order-independent iterative Bradley-Terry Elo across full head-to-head matrix
  const bt = Object.fromEntries(roster.map((a) => [a.id, 1.0]));
  for (let iter = 0; iter < 80; iter++) {
    for (const a of roster) {
      let wSum = 0.5;
      let denom = 0;
      for (const b of roster) {
        if (a.id === b.id) continue;
        const cell = matrix[a.id][b.id];
        if (!cell.games) continue;
        wSum += cell.wins;
        denom += cell.games / (bt[a.id] + bt[b.id]);
      }
      if (denom > 0) bt[a.id] = wSum / denom;
    }
    const geo = Math.pow(roster.reduce((p, a) => p * bt[a.id], 1), 1 / roster.length);
    for (const a of roster) bt[a.id] /= geo;
  }
  for (const a of roster) {
    elo[a.id] = 1200 + 400 * Math.log10(bt[a.id]);
  }

  for (const a of roster) {
    for (const b of roster) {
      if (a.id !== b.id && matrix[a.id][b.id].games > 0) {
        matrix[a.id][b.id].winRate = Number(((matrix[a.id][b.id].wins / matrix[a.id][b.id].games) * 100).toFixed(1));
      }
    }
  }

  const leaderboard = roster
    .map((a) => {
      const s = stats[a.id];
      const wr = Number((((s.wins + 0.5 * s.draws) / Math.max(1, s.games)) * 100).toFixed(1));
      return {
        ...s,
        elo: Math.round(elo[a.id]),
        winRate: wr,
      };
    })
    .sort((x, y) => y.elo - x.elo);

  const topWr = leaderboard[0]?.winRate ?? 0;
  const botWr = leaderboard[leaderboard.length - 1]?.winRate ?? 0;
  const nonSaturated = topWr < 96 && topWr - botWr >= 35;

  const qSerialized = {};
  for (const [k, arr] of qTable.entries()) {
    qSerialized[k] = Array.from(arr, (v) => Number(v.toFixed(3)));
  }

  return {
    schemaVersion: '2.2.0',
    generatedAt: new Date().toISOString(),
    matchesPerPairPerArena: matchesPerPair,
    totalMatches: (n * (n - 1) / 2) * matchesPerPair * ARENAS.length,
    nonSaturated,
    eloSpread: leaderboard[0].elo - leaderboard[leaderboard.length - 1].elo,
    arenas: ARENAS.map((a) => perArena[a.id]),
    leaderboard,
    matrix,
    qTableSnapshot: qSerialized,
  };
}
