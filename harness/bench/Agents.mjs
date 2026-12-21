import { mulberry32 } from './DuelEngine.mjs';

export class BaseDuelAgent {
  constructor(id, name, nameZh, tier, styleDesc) {
    this.id = id;
    this.name = name;
    this.nameZh = nameZh;
    this.tier = tier;
    this.styleDesc = styleDesc;
  }
  reset(seed = 1) { this.rng = mulberry32(seed); }
  act(obs) { return obs.legalActions[0] ?? 0; }
  observeResult() {}
}

/** 1. Uniform random legal action baseline (~900 Elo) */
export class RandomAgent extends BaseDuelAgent {
  constructor() {
    super('random', 'Random', '随机基线', 'C', 'Uniformly samples legal rhythmic actions.');
  }
  act(obs) {
    const L = obs.legalActions;
    return L[Math.floor(this.rng() * L.length)];
  }
}

/** 2. Naive Solo-Rhythm Greedy bot (mimics single-player 100% timing bot — gets crushed in 1v1!) */
export class GreedyTapAgent extends BaseDuelAgent {
  constructor() {
    super('greedy-tap', 'Greedy-Tap', '单机贪心打拍', 'B', 'Plays pure Sync Strike & blind Bursts like a solo rhythm bot; never parries or breaks guards.');
  }
  act(obs) {
    if (obs.legalActions.includes(5) && (obs.beat.isDrop || obs.me.energy >= 80)) return 5;
    if (obs.me.energy < 25 && this.rng() < 0.25) return 4;
    return 0;
  }
}

/** 3. Aggressive rushdown specialist — overwhelms greedy/passive bots, vulnerable to Counter-Parry */
export class AggroRushAgent extends BaseDuelAgent {
  constructor() {
    super('aggro-rush', 'Aggro-Rush', '压制强攻手', 'A', 'Spams Garbage Jams & Drop Bursts to stack pressure and force slips.');
  }
  act(obs) {
    const L = obs.legalActions;
    if (L.includes(5) && (obs.beat.isDrop || obs.opp.hp <= 42 || obs.me.energy >= 78)) return 5;
    if (L.includes(1) && obs.opp.pressure < 4 && this.rng() < 0.72) return 1;
    if (L.includes(3) && obs.opp.lastAction === 2 && this.rng() < 0.45) return 3;
    if (obs.me.energy < 28 && obs.opp.energy < 55 && this.rng() < 0.38) return 4;
    return 0;
  }
}

/** 4. Defensive counter-parry specialist — crushes Aggro-Rush, vulnerable to Feint-Break */
export class TurtleParryAgent extends BaseDuelAgent {
  constructor() {
    super('turtle-parry', 'Turtle-Parry', '反击铁壁', 'A', 'Baits high-energy opponents with timed Counter-Parries and punishes on Drop windows.');
  }
  act(obs) {
    const L = obs.legalActions;
    const oppThreat = obs.opp.energy >= 60 || (obs.opp.energy >= 30 && obs.beat.isDrop);
    if (L.includes(2) && oppThreat && this.rng() < 0.68) return 2;
    if (L.includes(5) && obs.opp.parryCooldown > 0) return 5;
    if (L.includes(5) && obs.beat.isDrop && this.rng() < 0.55) return 5;
    if (obs.me.pressure >= 3) return 0;
    if (obs.me.energy < 40 && obs.opp.energy < 40 && this.rng() < 0.45) return 4;
    if (L.includes(1) && obs.me.energy >= 55 && this.rng() < 0.35) return 1;
    return 0;
  }
}

/** 5. Trained Tabular Q-Learning RL Agent (self-play + mixed-opponent trained) */
export class QLearningDuelAgent extends BaseDuelAgent {
  constructor(qTable = null) {
    super('q-learning', 'Q-Learning RL', '强化学习 Q-Agent', 'S', 'Tabular Q-Learning agent trained via multi-opponent reinforcement learning.');
    this.q = qTable || new Map();
    this.epsilon = 0.0;
    this.alpha = 0.16;
    this.gamma = 0.88;
    this._lastKey = null;
    this._lastAct = 0;
  }

  _stateKey(obs) {
    const eMe = obs.me.energy >= 65 ? 3 : obs.me.energy >= 30 ? 2 : obs.me.energy >= 15 ? 1 : 0;
    const eOp = obs.opp.energy >= 65 ? 2 : obs.opp.energy >= 30 ? 1 : 0;
    const pMe = obs.me.pressure >= 2 ? 1 : 0;
    const cdOp = obs.opp.parryCooldown > 0 ? 1 : 0;
    const drop = obs.beat.isDrop ? 1 : 0;
    const oppType = obs.opp.lastAction === 2 ? 2 : (obs.opp.lastAction === 1 || obs.opp.lastAction === 5) ? 1 : 0;
    return `${eMe}${eOp}${pMe}${cdOp}${drop}${oppType}${obs.me.parryCooldown === 0 ? 1 : 0}`;
  }

  _getQ(key) {
    let arr = this.q.get(key);
    if (!arr) {
      arr = new Float32Array(6);
      this.q.set(key, arr);
    }
    return arr;
  }

  act(obs) {
    const key = this._stateKey(obs);
    const qv = this._getQ(key);
    const L = obs.legalActions;
    let chosen = L[0];
    if (this.epsilon > 0 && this.rng() < this.epsilon) {
      chosen = L[Math.floor(this.rng() * L.length)];
    } else {
      let best = -1e9;
      for (const a of L) {
        const val = qv[a] + (this.rng() - 0.5) * 0.01;
        if (val > best) { best = val; chosen = a; }
      }
    }
    this._lastKey = key;
    this._lastAct = chosen;
    return chosen;
  }

  learn(reward, nextObs, done) {
    if (!this._lastKey) return;
    const qv = this._getQ(this._lastKey);
    let maxNext = 0;
    if (!done && nextObs) {
      const nqv = this._getQ(this._stateKey(nextObs));
      maxNext = Math.max(...nextObs.legalActions.map((a) => nqv[a]));
    }
    qv[this._lastAct] += this.alpha * (reward + this.gamma * maxNext - qv[this._lastAct]);
  }
}

/** 6. Adaptive Game-Theoretic Planner (Opponent Modeling + 1-Ply Expectimax Payoff Matrix + Mixed Strategy) */
export class ExpectimaxAdaptiveAgent extends BaseDuelAgent {
  constructor() {
    super(
      'expectimax-pro',
      'Expectimax-Adaptive',
      '自适应博弈搜索',
      'S+',
      'Online opponent-modeling + expected-payoff matrix search with mixed-strategy bluffing.'
    );
    this.oppHist = [1.5, 1.2, 1.2, 1.0, 0.8, 1.0];
  }

  reset(seed = 1) {
    super.reset(seed);
    this.oppHist = [1.2, 1.0, 0.9, 0.7, 0.6, 0.9];
    this.oppParryRate = 0.15;
    this.oppAggroRate = 0.25;
  }

  observeResult(event, side) {
    if (!event) return;
    const oa = event.actions[1 - side];
    for (let i = 0; i < 6; i++) this.oppHist[i] *= 0.86;
    this.oppHist[oa] += 2.2;
    this.oppParryRate = this.oppParryRate * 0.82 + (oa === 2 ? 0.18 : 0);
    this.oppAggroRate = this.oppAggroRate * 0.82 + (oa === 1 || oa === 5 ? 0.18 : 0);
  }

  _estimateOppDist(obs) {
    const opp = obs.opp;
    const weights = this.oppHist.slice();
    if (opp.energy < 65) weights[5] = 0.01;
    else weights[5] *= (obs.beat.isDrop ? 4.8 : 3.0) * (1 + this.oppAggroRate * 2.5);
    if (opp.energy < 30) weights[1] = 0.02;
    else weights[1] *= 1.4 + this.oppAggroRate * 2.8;
    if (opp.energy < 25) weights[3] = 0.02;
    if (opp.parryCooldown > 0 || opp.guardBroken > 0) weights[2] = 0.001;
    else if (obs.me.energy >= 65) weights[2] *= (1.8 + this.oppParryRate * 7.5);
    else if (obs.me.energy >= 30) weights[2] *= (1.1 + this.oppParryRate * 5.0);
    if (opp.energy > 65) weights[4] *= 0.12;
    if (obs.arenaId === 'stealth-jam' && opp.fogged) {
      for (let i = 0; i < 6; i++) weights[i] = weights[i] * 0.72 + 0.35;
    }
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    return weights.map((w) => w / sum);
  }

  _payoff(a, oa, obs) {
    const drop = obs.beat.isDrop ? 1.35 : 1.0;
    const feintMult = obs.arenaId === 'stealth-jam' ? 1.38 : 1.05;
    const risk = Math.min(2.2, 0.75 + obs.me.riskMult * 0.45);
    const pressurePenalty = obs.me.pressure * 3.5;

    if (a === 0) {
      let v = 6.5 + (obs.me.energy < 65 ? 5.0 : 0.5) + (obs.me.pressure > 0 ? 5.5 : 0);
      if (obs.arenaId === 'polyrhythm-siege') v += 4.5;
      if (oa === 5) v -= 24 * drop;
      if (oa === 1) v -= 17 * drop;
      return v;
    }
    if (a === 1) {
      if (oa === 2) return -32 * drop - pressurePenalty;
      if (oa === 0) return 22 * drop - pressurePenalty;
      if (oa === 3) return 24 * drop - pressurePenalty;
      if (oa === 4) return 28 * drop - pressurePenalty;
      return 15 * drop + (obs.opp.pressure < 3 ? 5 : 1) - pressurePenalty;
    }
    if (a === 2) {
      if (oa === 5) return 52 * drop;
      if (oa === 1) return 34 * drop;
      if (oa === 3) return -34 * feintMult * drop;
      return -7.5;
    }
    if (a === 3) {
      if (oa === 2) return 42 * feintMult * drop;
      if (oa === 1) return -22 * drop;
      if (oa === 4) return 18 * feintMult * drop;
      return 7.0 * feintMult - pressurePenalty * 0.5;
    }
    if (a === 4) {
      if (oa === 1 || oa === 5 || oa === 3) return -28 * drop;
      return (obs.me.energy < 45 ? 16 : 4) + (obs.arenaId === 'eclipse-auction' ? 8 : 0);
    }
    if (a === 5) {
      if (oa === 2) return -46 * drop;
      let v = 32 * drop * risk;
      if (obs.opp.hp <= 38) v += 24;
      if (obs.opp.parryCooldown > 0 || obs.opp.guardBroken > 0) v += 18;
      return v - pressurePenalty;
    }
    return 0;
  }

  act(obs) {
    const oppDist = this._estimateOppDist(obs);
    const L = obs.legalActions;
    const scores = L.map((a) => {
      let ev = 0;
      for (let oa = 0; oa < 6; oa++) ev += oppDist[oa] * this._payoff(a, oa, obs);
      return { a, ev };
    });
    scores.sort((x, y) => y.ev - x.ev);
    // Softmax mixed strategy over top-2 to stay unexploitable
    if (scores.length >= 2 && scores[0].ev - scores[1].ev < 5.0) {
      const temp = 3.2;
      const e0 = Math.exp(scores[0].ev / temp);
      const e1 = Math.exp(scores[1].ev / temp);
      return this.rng() < e0 / (e0 + e1) ? scores[0].a : scores[1].a;
    }
    return scores[0].a;
  }
}

export function createAgentRoster(trainedQTable = null) {
  return [
    new RandomAgent(),
    new GreedyTapAgent(),
    new AggroRushAgent(),
    new TurtleParryAgent(),
    new QLearningDuelAgent(trainedQTable),
    new ExpectimaxAdaptiveAgent(),
  ];
}
