export const COMMANDER_PROFILES = [
  {
    id: 'apex-tactician',
    name: 'Apex-Tactician',
    nameZh: '战术大师 AI',
    badge: 'GPT-5 Style',
    tier: 'S+',
    color: '#10b981',
    desc: 'Predictive lead-aim, 1-bounce ricochet solver, real-time bullet dodging & optimal powerup control.',
    descZh: '弹道预判、钢墙反弹炮解算、实时躲弹与空投抢夺。',
    dodgeSkill: 0.95,
    leadSkill: 0.95,
    ricochetSkill: 0.9,
    aggro: 0.62,
    powerupBias: 0.9,
    gauntletSkill: 0.95,
  },
  {
    id: 'blitz-striker',
    name: 'Blitz-Striker',
    nameZh: '闪电强攻 AI',
    badge: 'DeepSeek Style',
    tier: 'S',
    color: '#3b82f6',
    desc: 'High-tempo flanking rushes, aggressive dash-tackles, and relentless close-quarters pressure.',
    descZh: '高节奏冲刺绕后、凶狠铲断与持续近身火力压制。',
    dodgeSkill: 0.72,
    leadSkill: 0.8,
    ricochetSkill: 0.35,
    aggro: 0.95,
    powerupBias: 0.72,
    gauntletSkill: 0.74,
  },
  {
    id: 'fortress-sniper',
    name: 'Fortress-Sniper',
    nameZh: '狙击铁壁 AI',
    badge: 'Gemini Style',
    tier: 'A+',
    color: '#f59e0b',
    desc: 'Disciplined cover kiting, long-range snipes, bounce traps, and ironclad goal-line defense.',
    descZh: '严谨掩体拉扯、远程预判狙击与稳健门线防守。',
    dodgeSkill: 0.88,
    leadSkill: 0.9,
    ricochetSkill: 0.85,
    aggro: 0.34,
    powerupBias: 0.52,
    gauntletSkill: 0.82,
  },
  {
    id: 'chaos-flanker',
    name: 'Chaos-Flanker',
    nameZh: '游击猎手 AI',
    badge: 'Claude Style',
    tier: 'A',
    color: '#ef4444',
    desc: 'Unpredictable bush ambushes, aggressive crate hunting, and tricky diagonal soccer passes.',
    descZh: '草丛伏击、全图扫荡空投箱与诡谲斜线打门。',
    dodgeSkill: 0.65,
    leadSkill: 0.68,
    ricochetSkill: 0.55,
    aggro: 0.75,
    powerupBias: 1.0,
    gauntletSkill: 0.6,
  },
  {
    id: 'naive-bot',
    name: 'Naive-Chaser',
    nameZh: '初级直追 AI',
    badge: 'Baseline',
    tier: 'C',
    color: '#94a3b8',
    desc: 'Direct line-of-sight chaser with no dodging, no lead prediction, and basic routing.',
    descZh: '直线追击、无躲弹无预判的基础对照基线。',
    dodgeSkill: 0.08,
    leadSkill: 0.1,
    ricochetSkill: 0.0,
    aggro: 0.55,
    powerupBias: 0.15,
    gauntletSkill: 0.22,
  },
];

function getProfile(id) {
  return COMMANDER_PROFILES.find((p) => p.id === id) || COMMANDER_PROFILES[0];
}

function nextBfsStep(engine, sx, sy, gx, gy) {
  const ts = engine.tileSize;
  const sc = Math.max(1, Math.min(engine.cols - 2, Math.floor(sx / ts)));
  const sr = Math.max(1, Math.min(engine.rows - 2, Math.floor(sy / ts)));
  const gc = Math.max(1, Math.min(engine.cols - 2, Math.floor(gx / ts)));
  const gr = Math.max(1, Math.min(engine.rows - 2, Math.floor(gy / ts)));
  if (sc === gc && sr === gr) return { x: gx, y: gy };

  const cols = engine.cols, rows = engine.rows;
  const visited = new Uint8Array(cols * rows);
  const parent = new Int16Array(cols * rows).fill(-1);
  const q = [sr * cols + sc];
  visited[sr * cols + sc] = 1;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let found = -1;

  for (let head = 0; head < q.length; head++) {
    const cur = q[head];
    const r = Math.floor(cur / cols);
    const c = cur % cols;
    if (c === gc && r === gr) { found = cur; break; }
    for (const [dc, dr] of dirs) {
      const nc = c + dc, nr = r + dr;
      if (nc <= 0 || nc >= cols - 1 || nr <= 0 || nr >= rows - 1) continue;
      const t = engine.grid[nr][nc];
      if (t === 1 || t === 2) continue;
      const nid = nr * cols + nc;
      if (!visited[nid]) {
        visited[nid] = 1;
        parent[nid] = cur;
        q.push(nid);
      }
    }
  }
  if (found < 0) return { x: gx, y: gy };
  let step = found;
  const startId = sr * cols + sc;
  while (parent[step] !== -1 && parent[step] !== startId) step = parent[step];
  return { x: (step % cols + 0.5) * ts, y: (Math.floor(step / cols) + 0.5) * ts };
}

function steerAvoidWalls(engine, x, y, dx, dy) {
  const baseA = Math.atan2(dy, dx);
  const probe = 34;
  if (!engine.isSolid(x + Math.cos(baseA) * probe, y + Math.sin(baseA) * probe)) {
    return { moveX: Math.cos(baseA), moveY: Math.sin(baseA) };
  }
  for (const off of [0.55, -0.55, 1.1, -1.1, 1.65, -1.65, Math.PI]) {
    const a = baseA + off;
    if (!engine.isSolid(x + Math.cos(a) * probe, y + Math.sin(a) * probe)) {
      return { moveX: Math.cos(a), moveY: Math.sin(a) };
    }
  }
  return { moveX: -Math.cos(baseA), moveY: -Math.sin(baseA) };
}

function findRicochetAngle(engine, sx, sy, tx, ty) {
  const candidates = [
    { rx: tx, ry: 96 - ty },
    { rx: tx, ry: (engine.height - 48) * 2 - ty },
    { rx: 96 - tx, ry: ty },
    { rx: (engine.width - 48) * 2 - tx, ry: ty },
  ];
  for (const c of candidates) {
    const a = Math.atan2(c.ry - sy, c.rx - sx);
    // Simulate quick 1-bounce ray
    let bx = sx, by = sy, vx = Math.cos(a) * 14, vy = Math.sin(a) * 14, bounced = false;
    for (let step = 0; step < 70; step++) {
      const nx = bx + vx, ny = by + vy;
      const hx = engine.isSolid(nx, by);
      const hy = engine.isSolid(bx, ny);
      if (hx || hy) {
        if (bounced) break;
        if (hx) vx = -vx;
        if (hy) vy = -vy;
        bounced = true;
      } else {
        bx = nx; by = ny;
      }
      if (bounced && Math.hypot(bx - tx, by - ty) < 28) return a;
    }
  }
  return null;
}

export function decideTankAction(engine, tankIdx, profileId, llmDirective = null) {
  const prof = getProfile(profileId);
  const me = engine.tanks[tankIdx];
  if (!me || !me.alive) return { moveX: 0, moveY: 0, aimAngle: 0, fire: false, dash: false };

  const enemies = engine.tanks.filter((t) => t.alive && t.idx !== tankIdx);
  if (!enemies.length) return { moveX: 0, moveY: 0, aimAngle: me.turretAngle, fire: false, dash: false };

  // Target selection (respect LLM priority if valid)
  let target = enemies[0];
  let bestScore = -1e9;
  for (const e of enemies) {
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    const los = engine.hasLineOfSight(me.x, me.y, e.x, e.y) ? 160 : 0;
    const lowHp = (100 - e.hp) * 1.4;
    const llmBoost = llmDirective?.priorityEnemy && e.id === llmDirective.priorityEnemy ? 220 : 0;
    const sc = los + lowHp + llmBoost - d * 0.45;
    if (sc > bestScore) { bestScore = sc; target = e; }
  }

  // Incoming bullet threat check (only dodge if side step is clear of walls!)
  let dodgeX = 0, dodgeY = 0, urgentDash = false;
  if (prof.dodgeSkill > 0.2) {
    for (const b of engine.bullets) {
      if (b.owner === tankIdx && !b.bounced) continue;
      const rx = me.x - b.x;
      const ry = me.y - b.y;
      const dist = Math.hypot(rx, ry);
      if (dist > 190) continue;
      const bSpd = Math.hypot(b.vx, b.vy) || 1;
      const dot = (rx * b.vx + ry * b.vy) / bSpd;
      if (dot > 0 && dot < dist + 15) {
        const perp = Math.abs(rx * b.vy - ry * b.vx) / bSpd;
        if (perp < me.radius + 20) {
          let side = (rx * b.vy - ry * b.vx) >= 0 ? 1 : -1;
          const sx = (-b.vy / bSpd) * side;
          const sy = (b.vx / bSpd) * side;
          if (engine.isSolid(me.x + sx * 36, me.y + sy * 36)) side = -side;
          dodgeX += (-b.vy / bSpd) * side * 1.45 * prof.dodgeSkill;
          dodgeY += (b.vx / bSpd) * side * 1.45 * prof.dodgeSkill;
          if (dist < 105 && prof.dodgeSkill > 0.65) urgentDash = true;
        }
      }
    }
  }

  // Movement objective: Storm safety > LLM waypoint > Powerup > Combat spacing
  const cx = engine.width * 0.5;
  const cy = engine.height * 0.5;
  const distCenter = Math.hypot(me.x - cx, me.y - cy);
  let goalX = target.x;
  let goalY = target.y;
  let note = llmDirective?.thought || '';

  if (distCenter > engine.stormRadius - 60) {
    goalX = cx;
    goalY = cy;
    if (!note) note = 'Rotate inside storm';
  } else if (llmDirective && Number.isFinite(llmDirective.targetX) && Number.isFinite(llmDirective.targetY)) {
    goalX = llmDirective.targetX;
    goalY = llmDirective.targetY;
  } else {
    // Check powerups
    let bestPu = null;
    let bestPuD = 290 * prof.powerupBias;
    for (const pu of engine.powerups) {
      const d = Math.hypot(pu.x - me.x, pu.y - me.y);
      const bonus = pu.kind === 'heal' && me.hp < 65 ? 120 : 0;
      if (d - bonus < bestPuD) { bestPuD = d - bonus; bestPu = pu; }
    }
    if (bestPu) {
      goalX = bestPu.x;
      goalY = bestPu.y;
      if (!note) note = `Contest ${bestPu.kind} crate`;
    } else {
      const dEnemy = Math.hypot(target.x - me.x, target.y - me.y);
      const prefDist = prof.aggro > 0.8 ? 135 : prof.aggro < 0.45 ? 320 : 225;
      const toA = Math.atan2(target.y - me.y, target.x - me.x);
      const strafeDir = Math.sin(engine.time * 1.4 + tankIdx * 2.1) >= 0 ? 1 : -1;
      if (dEnemy < prefDist - 40) {
        goalX = me.x - Math.cos(toA) * 140 + Math.cos(toA + Math.PI / 2) * 90 * strafeDir;
        goalY = me.y - Math.sin(toA) * 140 + Math.sin(toA + Math.PI / 2) * 90 * strafeDir;
      } else if (dEnemy > prefDist + 55) {
        goalX = target.x + Math.cos(toA + Math.PI / 2) * 75 * strafeDir;
        goalY = target.y + Math.sin(toA + Math.PI / 2) * 75 * strafeDir;
      } else {
        goalX = me.x + Math.cos(toA + Math.PI / 2) * 140 * strafeDir;
        goalY = me.y + Math.sin(toA + Math.PI / 2) * 140 * strafeDir;
      }
      if (!note) note = prof.aggro > 0.8 ? `Rush ${target.name}` : `Flank ${target.name}`;
    }
  }

  const wp = prof.dodgeSkill > 0.25 && !engine.hasLineOfSight(me.x, me.y, goalX, goalY)
    ? nextBfsStep(engine, me.x, me.y, goalX, goalY)
    : { x: goalX, y: goalY };
  const rawDx = wp.x - me.x + dodgeX * 145;
  const rawDy = wp.y - me.y + dodgeY * 145;
  const steered = steerAvoidWalls(engine, me.x, me.y, rawDx, rawDy);

  // Aiming: direct LOS with lead prediction + realistic aim error for lower-tier bots
  const distT = Math.hypot(target.x - me.x, target.y - me.y);
  const flightT = (distT / 460) * prof.leadSkill;
  const predX = target.x + (target.vx || 0) * flightT;
  const predY = target.y + (target.vy || 0) * flightT;
  const jitter = (1 - prof.leadSkill) * 0.34 * Math.sin(engine.time * 7.3 + tankIdx * 1.9);
  const directA = Math.atan2(predY - me.y, predX - me.x) + jitter;
  const hasLos = engine.hasLineOfSight(me.x, me.y, target.x, target.y);

  let aimAngle = directA;
  let fire = false;
  if (hasLos) {
    fire = prof.leadSkill > 0.3 || (Math.floor(engine.time * 4) % 2 === 0);
  } else if (prof.ricochetSkill > 0.45 && me.reload <= 0.05) {
    const bounceA = findRicochetAngle(engine, me.x, me.y, target.x, target.y);
    if (bounceA !== null) {
      aimAngle = bounceA;
      fire = true;
      note = `Ricochet bank shot -> ${target.name}`;
    } else if (distT < 260 && prof.aggro > 0.55) {
      fire = true;
    }
  } else if (distT < 200 && prof.aggro > 0.55) {
    fire = true;
  }

  if (llmDirective?.fire === true) fire = true;
  const dash = urgentDash || Boolean(llmDirective?.dash) || (prof.aggro > 0.85 && distT > 260 && me.dashCd <= 0 && engine.beatCount % 4 === 0);

  return { moveX: steered.moveX, moveY: steered.moveY, aimAngle, fire, dash, note };
}

export function decideSoccerAction(engine, playerIdx, profileId, llmDirective = null) {
  const prof = getProfile(profileId);
  const p = engine.players[playerIdx];
  const b = engine.ball;
  const attackGoalX = p.team === 0 ? engine.width - 10 : 10;
  const defendGoalX = p.team === 0 ? 18 : engine.width - 18;
  const goalY = engine.height * 0.5;

  // Predict ball 0.25s ahead
  const predBx = Math.max(25, Math.min(engine.width - 25, b.x + b.vx * 0.24 * prof.leadSkill));
  const predBy = Math.max(25, Math.min(engine.height - 25, b.y + b.vy * 0.24 * prof.leadSkill));

  let targetX = predBx;
  let targetY = predBy;
  let note = llmDirective?.thought || '';

  const isKeeper = engine.mode === '2v2' && p.role === 'keeper';

  if (llmDirective && Number.isFinite(llmDirective.targetX) && Number.isFinite(llmDirective.targetY)) {
    targetX = llmDirective.targetX;
    targetY = llmDirective.targetY;
  } else if (isKeeper && Math.abs(predBx - defendGoalX) > 290) {
    targetX = defendGoalX + (p.team === 0 ? 95 : -95);
    targetY = goalY + Math.max(-85, Math.min(85, (predBy - goalY) * 0.72));
    if (!note) note = 'Hold goal line';
  } else {
    // Approach point behind the ball aligned with opponent goal corner!
    const aimCornerY = goalY + (p.y < goalY ? 42 : -42) * prof.leadSkill;
    const gx = attackGoalX - predBx;
    const gy = aimCornerY - predBy;
    const gLen = Math.hypot(gx, gy) || 1;
    const behindDist = prof.leadSkill > 0.5 ? 16 : 0;
    const behindX = predBx - (gx / gLen) * behindDist;
    const behindY = predBy - (gy / gLen) * behindDist;

    const wrongSide = p.team === 0 ? p.x > predBx + 22 : p.x < predBx - 22;
    if (wrongSide && prof.leadSkill > 0.45) {
      targetX = behindX;
      targetY = predBy + (p.y < predBy ? -42 : 42);
      if (!note) note = 'Wrap behind ball';
    } else {
      targetX = behindX;
      targetY = behindY;
      if (!note) note = 'Drive to goal';
    }
  }

  const dx = targetX - p.x;
  const dy = targetY - p.y;
  const distToBall = Math.hypot(b.x - p.x, b.y - p.y);
  const aimCornerY = goalY + (Math.sin(engine.time * 2.1 + playerIdx) > 0 ? 52 : -52);
  const aimJitter = (1 - prof.leadSkill) * 0.42 * Math.cos(engine.time * 5.2 + playerIdx);
  const aimAngle = Math.atan2(aimCornerY - b.y, attackGoalX - b.x) + aimJitter;

  const alignedToShoot = p.team === 0 ? p.x <= b.x + 14 : p.x >= b.x - 14;
  const kick = (distToBall < p.radius + b.radius + 12 && (alignedToShoot || prof.leadSkill < 0.25)) || Boolean(llmDirective?.fire);
  const dash = Boolean(llmDirective?.dash) || (distToBall < 165 && distToBall > 38 && p.boost > 42 && prof.aggro > 0.45);

  const mag = Math.hypot(dx, dy) || 1;
  const throttle = prof.leadSkill < 0.25 ? 0.78 : 1.0;
  return { moveX: (dx / mag) * throttle, moveY: (dy / mag) * throttle, aimAngle, kick, dash, note };
}

export function decideGauntletAction(engine, profileId) {
  const prof = getProfile(profileId);
  const p = engine.player;
  const goal = engine.needsKey && !p.hasKey ? engine.keyPos : engine.exitPos;
  let vx = goal.x - p.x;
  let vy = goal.y - p.y;
  const gLen = Math.hypot(vx, vy) || 1;
  vx /= gLen;
  vy /= gLen;

  // Wall gap routing: steer smoothly toward the open vertical corridor past the next wall
  for (const w of engine.walls) {
    if (w.x + w.w > p.x - 10 && w.x < p.x + 115) {
      const topOpen = w.y > 40;
      const safeY = topOpen ? w.y * 0.5 : (w.y + w.h + engine.height - 20) * 0.5;
      if (p.y > w.y - 24 && p.y < w.y + w.h + 24) {
        vy = Math.sign(safeY - p.y) * (1.2 + prof.gauntletSkill * 1.4);
        vx *= 0.45;
      }
      break;
    }
  }

  // Repulsion from patrolling saw-drones
  let urgentDash = false;
  for (const d of engine.drones) {
    const px = d.x + d.vx * 0.22 * prof.gauntletSkill;
    const py = d.y + d.vy * 0.22 * prof.gauntletSkill;
    const rx = p.x - px;
    const ry = p.y - py;
    const dist = Math.hypot(rx, ry);
    const safeR = 46 + 48 * prof.gauntletSkill;
    if (dist < safeR && dist > 0.01) {
      const w = ((safeR - dist) / safeR) * (2.6 * prof.gauntletSkill);
      vx += (rx / dist) * w;
      vy += (ry / dist) * w;
      if (dist < 42 && prof.gauntletSkill > 0.6) urgentDash = true;
    }
  }

  // Beat laser timing: wait or dash through!
  for (const l of engine.lasers) {
    const dx = l.x - p.x;
    if (dx > 0 && dx < 42) {
      if (l.active) {
        if (p.dashCd <= 0 && prof.gauntletSkill > 0.65 && dx < 28) {
          urgentDash = true;
        } else if (prof.gauntletSkill > 0.35) {
          vx = Math.min(vx, -0.35);
        }
      }
    }
  }

  const m = Math.hypot(vx, vy) || 1;
  return { moveX: vx / m, moveY: vy / m, dash: urgentDash };
}
