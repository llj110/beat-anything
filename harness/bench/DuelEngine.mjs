export const ACTIONS = [
  'SYNC_STRIKE',
  'GARBAGE_JAM',
  'COUNTER_PARRY',
  'FEINT_BREAK',
  'OVERCLOCK_CHARGE',
  'DROP_BURST',
];

export const ACTION_META = {
  0: { id: 'SYNC_STRIKE', label: 'Sync Strike', labelZh: '踩拍连击', key: 'A / 1', cost: 0, color: '#4df0ff' },
  1: { id: 'GARBAGE_JAM', label: 'Garbage Jam', labelZh: '干扰冲击', key: 'S / 2', cost: 30, color: '#ff8a3d' },
  2: { id: 'COUNTER_PARRY', label: 'Counter Parry', labelZh: '重拍弹反', key: 'D / 3', cost: 15, color: '#38c97a' },
  3: { id: 'FEINT_BREAK', label: 'Feint Break', labelZh: '虚招破防', key: 'F / 4', cost: 25, color: '#c47dff' },
  4: { id: 'OVERCLOCK_CHARGE', label: 'Overclock', labelZh: '超频蓄能', key: 'W / 5', cost: 0, color: '#f0c24b' },
  5: { id: 'DROP_BURST', label: 'Drop Burst', labelZh: '高潮爆发', key: 'Space / 6', cost: 65, color: '#ff4769' },
};

export const ARENAS = [
  {
    id: 'tempo-clash',
    title: 'Tempo Clash',
    titleZh: '节拍博弈擂台',
    trackId: 'warp-corridor',
    stylePack: 'neon-spatial-3d',
    tagline: 'High-BPM 1v1 rhythm fighting: send syncopated garbage waves, parry lethal bursts, and shatter guards.',
    taglineZh: '高 BPM 1v1 节奏格斗：向对手注入切分干扰波、重拍弹反大招、虚招破防。',
    mechanic: 'Garbage Pressure + Counter-Parry + Guard Break',
    mechanicZh: '干扰叠压 + 重拍弹反 + 破防博弈',
    maxHp: 140,
    maxBeats: 72,
    pressureSlipScale: 0.085,
    fogScale: 0.2,
    feintBonus: 1.0,
    territoryWeight: 0.0,
    suddenDeathBeat: 54,
    palette: { bg: '#090d1b', p1: '#4df0ff', p2: '#ff4f6d', accent: '#ffb648' },
  },
  {
    id: 'polyrhythm-siege',
    title: 'Polyrhythm Siege',
    titleZh: '复节奏攻城战',
    trackId: 'monolith-orbit-3d',
    stylePack: 'obsidian-monolith',
    tagline: 'Asymmetric 1v1 territory siege: contest active Sub/Mid/High frequency zones on every bar to fire citadel turrets.',
    taglineZh: '非对称 1v1 频段攻城：随每小节低/中/高频主频争夺控制权，驱动星环炮台轰击对手。',
    mechanic: '3-Band Territory Control + Polyrhythm Turrets',
    mechanicZh: '三频领地争夺 + 复节奏炮台压制',
    maxHp: 155,
    maxBeats: 76,
    pressureSlipScale: 0.06,
    fogScale: 0.15,
    feintBonus: 1.05,
    territoryWeight: 1.0,
    suddenDeathBeat: 58,
    palette: { bg: '#110f14', p1: '#f0942e', p2: '#e84855', accent: '#ece6db' },
  },
  {
    id: 'stealth-jam',
    title: 'Stealth Jam',
    titleZh: '迷雾截拍对决',
    trackId: 'ink-blade',
    stylePack: 'sumi-ukiyo',
    tagline: 'Imperfect-information 1v1 mind game: conceal energy under ink fog, bait parries, and punish with lethal Feints.',
    taglineZh: '不完全信息 1v1 心理博弈：在水墨迷雾中隐藏能量与冷却，诱骗弹反后以虚招一击破防。',
    mechanic: 'Fog-of-War Concealment + Bait & Lethal Feint',
    mechanicZh: '迷雾信息遮蔽 + 诱骗弹反与致命破防',
    maxHp: 135,
    maxBeats: 68,
    pressureSlipScale: 0.065,
    fogScale: 1.0,
    feintBonus: 1.38,
    territoryWeight: 0.0,
    suddenDeathBeat: 50,
    palette: { bg: '#151412', p1: '#e6dfd3', p2: '#d9483b', accent: '#c99a45' },
  },
  {
    id: 'eclipse-auction',
    title: 'Eclipse Auction',
    titleZh: '日食能量争夺',
    trackId: 'anvil-monolith',
    stylePack: 'obsidian-monolith',
    tagline: 'High-stakes resource economy & Sudden-Death Overclock: gamble multipliers up to x5 before Eclipse ramps lethality.',
    taglineZh: '高压资源博弈与日食骤死：在能量稀缺的节拍中豪赌最高 ×5 倍率，抢占高潮窗口一锤定音。',
    mechanic: 'Scarce Energy Economy + x5 Risk Gamble + Sudden Death',
    mechanicZh: '稀缺能量经济 + ×5 风险倍率 + 日食骤死',
    maxHp: 145,
    maxBeats: 72,
    pressureSlipScale: 0.07,
    fogScale: 0.35,
    feintBonus: 1.15,
    territoryWeight: 0.4,
    suddenDeathBeat: 42,
    scarceEnergy: true,
    palette: { bg: '#0c0b10', p1: '#f5a623', p2: '#e03e52', accent: '#7ce8ff' },
  },
];

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildBeatTimeline(analysis, maxBeats = 72) {
  const beats = (analysis?.beats || []).slice(0, maxBeats);
  const sections = analysis?.sections || [];
  const ec = analysis?.energyCurve || null;
  const out = [];
  for (let i = 0; i < maxBeats; i++) {
    const b = beats[i] || { t: (i + 1) * 0.5, bar: Math.floor(i / 4), beatInBar: (i % 4) + 1, strength: 0.6 };
    const sec = sections.find((s) => b.t >= s.start && b.t < s.end) || { label: i >= maxBeats * 0.45 && i <= maxBeats * 0.75 ? 'drop' : 'verse' };
    let sub = 0.5, mid = 0.5, high = 0.5;
    if (ec?.rms?.length) {
      const idx = Math.min(ec.rms.length - 1, Math.max(0, Math.floor(b.t / (ec.dt || 0.1))));
      sub = ec.sub?.[idx] ?? 0.5;
      mid = ec.mid?.[idx] ?? 0.5;
      high = ec.high?.[idx] ?? 0.5;
    }
    const band = sub >= mid && sub >= high ? 'sub' : mid >= high ? 'mid' : 'high';
    out.push({
      index: i,
      t: b.t,
      bar: b.bar ?? Math.floor(i / 4),
      beatInBar: b.beatInBar ?? ((i % 4) + 1),
      strength: b.strength ?? 0.6,
      isDrop: sec.label === 'drop',
      section: sec.label || 'verse',
      band,
      energy: { sub, mid, high },
    });
  }
  return out;
}

function makeFighter(maxHp) {
  return {
    hp: maxHp,
    maxHp,
    energy: 35,
    combo: 0,
    maxCombo: 0,
    pressure: 0,
    parryCooldown: 0,
    guardBroken: 0,
    riskMult: 1.0,
    fog: 0,
    territory: 0,
    lastAction: -1,
    damageDealt: 0,
    parriesLanded: 0,
    feintsLanded: 0,
    burstsLanded: 0,
    slips: 0,
    actionCounts: [0, 0, 0, 0, 0, 0],
  };
}

export class BeatDuelEnv {
  constructor(arenaId = 'tempo-clash', analysis = null, { seed = 42 } = {}) {
    this.arena = ARENAS.find((a) => a.id === arenaId) || ARENAS[0];
    this.timeline = buildBeatTimeline(analysis, this.arena.maxBeats);
    this.baseSeed = seed;
    this.reset(seed);
  }

  reset(seed = this.baseSeed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.turn = 0;
    this.done = false;
    this.winner = null; // 0 | 1 | -1 (draw)
    this.fighters = [makeFighter(this.arena.maxHp), makeFighter(this.arena.maxHp)];
    this.history = [];
    return this.getObservations();
  }

  getCurrentBeat() {
    return this.timeline[Math.min(this.timeline.length - 1, this.turn)];
  }

  getLegalActions(side) {
    const me = this.fighters[side];
    const legal = [0, 4];
    if (me.energy >= 30) legal.push(1);
    if (me.energy >= 15 && me.parryCooldown === 0 && me.guardBroken === 0) legal.push(2);
    if (me.energy >= 25) legal.push(3);
    if (me.energy >= 65) legal.push(5);
    return legal;
  }

  _sanitizeAction(side, rawAction) {
    const a = Number(rawAction);
    const legal = this.getLegalActions(side);
    return legal.includes(a) ? a : 0;
  }

  getObservation(side) {
    const me = this.fighters[side];
    const opp = this.fighters[1 - side];
    const beat = this.getCurrentBeat();
    const fogged = this.arena.fogScale >= 0.7 && opp.fog > 0;
    const noise = fogged ? (this.rng() - 0.5) * 28 : 0;
    return {
      arenaId: this.arena.id,
      turn: this.turn,
      maxTurns: this.arena.maxBeats,
      progress: Number((this.turn / Math.max(1, this.arena.maxBeats)).toFixed(3)),
      beat,
      suddenDeath: this.turn >= this.arena.suddenDeathBeat,
      me: {
        hp: me.hp,
        maxHp: me.maxHp,
        energy: me.energy,
        combo: me.combo,
        pressure: me.pressure,
        parryCooldown: me.parryCooldown,
        guardBroken: me.guardBroken,
        riskMult: me.riskMult,
        territory: me.territory,
        lastAction: me.lastAction,
      },
      opp: {
        hp: opp.hp,
        maxHp: opp.maxHp,
        energy: Math.max(0, Math.min(100, Math.round(opp.energy + noise))),
        combo: opp.combo,
        pressure: opp.pressure,
        parryCooldown: fogged ? -1 : opp.parryCooldown,
        guardBroken: opp.guardBroken,
        riskMult: opp.riskMult,
        territory: opp.territory,
        lastAction: fogged ? -1 : opp.lastAction,
        fogged,
      },
      legalActions: this.getLegalActions(side),
    };
  }

  getObservations() {
    return [this.getObservation(0), this.getObservation(1)];
  }

  /** Optional human timing quality in [0.4, 1.25] (1.0 default for headless AI agents) */
  step(action0, action1, timingQuality = [1.0, 1.0]) {
    if (this.done) return { obs: this.getObservations(), rewards: [0, 0], done: true, event: null };

    const beat = this.getCurrentBeat();
    const acts = [this._sanitizeAction(0, action0), this._sanitizeAction(1, action1)];
    const f = this.fighters;
    const prevHp = [f[0].hp, f[1].hp];

    const sdTurns = Math.max(0, this.turn - this.arena.suddenDeathBeat);
    const sdMult = 1 + sdTurns * 0.085;
    const dropMult = beat.isDrop ? 1.32 : 1.0;
    const energyScale = this.arena.scarceEnergy ? 0.78 : 1.0;

    // Spend costs + check pressure slip (execution volatility under garbage pressure)
    const slipped = [false, false];
    for (let s = 0; s < 2; s++) {
      const a = acts[s];
      f[s].actionCounts[a]++;
      f[s].energy = Math.max(0, f[s].energy - ACTION_META[a].cost);
      const slipScale = a === 2 ? 0.25 : a === 4 ? 0.5 : 1.0;
      const slipChance = Math.min(
        0.38,
        Math.max(0, (0.01 + f[s].pressure * this.arena.pressureSlipScale + (beat.isDrop ? 0.025 : 0) - (timingQuality[s] - 1) * 0.15) * slipScale)
      );
      if (this.rng() < slipChance) {
        slipped[s] = true;
        f[s].slips++;
      }
    }

    const dmgTo = [0, 0];
    const tags = [[], []];

    for (let s = 0; s < 2; s++) {
      const o = 1 - s;
      const a = acts[s];
      const oa = acts[o];
      const q = timingQuality[s] || 1.0;
      const mult = dropMult * sdMult * q * (0.95 + 0.05 * Math.min(6, f[s].combo));

      if (slipped[s]) {
        tags[s].push('SLIP');
        f[s].combo = 0;
        f[s].pressure = Math.max(0, f[s].pressure - 1);
        continue;
      }

      if (a === 0) {
        f[s].energy = Math.min(100, f[s].energy + Math.round(20 * energyScale));
        f[s].combo++;
        f[s].pressure = Math.max(0, f[s].pressure - 1);
        const chip = Math.round(3.8 * mult);
        dmgTo[o] += chip;
        if (this.arena.territoryWeight > 0) {
          f[s].territory = Math.min(5, f[s].territory + 1);
        }
        tags[s].push('SYNC');
      } else if (a === 1) {
        if (oa === 2 && !slipped[o]) {
          const refl = Math.round(22 * sdMult * dropMult);
          dmgTo[s] += refl;
          f[o].energy = Math.min(100, f[o].energy + 24);
          f[o].parriesLanded++;
          f[s].combo = 0;
          tags[o].push('PARRY_REFLECT');
          tags[s].push('PARRIED');
        } else {
          const base = oa === 0 ? 15 : oa === 3 ? 18 : oa === 4 ? 22 : 13;
          dmgTo[o] += Math.round(base * mult);
          if (oa === 0) f[o].energy = Math.max(0, f[o].energy - 10);
          f[o].pressure = Math.min(5, f[o].pressure + 2);
          if (this.arena.fogScale > 0) f[s].fog = Math.min(3, f[s].fog + 2);
          if (this.arena.territoryWeight > 0) f[s].territory = Math.min(5, f[s].territory + 1);
          f[s].combo++;
          tags[s].push(oa === 3 ? 'INTERRUPT' : 'JAM');
        }
      } else if (a === 2) {
        f[s].parryCooldown = 2;
        if (oa === 3 && !slipped[o]) {
        } else if (oa !== 1 && oa !== 5) {
          tags[s].push('WHIFF_PARRY');
        }
      } else if (a === 3) {
        if (oa === 2 && !slipped[o]) {
          const crush = Math.round(28 * this.arena.feintBonus * mult);
          dmgTo[o] += crush;
          f[o].guardBroken = 2;
          f[o].combo = 0;
          f[s].feintsLanded++;
          f[s].energy = Math.min(100, f[s].energy + 18);
          f[s].combo += 2;
          tags[s].push('GUARD_SHATTER');
          tags[o].push('BROKEN');
        } else if (oa === 1 && !slipped[o]) {
          tags[s].push('INTERRUPTED');
          f[s].combo = 0;
        } else {
          const hit = Math.round(10 * this.arena.feintBonus * mult);
          dmgTo[o] += hit;
          if (this.arena.fogScale > 0) f[s].fog = Math.min(3, f[s].fog + 2);
          f[s].combo++;
          tags[s].push('FEINT');
        }
      } else if (a === 4) {
        f[s].energy = Math.min(100, f[s].energy + Math.round(42 * energyScale));
        f[s].riskMult = Math.min(this.arena.scarceEnergy ? 4.5 : 3.2, Number((f[s].riskMult + 0.55).toFixed(2)));
        f[s].combo++;
        tags[s].push('OVERCLOCK');
      } else if (a === 5) {
        if (oa === 2 && !slipped[o]) {
          const refl = Math.round(34 * sdMult * dropMult);
          dmgTo[s] += refl;
          f[o].energy = Math.min(100, f[o].energy + 30);
          f[o].parriesLanded++;
          f[s].combo = 0;
          f[s].riskMult = 1.0;
          tags[o].push('SUPER_PARRY');
          tags[s].push('BURST_PARRIED');
        } else {
          const burst = Math.round(25 * mult * Math.min(2.2, 0.75 + f[s].riskMult * 0.45));
          dmgTo[o] += burst;
          f[s].burstsLanded++;
          f[s].riskMult = 1.0;
          f[s].combo += 2;
          tags[s].push(beat.isDrop ? 'DROP_FINISHER' : 'BURST');
        }
      }
    }

    // Territory turret fire in Polyrhythm Siege / Eclipse Auction
    if (this.arena.territoryWeight > 0 && beat.beatInBar === 1) {
      if (f[0].territory > f[1].territory) {
        dmgTo[1] += Math.round(7 * this.arena.territoryWeight * sdMult);
        tags[0].push('TURRET');
      } else if (f[1].territory > f[0].territory) {
        dmgTo[0] += Math.round(7 * this.arena.territoryWeight * sdMult);
        tags[1].push('TURRET');
      }
    }

    // Apply vulnerability (OVERCLOCK exposes 1.6x damage; guardBroken exposes 1.35x)
    for (let s = 0; s < 2; s++) {
      let mult = 1.0;
      if (acts[s] === 4) mult *= 1.6;
      if (f[s].guardBroken > 0) mult *= 1.35;
      const finalDmg = Math.round(dmgTo[s] * mult);
      f[s].hp = Math.max(0, f[s].hp - finalDmg);
      f[1 - s].damageDealt += finalDmg;
      if (f[s].combo > f[s].maxCombo) f[s].maxCombo = f[s].combo;

      // Cooldown & status decay
      if (acts[s] !== 2 && f[s].parryCooldown > 0) f[s].parryCooldown--;
      if (f[s].guardBroken > 0 && !(acts[1 - s] === 3 && acts[s] === 2)) f[s].guardBroken--;
      if (f[s].fog > 0 && acts[s] !== 1 && acts[s] !== 3) f[s].fog--;
      if (f[s].pressure > 0 && beat.beatInBar === 4) f[s].pressure = Math.max(0, f[s].pressure - 1);
      f[s].energy = Math.min(100, f[s].energy + Math.round(6 * energyScale));
      f[s].lastAction = acts[s];
    }

    this.turn++;
    const hp0 = f[0].hp;
    const hp1 = f[1].hp;
    if (hp0 <= 0 || hp1 <= 0 || this.turn >= this.arena.maxBeats) {
      this.done = true;
      if (hp0 > hp1) this.winner = 0;
      else if (hp1 > hp0) this.winner = 1;
      else this.winner = f[0].damageDealt >= f[1].damageDealt ? (f[0].damageDealt === f[1].damageDealt ? -1 : 0) : 1;
    }

    const r0 = ((prevHp[1] - hp1) - (prevHp[0] - hp0)) / 20 + (this.done ? (this.winner === 0 ? 3 : this.winner === 1 ? -3 : 0) : 0);
    const r1 = -r0;

    const event = {
      turn: this.turn,
      beat,
      actions: acts,
      slipped,
      dmgTo: [prevHp[0] - hp0, prevHp[1] - hp1],
      tags,
      hp: [hp0, hp1],
      energy: [f[0].energy, f[1].energy],
      pressure: [f[0].pressure, f[1].pressure],
    };
    this.history.push(event);
    return { obs: this.getObservations(), rewards: [r0, r1], done: this.done, event };
  }

  getSummary() {
    return {
      arenaId: this.arena.id,
      turns: this.turn,
      winner: this.winner,
      hp: [this.fighters[0].hp, this.fighters[1].hp],
      damageDealt: [this.fighters[0].damageDealt, this.fighters[1].damageDealt],
      parries: [this.fighters[0].parriesLanded, this.fighters[1].parriesLanded],
      feints: [this.fighters[0].feintsLanded, this.fighters[1].feintsLanded],
      bursts: [this.fighters[0].burstsLanded, this.fighters[1].burstsLanded],
      slips: [this.fighters[0].slips, this.fighters[1].slips],
    };
  }
}
