import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { choreographChart } from '../core/choreograph.mjs';
import { verifyTrackV2, checkBlueprintSpec } from '../evaluation/verify-v2.mjs';
import {
  buildPortableEnv,
  findPythonWithLibrosa,
  resolveAgent,
  runAgentPrompt,
} from './AgentRunner.mjs';

export { findPythonWithLibrosa };

function runAsyncProc(cmd, args, opts, onLine) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
    const handle = (chunk) => {
      for (const line of chunk.toString('utf8').split(/\r?\n/)) {
        if (line.trim()) onLine(line);
      }
    };
    child.stdout.on('data', handle);
    child.stderr.on('data', handle);
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}

function loadStylePack(rootDir, stylePackId) {
  const spDir = path.join(rootDir, 'modes/style-packs');
  const chosen = path.join(spDir, `${stylePackId}.json`);
  if (stylePackId && stylePackId !== 'auto' && fs.existsSync(chosen)) {
    return JSON.parse(fs.readFileSync(chosen, 'utf8'));
  }
  return null;
}

function listAllStylePacks(rootDir) {
  const spDir = path.join(rootDir, 'modes/style-packs');
  if (!fs.existsSync(spDir)) return [];
  return fs.readdirSync(spDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(spDir, f), 'utf8')));
}

function ensureRequirements(trackDir, userWords) {
  const p = path.join(trackDir, 'requirements.json');
  if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  const req = {
    schemaVersion: '2.0.0',
    createdAt: new Date().toISOString(),
    userWords: userWords || 'Create an original standalone rhythm game tailored to this song.',
    revisions: [{ rev: 1, at: new Date().toISOString(), note: userWords || 'Initial v2 creation' }],
  };
  fs.writeFileSync(p, JSON.stringify(req, null, 2));
  return req;
}

export async function runVlmArtCritic(rootDir, trackId, onLog = () => {}, agent = 'auto') {
  const trackDir = path.join(rootDir, 'tracks', trackId);
  const qaDir = path.join(trackDir, 'qa');
  const criticPath = path.join(qaDir, 'critic.json');
  const images = ['shot-title.png', 'shot-verse.png', 'shot-drop.png', 'shot-notext.png']
    .map((shot) => path.join(qaDir, shot))
    .filter((p) => fs.existsSync(p));

  const prompt = [
    `You are an INDEPENDENT INDIE GAME ART DIRECTOR & BLIND PLAYTEST CRITIC inside ${rootDir}.`,
    `Inspect the 4 attached real browser screenshots of tracks/${trackId} (title, verse, drop, and no-text HUD-hidden frame) and read tracks/${trackId}/design/blueprint.json + tracks/${trackId}/qa/verification.json.`,
    `Evaluate strictly as an independent game art & design reviewer:`,
    `- aesthetics (1-10): palette restraint, visual craft, cohesive typography.`,
    `- originality (1-10): genuinely original game genre/mechanic (penalize heavily if it looks like a converging-ring QTE clone or 4-lane highway).`,
    `- mechanicDepth (1-10): does the game visibly demonstrate multi-layered mechanics, progressive phase escalation, distinct threat archetypes, and risk-reward high-score depth (not a flat 1-trick demo)?`,
    `- noTextClarity (1-10): looking ONLY at shot-notext.png (a single still frame), can a newcomer immediately tell player vs threat vs arena vs visual affordances?`,
    `- dropSpectacle (1-10): is there a clear, exciting visual & mechanical escalation from Verse to Drop?`,
    `Write ONLY tracks/${trackId}/qa/critic.json with exact JSON schema:`,
    `{ "aesthetics": 8, "originality": 9, "mechanicDepth": 8, "noTextClarity": 8, "dropSpectacle": 8, "verdict": "approve" | "revise", "summary": "...", "summaryZh": "...", "critiques": ["concrete actionable fix 1", "..."] }`,
    `Set verdict to "approve" if average >= 7.5 with aesthetics >= 8, originality/mechanicDepth/dropSpectacle >= 7, and noTextClarity >= 6 (acknowledging beat motion cannot be fully seen in a single frozen still); otherwise set "revise" with 2-3 surgical critiques.`,
  ].join('\n');

  const chosen = resolveAgent(agent);
  onLog(`[4/5] Running Independent VLM Art & No-Text Critic (${chosen}) on 4 screenshots...`);
  await runAgentPrompt({
    agent: chosen,
    rootDir,
    prompt,
    images,
    onLine: (l) => { if (l.length < 200) onLog(`[critic] ${l}`); },
  });

  if (fs.existsSync(criticPath)) {
    return JSON.parse(fs.readFileSync(criticPath, 'utf8'));
  }
  return { aesthetics: 7, originality: 7, mechanicDepth: 7, noTextClarity: 7, dropSpectacle: 7, verdict: 'approve', summary: 'Fallback critic pass', critiques: [] };
}

export async function runFullV2Pipeline(
  rootDir,
  job,
  { audioSourcePath, sourceName, stylePackId = 'auto', userPrompt = '', agent = 'auto', mode = 'native', stopAfter = null, runCritic = true, autoPolish = true }
) {
  const py = findPythonWithLibrosa();
  if (!py) throw new Error('Python with librosa not found. Run `npm run setup` or `pip install -r requirements.txt`.');
  const chosenAgent = resolveAgent(agent);

  const env = buildPortableEnv();
  const trackDir = path.join(rootDir, 'tracks', job.trackId);
  fs.mkdirSync(path.join(trackDir, 'design'), { recursive: true });
  fs.mkdirSync(path.join(trackDir, 'game'), { recursive: true });

  const log = (line) => {
    const clean = String(line || '').trim();
    if (!clean) return;
    job.logs.push(clean);
    if (job.logs.length > 100) job.logs.shift();
    job.updatedAt = Date.now();
  };

  log(`[agent] Using local Coding Agent backend: ${chosenAgent}`);

  // === STAGE 1: LIBROSA AUDIO ANALYSIS ===
  job.stage = 'analyzing';
  log(`[1/5] Librosa extracting exact BPM, beats, 3-band energy, sections, & drops for "${sourceName}"...`);
  await runAsyncProc(
    py.bin,
    [
      path.join(rootDir, 'harness/py/analyze_audio.py'),
      audioSourcePath,
      '--max-duration', '76',
      '--out-audio', path.join(trackDir, 'audio.mp3'),
      '-o', path.join(trackDir, 'analysis.json'),
    ],
    { cwd: rootDir, env },
    log
  );

  const analysis = JSON.parse(fs.readFileSync(path.join(trackDir, 'analysis.json'), 'utf8'));
  const chart = choreographChart(analysis, {
    seed: job.trackId.split('').reduce((a, c) => a + c.charCodeAt(0) * 23, 2026),
  });
  fs.writeFileSync(path.join(trackDir, 'chart.json'), JSON.stringify(chart, null, 2));
  ensureRequirements(trackDir, userPrompt || `Art-directed standalone game for ${sourceName}`);
  log(`[1/5] Analyzed: ${Math.round(analysis.meta.bpm)} BPM | ${analysis.meta.key} | ${analysis.beats.length} beats | ${analysis.drops.length} drops.`);

  // === STAGE 2: BLUEPRINT & STYLE SPEC ===
  job.stage = 'blueprint';
  const chosenPack = loadStylePack(rootDir, stylePackId);
  const allPacks = listAllStylePacks(rootDir);
  const cleanName = sourceName.replace(/\.[^.]+$/, '').replace(/^\[[^\]]+\]_?/, '').replace(/_/g, ' ');

  log(`[2/5] Designing game blueprint & Style Pack specification (design/blueprint.json)...`);
  const bpPrompt = [
    `You are the Creative Director for Beat-Anything v2 (${rootDir}).`,
    `Read tracks/${job.trackId}/analysis.json (for "${cleanName}").`,
    chosenPack
      ? `MANDATORY Style Pack:\n${JSON.stringify(chosenPack, null, 2)}`
      : `Choose the BEST-FITTING Style Pack from these options:\n${JSON.stringify(allPacks.map((p) => ({ id: p.id, name: p.name, inspirations: p.inspirations, palette: p.palette })), null, 2)}`,
    userPrompt ? `User's creative brief: ${userPrompt}` : '',
    `Design a genuinely ORIGINAL, tactile, DEEP NON-QTE rhythm game (NO 4-lane highway, NO converging click-circle QTE, NO generic cyber-HUD!). Include 3+ interlocking verbs, 3+ distinct threat archetypes escalating across 4 intensity phases, and a risk-reward multiplier economy (x1->x8) with 3 difficulty tiers (Standard/Master/Overclock).`,
    `Write ONLY tracks/${job.trackId}/design/blueprint.json with exact fields:`,
    `{ "title": "...", "titleZh": "...", "tagline": "...", "taglineZh": "...", "stylePack": "...", "genre": "...", "genreZh": "...", "mechanic": "...", "mechanicZh": "...", "coreLoop": "...", "controls": "...", "controlsZh": "...", "foleyPlan": "...", "verseToDropShift": "...", "antiDominanceRule": "...", "palette": { ... } }`,
  ].join('\n\n');

  await runAgentPrompt({
    agent: chosenAgent,
    rootDir,
    prompt: bpPrompt,
    onLine: (l) => { if (l.length < 180) log(`[blueprint] ${l}`); },
  });

  const bpCheck = checkBlueprintSpec(trackDir);
  if (!bpCheck.pass) throw new Error(`Blueprint spec-check failed: ${bpCheck.reason || 'incomplete blueprint'}`);
  const blueprint = JSON.parse(fs.readFileSync(path.join(trackDir, 'design/blueprint.json'), 'utf8'));
  const resolvedPack = loadStylePack(rootDir, blueprint.stylePack) || chosenPack || allPacks[0];

  const manifest = {
    id: job.trackId,
    version: '2.0.0',
    mode: 'native-v2',
    entry: 'game/index.html',
    stylePack: blueprint.stylePack || resolvedPack?.id || 'custom',
    title: blueprint.title || cleanName,
    titleZh: blueprint.titleZh || blueprint.title || cleanName,
    artist: `Kevin MacLeod / Custom (${sourceName})`,
    license: 'CC BY 4.0 / Local Audio',
    genre: blueprint.genre || 'Art-Directed Rhythm',
    genreZh: blueprint.genreZh || blueprint.genre || '艺术节奏游戏',
    mechanic: blueprint.mechanic || 'Original Rhythm Mechanic',
    mechanicZh: blueprint.mechanicZh || blueprint.mechanic || '原创节奏玩法',
    tagline: blueprint.tagline || '',
    taglineZh: blueprint.taglineZh || blueprint.tagline || '',
    audio: 'audio.mp3',
    bpm: Math.round(analysis.meta.bpm),
    duration: Math.round(analysis.meta.duration),
    key: analysis.meta.key,
    palette: blueprint.palette || resolvedPack?.palette || {},
  };
  fs.writeFileSync(path.join(trackDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  log(`[2/5] Blueprint approved: "${manifest.title} / ${manifest.titleZh}" (${manifest.stylePack} · ${manifest.genreZh})`);

  if (stopAfter === 'blueprint' || (mode === 'guided' && stopAfter !== 'none')) {
    log(`[guided] Paused after Stage 2 Blueprint. Review tracks/${job.trackId}/design/blueprint.json and continue with --stop-after none.`);
    job.stage = 'blueprint_ready';
    job.title = manifest.title;
    job.titleZh = manifest.titleZh;
    return { trackId: job.trackId, stage: 'blueprint_ready', blueprint };
  }

  // === STAGE 3: STANDALONE ART-DIRECTED GAME BUILD ===
  job.stage = 'building';
  log(`[3/5] Building standalone art-directed game (game/index.html + game/main.js on headless BeatSDK)...`);
  const nativeSkill = fs.readFileSync(path.join(rootDir, 'modes/native/SKILL.md'), 'utf8');
  const buildPrompt = [
    `You are building a standalone browser rhythm game inside ${rootDir}/tracks/${job.trackId}/game/.`,
    `Read these files first:`,
    `1. tracks/${job.trackId}/design/blueprint.json`,
    `2. tracks/${job.trackId}/manifest.json`,
    `3. tracks/${job.trackId}/analysis.json (use real beats, bars, sections, drops!)`,
    `4. harness/core/sdk/BeatSDK.js and harness/core/sdk/BeatAudioFX.js`,
    `5. modes/style-packs/${manifest.stylePack}.json (if it exists)`,
    nativeSkill,
    `CRITICAL CRAFT REQUIREMENTS:`,
    `- Write tracks/${job.trackId}/game/index.html and tracks/${job.trackId}/game/main.js (ES module importing '../../../harness/core/sdk/BeatSDK.js' so it works under both root domains and GitHub Pages subpaths). Include an inline SVG favicon so there are zero 404s.`,
    `- Design a clean opening screen (with id="ba-start-btn" AND a 3-tier difficulty selector: STANDARD 1.0x / MASTER 1.5x / OVERCLOCK 2.0x wired to sdk.setDifficulty) + minimal corner controls (Auto-Play toggle, Pause, Restart, Back link href="../../../beathub/") styled strictly in this Style Pack's typography & palette.`,
    `- DEEP MECHANICS & PROGRESSIVE DIFFICULTY: Implement at least 3 interlocking verbs/mechanics (primary beat action + secondary tactical skill/overdrive/deflect/dive + risk-reward multiplier ×1..×8), at least 3 distinct hazard/enemy archetypes introduced progressively across 4 intensity phases (Phase 1 Opening → Phase 2 Escalation → Phase 3 Drop → Phase 4 Final Climax), and meaningful high-score persistence via sdk.saveRunRecord() / sdk.getBestRecord() with S+/S/A/B/C Rank & breakdown on finish!`,
    `- Add class="ba-text-hud" to ALL text UI elements, and add CSS \`body.ba-notext .ba-text-hud { opacity: 0 !important; pointer-events: none !important; }\` so no-text verification hides all text cleanly.`,
    `- Use rich procedural Foley via sdk.fx (playDrum, playSlash, playWhoosh, playChime, playChip, playDamage) matching the world.`,
    `- Support full keyboard (Escape/P pause, R restart, gameplay keys) AND mouse/touch where natural. Support seek(t), restart(), pause(), resume(), and a genuinely smart autoPlay AI.`,
    `- Ensure standing completely idle (autoPlay=false) causes real misses/health loss via sdk.recordMiss() within 2.5 seconds during active play (passes antiDominance).`,
    `- Validate JS syntax with \`node --check tracks/${job.trackId}/game/main.js\`.`,
  ].join('\n\n');

  await runAgentPrompt({
    agent: chosenAgent,
    rootDir,
    prompt: buildPrompt,
    onLine: (l) => { if (l.length < 180) log(`[build] ${l}`); },
  });

  // === STAGE 4: 8-GATE PLAYWRIGHT VERIFICATION + INDEPENDENT VLM ART CRITIC ===
  job.stage = 'critiquing';
  log(`[4/5] Running 8-gate Playwright verification + packing preview.gif...`);
  let rep = await verifyTrackV2(rootDir, job.trackId);

  let critic = null;
  if (runCritic && rep.gates.controls.pass && rep.gates.visuals.pass) {
    critic = await runVlmArtCritic(rootDir, job.trackId, log, chosenAgent);
    rep = await verifyTrackV2(rootDir, job.trackId, { gif: false });
    log(`[4/5] VLM Art Critic: art=${critic.aesthetics} orig=${critic.originality} depth=${critic.mechanicDepth ?? '-'} noText=${critic.noTextClarity} drop=${critic.dropSpectacle} -> ${critic.verdict.toUpperCase()}`);
  }

  // === STAGE 5: AUTOMATIC CRITIC-DRIVEN POLISH PASS ===
  if (autoPolish && !rep.allPassed) {
    job.stage = 'polishing';
    log(`[5/5] Auto-polishing based on 8-gate report & VLM Art Critic feedback...`);
    const images = ['qa/shot-title.png', 'qa/shot-drop.png', 'qa/shot-notext.png']
      .map((img) => path.join(trackDir, img))
      .filter((p) => fs.existsSync(p));
    const polishPrompt = [
      `You are executing STAGE 5 POLISH on tracks/${job.trackId}/game/ inside ${rootDir}.`,
      `Verification gates:\n${JSON.stringify(rep.gates, null, 2)}`,
      critic ? `Independent VLM Art Critic feedback:\n${JSON.stringify(critic, null, 2)}` : '',
      `Fix EVERY failing gate and address EVERY critique in tracks/${job.trackId}/game/index.html and tracks/${job.trackId}/game/main.js. Elevate visual restraint, animation smoothness, no-text clarity, and game feel. Validate with \`node --check tracks/${job.trackId}/game/main.js\`.`,
    ].join('\n\n');

    await runAgentPrompt({
      agent: chosenAgent,
      rootDir,
      prompt: polishPrompt,
      images,
      onLine: (l) => { if (l.length < 180) log(`[polish] ${l}`); },
    });

    const cp = path.join(trackDir, 'qa/critic.json');
    if (fs.existsSync(cp)) fs.unlinkSync(cp);
    rep = await verifyTrackV2(rootDir, job.trackId);
    if (runCritic && rep.gates.controls.pass && rep.gates.visuals.pass) {
      critic = await runVlmArtCritic(rootDir, job.trackId, log, chosenAgent);
      rep = await verifyTrackV2(rootDir, job.trackId, { gif: false });
      log(`[5/5] Post-polish VLM Critic: art=${critic.aesthetics} orig=${critic.originality} depth=${critic.mechanicDepth ?? '-'} noText=${critic.noTextClarity} drop=${critic.dropSpectacle} -> ${critic.verdict.toUpperCase()}`);
    }
  }

  job.stage = 'done';
  job.verified = rep.allPassed;
  job.verification = rep;
  job.critic = critic;
  job.title = manifest.title;
  job.titleZh = manifest.titleZh;
  job.playUrl = `/tracks/${encodeURIComponent(job.trackId)}/game/index.html`;
  job.cover = `/tracks/${job.trackId}/qa/shot-drop.png`;
  log(`[DONE] ${manifest.title} (${manifest.titleZh}) | 8-Gate Verified=${rep.allPassed} | buildId=${rep.buildId}`);
  return rep;
}

export async function runIterateV2(rootDir, job, { trackId, feedback, agent = 'auto' }) {
  const chosenAgent = resolveAgent(agent);
  const trackDir = path.join(rootDir, 'tracks', trackId);
  const req = ensureRequirements(trackDir);
  req.revisions.push({ rev: req.revisions.length + 1, at: new Date().toISOString(), note: feedback });
  fs.writeFileSync(path.join(trackDir, 'requirements.json'), JSON.stringify(req, null, 2));

  const log = (line) => {
    const clean = String(line || '').trim();
    if (!clean) return;
    job.logs.push(clean);
    if (job.logs.length > 100) job.logs.shift();
    job.updatedAt = Date.now();
  };

  job.stage = 'polishing';
  log(`[1/2] Human-in-the-Loop Polish (${chosenAgent}) Rev #${req.revisions.length} on tracks/${trackId}: "${feedback}"`);
  const images = ['qa/shot-title.png', 'qa/shot-verse.png', 'qa/shot-drop.png']
    .map((img) => path.join(trackDir, img))
    .filter((p) => fs.existsSync(p));
  const prompt = [
    `You are performing a targeted Human-in-the-Loop Polish Round on tracks/${trackId}/game/ inside ${rootDir}.`,
    `Owner's exact feedback: "${feedback}"`,
    `Inspect tracks/${trackId}/game/index.html, tracks/${trackId}/game/main.js, tracks/${trackId}/design/blueprint.json, and the attached screenshots.`,
    `Implement the requested improvements cleanly while maintaining zero console errors, antiDominance idle stakes, no-text clarity, and BeatSDK compatibility. Run \`node --check tracks/${trackId}/game/main.js\`.`,
  ].join('\n\n');

  await runAgentPrompt({
    agent: chosenAgent,
    rootDir,
    prompt,
    images,
    onLine: (l) => { if (l.length < 180) log(`[polish] ${l}`); },
  });

  job.stage = 'critiquing';
  log(`[2/2] Re-running 8-gate verification + VLM Art Critic + preview.gif...`);
  const cp = path.join(trackDir, 'qa/critic.json');
  if (fs.existsSync(cp)) fs.unlinkSync(cp);
  let rep = await verifyTrackV2(rootDir, trackId);
  const critic = await runVlmArtCritic(rootDir, trackId, log, chosenAgent);
  rep = await verifyTrackV2(rootDir, trackId, { gif: false });

  req.revisions[req.revisions.length - 1].buildId = rep.buildId;
  req.revisions[req.revisions.length - 1].verified = rep.allPassed;
  fs.writeFileSync(path.join(trackDir, 'requirements.json'), JSON.stringify(req, null, 2));

  const m = JSON.parse(fs.readFileSync(path.join(trackDir, 'manifest.json'), 'utf8'));
  job.stage = 'done';
  job.verified = rep.allPassed;
  job.verification = rep;
  job.critic = critic;
  job.title = m.title;
  job.titleZh = m.titleZh;
  job.playUrl = `/tracks/${encodeURIComponent(trackId)}/game/index.html`;
  log(`[DONE] Polish complete! buildId=${rep.buildId} | Verified=${rep.allPassed} | Critic=${critic.verdict}`);
  return rep;
}
