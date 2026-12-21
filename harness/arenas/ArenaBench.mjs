import { TankWarsEngine } from './TankWarsEngine.mjs';
import { SoccerEngine } from './SoccerEngine.mjs';
import { GauntletEngine } from './GauntletEngine.mjs';
import {
  COMMANDER_PROFILES,
  decideGauntletAction,
  decideSoccerAction,
  decideTankAction,
} from './Commanders.mjs';

export function simulateTankMatch(idA, idB, { seed = 42, mapIndex = 0, durationSec = 55 } = {}) {
  const eng = new TankWarsEngine({ players: 2, seed, mapIndex, durationSec });
  const dt = 1 / 30;
  while (!eng.done) {
    const a0 = decideTankAction(eng, 0, idA);
    const a1 = decideTankAction(eng, 1, idB);
    eng.step([a0, a1], dt);
  }
  return {
    winner: eng.winnerIdx,
    kills: [eng.tanks[0].kills, eng.tanks[1].kills],
    ricochets: [eng.tanks[0].ricochetHits, eng.tanks[1].ricochetHits],
    dmg: [Math.round(eng.tanks[0].damageDealt), Math.round(eng.tanks[1].damageDealt)],
  };
}

export function simulateSoccerMatch(idA, idB, { seed = 42, mode = '1v1', durationSec = 60 } = {}) {
  const eng = new SoccerEngine({ mode, seed, durationSec });
  const dt = 1 / 30;
  while (!eng.done) {
    const acts = eng.players.map((p, idx) => decideSoccerAction(eng, idx, p.team === 0 ? idA : idB));
    eng.step(acts, dt);
  }
  return { winner: eng.winnerTeam, score: eng.score };
}

export function simulateGauntletRun(profileId, { seed = 42 } = {}) {
  const eng = new GauntletEngine({ seed });
  const dt = 1 / 30;
  while (!eng.done && eng.time < 130) {
    const act = decideGauntletAction(eng, profileId);
    eng.step(act, dt);
  }
  return {
    roomsCleared: eng.maxRoomCleared,
    totalRooms: eng.totalRooms,
    clearedAll: eng.clearedAll,
    deaths: eng.deaths,
  };
}

export function runRealTimeArenaBenchmark({ matchesPerPair = 6, gauntletSeeds = 8 } = {}) {
  const roster = COMMANDER_PROFILES;
  const ids = roster.map((r) => r.id);
  const stats = Object.fromEntries(
    roster.map((r) => [
      r.id,
      {
        id: r.id,
        name: r.name,
        nameZh: r.nameZh,
        badge: r.badge,
        color: r.color,
        desc: r.desc,
        descZh: r.descZh,
        tankWins: 0,
        tankGames: 0,
        soccerWins: 0,
        soccerGames: 0,
        ricochets: 0,
        goals: 0,
        gauntletAvgRooms: 0,
        gauntletClearRate: 0,
        totalWins: 0,
        totalGames: 0,
      },
    ])
  );

  const matrix = {};
  for (const a of ids) {
    matrix[a] = {};
    for (const b of ids) matrix[a][b] = { wins: 0, games: 0, winRate: null };
  }

  let seed = 3100;
  // 1. Tank Wars 1v1 Round Robin
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      for (let m = 0; m < matchesPerPair; m++) {
        const swap = m % 2 === 1;
        const a = swap ? ids[j] : ids[i];
        const b = swap ? ids[i] : ids[j];
        const res = simulateTankMatch(a, b, { seed: seed++, mapIndex: m % 2 });
        stats[a].tankGames++; stats[b].tankGames++;
        stats[a].totalGames++; stats[b].totalGames++;
        stats[a].ricochets += res.ricochets[0];
        stats[b].ricochets += res.ricochets[1];
        matrix[a][b].games++; matrix[b][a].games++;
        if (res.winner === 0) {
          stats[a].tankWins++; stats[a].totalWins++; matrix[a][b].wins++;
        } else if (res.winner === 1) {
          stats[b].tankWins++; stats[b].totalWins++; matrix[b][a].wins++;
        } else {
          stats[a].tankWins += 0.5; stats[b].tankWins += 0.5;
          stats[a].totalWins += 0.5; stats[b].totalWins += 0.5;
          matrix[a][b].wins += 0.5; matrix[b][a].wins += 0.5;
        }
      }
    }
  }

  // 2. Beat Striker Soccer 1v1 + 2v2 Round Robin
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      for (let m = 0; m < matchesPerPair; m++) {
        const swap = m % 2 === 1;
        const a = swap ? ids[j] : ids[i];
        const b = swap ? ids[i] : ids[j];
        const res = simulateSoccerMatch(a, b, { seed: seed++, mode: m % 2 === 0 ? '1v1' : '2v2' });
        stats[a].soccerGames++; stats[b].soccerGames++;
        stats[a].totalGames++; stats[b].totalGames++;
        stats[a].goals += res.score[0];
        stats[b].goals += res.score[1];
        matrix[a][b].games++; matrix[b][a].games++;
        if (res.winner === 0) {
          stats[a].soccerWins++; stats[a].totalWins++; matrix[a][b].wins++;
        } else if (res.winner === 1) {
          stats[b].soccerWins++; stats[b].totalWins++; matrix[b][a].wins++;
        } else {
          stats[a].soccerWins += 0.5; stats[b].soccerWins += 0.5;
          stats[a].totalWins += 0.5; stats[b].totalWins += 0.5;
          matrix[a][b].wins += 0.5; matrix[b][a].wins += 0.5;
        }
      }
    }
  }

  // 3. 10-Room Impossible Gauntlet Benchmark
  for (const id of ids) {
    let roomsSum = 0;
    let clears = 0;
    for (let g = 0; g < gauntletSeeds; g++) {
      const r = simulateGauntletRun(id, { seed: 9000 + g * 37 });
      roomsSum += r.roomsCleared;
      if (r.clearedAll) clears++;
    }
    stats[id].gauntletAvgRooms = Number((roomsSum / gauntletSeeds).toFixed(1));
    stats[id].gauntletClearRate = Number(((clears / gauntletSeeds) * 100).toFixed(1));
  }

  // Bradley-Terry Elo across real-time physics games
  const bt = Object.fromEntries(ids.map((id) => [id, 1.0]));
  for (let iter = 0; iter < 80; iter++) {
    for (const a of ids) {
      let wSum = 0.5;
      let denom = 0;
      for (const b of ids) {
        if (a === b) continue;
        const c = matrix[a][b];
        if (!c.games) continue;
        wSum += c.wins;
        denom += c.games / (bt[a] + bt[b]);
      }
      if (denom > 0) bt[a] = wSum / denom;
    }
    const geo = Math.pow(ids.reduce((p, id) => p * bt[id], 1), 1 / ids.length);
    for (const id of ids) bt[id] /= geo;
  }

  for (const a of ids) {
    for (const b of ids) {
      if (a !== b && matrix[a][b].games > 0) {
        matrix[a][b].winRate = Number(((matrix[a][b].wins / matrix[a][b].games) * 100).toFixed(1));
      }
    }
  }

  const leaderboard = ids
    .map((id) => {
      const s = stats[id];
      return {
        ...s,
        elo: Math.round(1200 + 400 * Math.log10(bt[id])),
        winRate: Number(((s.totalWins / Math.max(1, s.totalGames)) * 100).toFixed(1)),
        tankWinRate: Number(((s.tankWins / Math.max(1, s.tankGames)) * 100).toFixed(1)),
        soccerWinRate: Number(((s.soccerWins / Math.max(1, s.soccerGames)) * 100).toFixed(1)),
      };
    })
    .sort((x, y) => y.elo - x.elo);

  return {
    schemaVersion: '3.0.0',
    generatedAt: new Date().toISOString(),
    totalPhysicsMatches: (ids.length * (ids.length - 1) / 2) * matchesPerPair * 2,
    gauntletRuns: ids.length * gauntletSeeds,
    eloSpread: leaderboard[0].elo - leaderboard[leaderboard.length - 1].elo,
    topGauntletClearRate: Math.max(...leaderboard.map((x) => x.gauntletClearRate)),
    leaderboard,
    matrix,
  };
}
