#!/usr/bin/env node
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyTrackV2, computeBuildId } from '../evaluation/verify-v2.mjs';
import { runFullV2Pipeline, runIterateV2, runVlmArtCritic, findPythonWithLibrosa } from '../pipeline/StudioPipeline.mjs';
import { runModTrack } from '../pipeline/ModEngine.mjs';
import { exportTrack } from '../pipeline/Exporter.mjs';
import { buildPortableEnv, listAvailableAgents } from '../pipeline/AgentRunner.mjs';
import { runArena } from '../agent-api/baselines/arena.mjs';
import { runBeatBenchTournament } from '../bench/Tournament.mjs';
import { runRealTimeArenaBenchmark } from '../arenas/ArenaBench.mjs';
import { queryLLMCommander } from '../arenas/LLMCommander.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

function slugify(name) {
  const base = String(name || 'game')
    .replace(/\.[^.]+$/, '')
    .replace(/^\[[^\]]+\]_?/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return base || `game-${Date.now().toString(36)}`;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

const studioJobs = new Map();

function readJsonBody(req, maxBytes = 30 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) { reject(new Error('Payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(obj));
}

export function cmdPublish() {
  const tracksRoot = path.join(ROOT, 'tracks');
  if (!fs.existsSync(tracksRoot)) fs.mkdirSync(tracksRoot, { recursive: true });
  const ids = fs.readdirSync(tracksRoot).filter((d) => fs.existsSync(path.join(tracksRoot, d, 'manifest.json')));
  const items = [];

  for (const id of ids) {
    const dir = path.join(tracksRoot, id);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    const analysis = JSON.parse(fs.readFileSync(path.join(dir, 'analysis.json'), 'utf8'));
    const qaPath = path.join(dir, 'qa/verification.json');
    const qa = fs.existsSync(qaPath) ? JSON.parse(fs.readFileSync(qaPath, 'utf8')) : null;
    const criticPath = path.join(dir, 'qa/critic.json');
    const critic = fs.existsSync(criticPath) ? JSON.parse(fs.readFileSync(criticPath, 'utf8')) : null;
    const reqPath = path.join(dir, 'requirements.json');
    const req = fs.existsSync(reqPath) ? JSON.parse(fs.readFileSync(reqPath, 'utf8')) : { revisions: [{}] };
    const bpPath = path.join(dir, 'design/blueprint.json');
    const bp = fs.existsSync(bpPath) ? JSON.parse(fs.readFileSync(bpPath, 'utf8')) : null;

    const gateEntries = qa ? Object.values(qa.gates || {}) : [];
    const gatesPassed = gateEntries.filter((g) => g && g.pass).length;

    items.push({
      id,
      version: manifest.version || '2.0.0',
      entry: `/tracks/${id}/${manifest.entry || 'game/index.html'}`,
      stylePack: manifest.stylePack || bp?.stylePack || 'custom',
      buildId: qa?.buildId || computeBuildId(dir),
      revisions: req.revisions?.length || 1,
      title: manifest.title,
      titleZh: manifest.titleZh || manifest.title,
      artist: manifest.artist,
      genre: manifest.genre,
      genreZh: manifest.genreZh || manifest.genre,
      mechanic: manifest.mechanic,
      mechanicZh: manifest.mechanicZh || manifest.mechanic,
      tagline: manifest.tagline,
      taglineZh: manifest.taglineZh || manifest.tagline,
      bpm: Math.round(analysis.meta.bpm),
      duration: Math.round(analysis.meta.duration),
      key: analysis.meta.key,
      palette: manifest.palette || {},
      cover: fs.existsSync(path.join(dir, 'qa/shot-drop.png')) ? `/tracks/${id}/qa/shot-drop.png` : null,
      titleShot: fs.existsSync(path.join(dir, 'qa/shot-title.png')) ? `/tracks/${id}/qa/shot-title.png` : null,
      previewGif: fs.existsSync(path.join(dir, 'qa/preview.gif')) ? `/tracks/${id}/qa/preview.gif` : null,
      verified: Boolean(qa?.allPassed),
      gatesPassed,
      gatesTotal: gateEntries.length || 8,
      critic: critic
        ? {
            aesthetics: critic.aesthetics,
            originality: critic.originality,
            mechanicDepth: critic.mechanicDepth ?? null,
            noTextClarity: critic.noTextClarity,
            dropSpectacle: critic.dropSpectacle,
            verdict: critic.verdict,
            summary: critic.summary,
            summaryZh: critic.summaryZh,
          }
        : null,
      verification: qa
        ? {
            syncRate: qa.gates.sync?.syncRate ?? 100,
            qLearningAcc: qa.gates.mastery?.policies?.qLearning?.accuracy ?? 100,
            randomAcc: qa.gates.mastery?.policies?.random?.accuracy ?? 10,
            masteryGain: qa.gates.mastery?.masteryGain ?? 85,
            antiDominance: Boolean(qa.gates.antiDominance?.pass),
          }
        : null,
    });
  }

  const registry = {
    schemaVersion: '2.0.0',
    updatedAt: new Date().toISOString(),
    count: items.length,
    tracks: items,
  };
  fs.writeFileSync(path.join(ROOT, 'registry.json'), JSON.stringify(registry, null, 2));

  // Also publish static style-packs.json for zero-backend static hosting (Vercel / Cloudflare Pages)
  const spDir = path.join(ROOT, 'modes/style-packs');
  const packs = fs.existsSync(spDir)
    ? fs.readdirSync(spDir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(spDir, f), 'utf8')))
    : [];
  fs.writeFileSync(path.join(ROOT, 'style-packs.json'), JSON.stringify({ count: packs.length, packs }, null, 2));

  console.log(`[ba publish] Updated registry.json (${items.length} games, ${items.filter((x) => x.verified).length} verified 8/8) & style-packs.json (${packs.length} packs).`);
}

function startServer(port = 4173, defaultRedirect = '/beathub/') {
  const server = http.createServer(async (req, res) => {
    const rawUrl = req.url || '/';
    const cleanUrl = rawUrl.split('?')[0];

    if (cleanUrl === '/api/style-packs' && req.method === 'GET') {
      const spDir = path.join(ROOT, 'modes/style-packs');
      const packs = fs.existsSync(spDir)
        ? fs.readdirSync(spDir)
            .filter((f) => f.endsWith('.json'))
            .sort()
            .map((f) => JSON.parse(fs.readFileSync(path.join(spDir, f), 'utf8')))
        : [];
      return sendJson(res, 200, { packs });
    }

    if (cleanUrl === '/api/agents' && req.method === 'GET') {
      return sendJson(res, 200, { agents: listAvailableAgents() });
    }

    if (cleanUrl === '/api/library' && req.method === 'GET') {
      const libDir = path.join(ROOT, 'music_library');
      const files = fs.existsSync(libDir)
        ? fs.readdirSync(libDir)
            .filter((f) => /\.(mp3|wav|ogg)$/i.test(f))
            .sort()
            .map((f) => {
              const m = f.match(/^\[([^\]]+)\]_(.+)\.[^.]+$/);
              const stat = fs.statSync(path.join(libDir, f));
              return {
                file: f,
                genre: m ? m[1] : 'Music',
                title: (m ? m[2] : f.replace(/\.[^.]+$/, '')).replace(/_/g, ' '),
                sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
              };
            })
        : [];
      return sendJson(res, 200, { count: files.length, files });
    }

    if (cleanUrl.startsWith('/api/track/') && cleanUrl.endsWith('/qa') && req.method === 'GET') {
      const tid = decodeURIComponent(cleanUrl.slice('/api/track/'.length, -'/qa'.length));
      const dir = path.join(ROOT, 'tracks', path.basename(tid));
      if (!fs.existsSync(dir)) return sendJson(res, 404, { error: 'Track not found' });
      const readOpt = (rel) => {
        const p = path.join(dir, rel);
        return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
      };
      return sendJson(res, 200, {
        trackId: tid,
        manifest: readOpt('manifest.json'),
        blueprint: readOpt('design/blueprint.json'),
        verification: readOpt('qa/verification.json'),
        critic: readOpt('qa/critic.json'),
        requirements: readOpt('requirements.json'),
        media: {
          title: `/tracks/${tid}/qa/shot-title.png`,
          verse: `/tracks/${tid}/qa/shot-verse.png`,
          drop: `/tracks/${tid}/qa/shot-drop.png`,
          notext: `/tracks/${tid}/qa/shot-notext.png`,
          gif: fs.existsSync(path.join(dir, 'qa/preview.gif')) ? `/tracks/${tid}/qa/preview.gif` : null,
        },
      });
    }

    if (cleanUrl === '/api/studio/jobs' && req.method === 'GET') {
      const list = Array.from(studioJobs.values()).sort((a, b) => b.startedAt - a.startedAt);
      return sendJson(res, 200, { jobs: list });
    }

    if (cleanUrl.startsWith('/api/studio/jobs/') && req.method === 'GET') {
      const jid = decodeURIComponent(cleanUrl.slice('/api/studio/jobs/'.length));
      const job = studioJobs.get(jid);
      if (!job) return sendJson(res, 404, { error: 'Job not found' });
      return sendJson(res, 200, { ...job, elapsedSec: Math.round((Date.now() - job.startedAt) / 1000) });
    }

    if (cleanUrl === '/api/studio/create' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        let audioSourcePath = null;
        let sourceName = '';
        if (body.libraryFile) {
          audioSourcePath = path.join(ROOT, 'music_library', path.basename(body.libraryFile));
          if (!fs.existsSync(audioSourcePath)) return sendJson(res, 404, { error: 'Library file not found' });
          sourceName = path.basename(body.libraryFile);
        } else if (body.uploadName && body.audioBase64) {
          const uploadsDir = path.join(ROOT, 'assets/uploads');
          fs.mkdirSync(uploadsDir, { recursive: true });
          const safe = path.basename(body.uploadName).replace(/[^a-zA-Z0-9._\-\u4e00-\u9fa5]/g, '_');
          audioSourcePath = path.join(uploadsDir, `${Date.now()}_${safe}`);
          fs.writeFileSync(audioSourcePath, Buffer.from(String(body.audioBase64).replace(/^data:[^;]+;base64,/, ''), 'base64'));
          sourceName = body.uploadName;
        } else {
          return sendJson(res, 400, { error: 'Provide libraryFile or uploadName + audioBase64' });
        }

        let trackId = body.trackId ? slugify(body.trackId) : slugify(sourceName);
        if (fs.existsSync(path.join(ROOT, 'tracks', trackId)) && !body.overwrite) {
          trackId = `${trackId}-${Date.now().toString(36).slice(-4)}`;
        }

        const jobId = `v2-${Date.now().toString(36)}`;
        const job = {
          id: jobId,
          kind: 'create',
          trackId,
          sourceName,
          stylePack: body.stylePack || 'auto',
          prompt: String(body.prompt || '').trim(),
          stage: 'analyzing',
          startedAt: Date.now(),
          updatedAt: Date.now(),
          logs: [`Queued 5-stage Beat-Anything v2 pipeline for "${sourceName}" -> tracks/${trackId}`],
          error: null,
          verified: false,
          playUrl: null,
        };
        studioJobs.set(jobId, job);

        runFullV2Pipeline(ROOT, job, {
          audioSourcePath,
          sourceName,
          stylePackId: body.stylePack || 'auto',
          userPrompt: job.prompt,
          agent: body.agent || 'auto',
          runCritic: body.runCritic !== false,
          autoPolish: body.autoPolish !== false,
        })
          .then(() => cmdPublish())
          .catch((err) => {
            job.stage = 'error';
            job.error = err.message || String(err);
            job.logs.push(`ERROR: ${job.error}`);
          });

        return sendJson(res, 202, { jobId, trackId, job });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (cleanUrl === '/api/llm/decide' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const directive = await queryLLMCommander({
          provider: body.provider || 'deepseek',
          model: body.model,
          apiKey: body.apiKey,
          baseUrl: body.baseUrl,
          prompt: body.prompt,
        });
        return sendJson(res, 200, { directive });
      } catch (err) {
        return sendJson(res, 502, { error: err.message });
      }
    }

    if (cleanUrl === '/api/studio/iterate' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const trackId = path.basename(String(body.trackId || ''));
        const feedback = String(body.feedback || '').trim();
        if (!trackId || !feedback) return sendJson(res, 400, { error: 'Provide trackId and feedback' });

        const jobId = `polish-${Date.now().toString(36)}`;
        const job = {
          id: jobId,
          kind: 'iterate',
          trackId,
          prompt: feedback,
          stage: 'polishing',
          startedAt: Date.now(),
          updatedAt: Date.now(),
          logs: [`Queued Human-in-the-Loop Polish for tracks/${trackId}: "${feedback}"`],
          error: null,
          verified: false,
          playUrl: null,
        };
        studioJobs.set(jobId, job);

        runIterateV2(ROOT, job, { trackId, feedback, agent: body.agent || 'auto' })
          .then(() => cmdPublish())
          .catch((err) => {
            job.stage = 'error';
            job.error = err.message || String(err);
            job.logs.push(`ERROR: ${job.error}`);
          });

        return sendJson(res, 202, { jobId, trackId, job });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (cleanUrl === '/' && defaultRedirect) {
      res.writeHead(302, { Location: defaultRedirect });
      res.end();
      return;
    }
    let rel = decodeURIComponent(cleanUrl);
    if (rel.endsWith('/')) rel += 'index.html';
    const filePath = path.join(ROOT, rel);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end(`Not found: ${cleanUrl}`);
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const stat = fs.statSync(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(filePath).pipe(res);
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`\n◈ Beat-Anything v2 Studio Ready!`);
    console.log(`  ➜  http://127.0.0.1:${port}${defaultRedirect}\n`);
  });
}

function cmdDoctor() {
  const py = findPythonWithLibrosa();
  const env = buildPortableEnv();
  const ff = spawnSync('which', ['ffmpeg'], { encoding: 'utf8', env });
  const agents = listAvailableAgents();
  console.log('=== Beat-Anything v2 Doctor ===');
  console.log(`Node.js:        ${process.version}`);
  console.log(`Python/Librosa: ${py ? `${py.bin} (librosa ${py.librosa})` : 'MISSING (run: pip install -r requirements.txt)'}`);
  console.log(`FFmpeg:         ${ff.status === 0 ? ff.stdout.trim() : 'MISSING'}`);
  console.log(`Coding Agents:  ${agents.map((a) => `${a.id}:${a.available ? 'OK' : 'not installed'}`).join(' | ')}`);
  console.log(`Style Packs:    ${fs.readdirSync(path.join(ROOT, 'modes/style-packs')).filter((f) => f.endsWith('.json')).sort().join(', ')}`);
  const skillsDir = path.join(ROOT, 'modes/skills');
  const skills = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir).filter((d) => fs.existsSync(path.join(skillsDir, d, 'SKILL.md'))).sort() : [];
  console.log(`Studio Skills:  ${skills.join(', ')} (Modes: native, guided)`);
}

function getFlag(args, name, fallback = null) {
  const idx = args.indexOf(name);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || 'help';

  if (cmd === 'doctor') {
    cmdDoctor();
  } else if (cmd === 'create') {
    const audioInput = args[1];
    if (!audioInput) {
      console.error('Usage: ba create <song.mp3> [--id <slug>] [--style <pack|auto>] [--agent auto|codex|claude|gemini] [--prompt "..."]');
      process.exit(1);
    }
    const audioSourcePath = path.isAbsolute(audioInput) ? audioInput : path.resolve(process.cwd(), audioInput);
    if (!fs.existsSync(audioSourcePath)) {
      console.error(`Audio file not found: ${audioSourcePath}`);
      process.exit(1);
    }
    const sourceName = path.basename(audioSourcePath);
    const stylePackId = getFlag(args, '--style', 'auto');
    const agent = getFlag(args, '--agent', 'auto');
    const userPrompt = getFlag(args, '--prompt', '');
    let trackId = getFlag(args, '--id', null) ? slugify(getFlag(args, '--id')) : slugify(sourceName);
    if (fs.existsSync(path.join(ROOT, 'tracks', trackId)) && !args.includes('--overwrite')) {
      trackId = `${trackId}-${Date.now().toString(36).slice(-4)}`;
    }
    const job = {
      id: `cli-${Date.now().toString(36)}`,
      kind: 'create',
      trackId,
      sourceName,
      stylePack: stylePackId,
      prompt: userPrompt,
      stage: 'analyzing',
      startedAt: Date.now(),
      updatedAt: Date.now(),
      logs: [],
    };
    const origPush = job.logs.push.bind(job.logs);
    job.logs.push = (...items) => {
      for (const it of items) console.log(it);
      return origPush(...items);
    };
    await runFullV2Pipeline(ROOT, job, {
      audioSourcePath,
      sourceName,
      stylePackId,
      userPrompt,
      agent,
      mode: getFlag(args, '--mode', 'native'),
      stopAfter: getFlag(args, '--stop-after', null),
      runCritic: !args.includes('--no-critic'),
      autoPolish: !args.includes('--no-polish'),
    });
    cmdPublish();
    process.exit(job.verified || getFlag(args, '--stop-after', null) ? 0 : 1);
  } else if (cmd === 'mod') {
    const sourceTrackId = args[1];
    if (!sourceTrackId) {
      console.error('Usage: ba mod <track-id> "<mod-brief>" [--id <new-slug>] [--speed <mult>] [--fast] [--agent auto|codex|claude|gemini]');
      process.exit(1);
    }
    const targetId = getFlag(args, '--id', null);
    const speedScale = Number(getFlag(args, '--speed', '1')) || 1;
    const agent = getFlag(args, '--agent', 'auto');
    const fast = args.includes('--fast');
    const noVerify = args.includes('--no-verify');
    const skipFlags = new Set(['--id', '--speed', '--agent']);
    const briefTokens = [];
    for (let i = 2; i < args.length; i++) {
      if (skipFlags.has(args[i])) { i++; continue; }
      if (args[i] === '--fast' || args[i] === '--no-verify') continue;
      briefTokens.push(args[i]);
    }
    const modBrief = briefTokens.join(' ') || 'Overclock remix variant';
    const res = await runModTrack(ROOT, {
      sourceTrackId,
      modBrief,
      targetId,
      speedScale,
      fast,
      agent,
      verify: !noVerify,
      onLog: console.log,
    });
    cmdPublish();
    console.log(`\n✓ Mod ready: tracks/${res.modId} (verified=${res.verified})`);
    process.exit(0);
  } else if (cmd === 'export') {
    const trackId = args[1];
    if (!trackId) {
      console.error('Usage: ba export <track-id> [--format bundle|single-html] [--out <dir>]');
      process.exit(1);
    }
    const format = getFlag(args, '--format', 'bundle');
    const outDir = getFlag(args, '--out', null);
    const res = exportTrack(ROOT, trackId, { format, outDir });
    console.log(`✓ Exported tracks/${trackId} (${res.format}) -> ${res.outputPath}`);
    if (res.note) console.log(`  Note: ${res.note}`);
    process.exit(0);
  } else if (cmd === 'verify') {
    const targets = args.includes('--all')
      ? fs.readdirSync(path.join(ROOT, 'tracks')).filter((d) => fs.existsSync(path.join(ROOT, 'tracks', d, 'manifest.json')))
      : [args[1]];
    let allOk = true;
    for (const id of targets) {
      if (!id) continue;
      console.log(`\n🔍 Verifying v2 tracks/${id} across 8 gates...`);
      const rep = await verifyTrackV2(ROOT, id);
      const g = rep.gates;
      console.log(`   1. blueprint     : ${g.blueprint.pass ? 'PASS' : 'FAIL'} (${g.blueprint.stylePack} · ${g.blueprint.genre})`);
      console.log(`   2. sync          : ${g.sync.pass ? 'PASS' : 'FAIL'} (${g.sync.syncRate}%)`);
      console.log(`   3. groundTruth   : ${g.groundTruth.pass ? 'PASS' : 'FAIL'} (Δ=${g.groundTruth.deltaPct}%)`);
      console.log(`   4. controls      : ${g.controls.pass ? 'PASS' : 'FAIL'} (errors=${g.controls.consoleErrors.length}, hits=${g.controls.autoPlayHits})`);
      console.log(`   5. antiDominance : ${g.antiDominance.pass ? 'PASS' : 'FAIL'} (idleMisses=${g.antiDominance.idleMisses}, health=${g.antiDominance.idleHealth})`);
      console.log(`   6. visuals+gif   : ${g.visuals.pass ? 'PASS' : 'FAIL'} (frames=${g.visuals.frameCount}, gif=${Boolean(g.visuals.previewGif)})`);
      console.log(`   7. visualJudge   : ${g.visualJudge.pass ? 'PASS' : 'FAIL'} (verdict=${g.visualJudge.verdict})`);
      console.log(`   8. mastery       : ${g.mastery.pass ? 'PASS' : 'FAIL'} (Q-Learn=${g.mastery.policies.qLearning.accuracy}% vs Random=${g.mastery.policies.random.accuracy}%)`);
      if (!rep.allPassed) allOk = false;
    }
    cmdPublish();
    process.exit(allOk ? 0 : 1);
  } else if (cmd === 'critic') {
    const id = args[1];
    const agent = getFlag(args, '--agent', 'auto');
    const c = await runVlmArtCritic(ROOT, id, console.log, agent);
    console.log(JSON.stringify(c, null, 2));
    await verifyTrackV2(ROOT, id, { gif: false });
    cmdPublish();
  } else if (cmd === 'iterate') {
    const id = args[1];
    const agent = getFlag(args, '--agent', 'auto');
    const feedback = args.slice(2).filter((x, i, arr) => x !== '--agent' && arr[i - 1] !== '--agent').join(' ');
    const job = { id: 'cli', trackId: id, logs: [], startedAt: Date.now() };
    await runIterateV2(ROOT, job, { trackId: id, feedback, agent });
    cmdPublish();
  } else if (cmd === 'arena') {
    const id = args[1];
    const chart = JSON.parse(fs.readFileSync(path.join(ROOT, 'tracks', id, 'chart.json'), 'utf8'));
    console.log(JSON.stringify(runArena(chart), null, 2));
  } else if (cmd === 'bench') {
    const matchesPerPair = Number(getFlag(args, '--matches', '12')) || 12;
    const trainEpisodes = Number(getFlag(args, '--episodes', '60')) || 60;
    const res = runBeatBenchTournament(ROOT, { matchesPerPair, trainEpisodes });
    fs.writeFileSync(path.join(ROOT, 'bench-results.json'), JSON.stringify(res, null, 2));
    console.log(`\n=== BeatBench Competitive 1v1 Tournament (${res.totalMatches} matches across ${res.arenas.length} arenas) ===`);
    console.log(`Non-saturated: ${res.nonSaturated} | Elo Spread: ${res.eloSpread}\n`);
    for (let i = 0; i < res.leaderboard.length; i++) {
      const r = res.leaderboard[i];
      console.log(`  #${i + 1}  ${r.name.padEnd(20)} | Elo ${String(r.elo).padStart(4)} | WR ${String(r.winRate + '%').padStart(6)} | W/L/D ${r.wins}/${r.losses}/${r.draws} | Parries=${r.parries} Feints=${r.feints}`);
    }
    console.log(`\nSaved bench-results.json`);
  } else if (cmd === 'arena-bench') {
    const matchesPerPair = Number(getFlag(args, '--matches', '8')) || 8;
    const gauntletSeeds = Number(getFlag(args, '--gauntlet', '10')) || 10;
    const res = runRealTimeArenaBenchmark({ matchesPerPair, gauntletSeeds });
    fs.writeFileSync(path.join(ROOT, 'arena-bench.json'), JSON.stringify(res, null, 2));
    console.log(`\n=== Beat-Anything Real-Time Physics Arena Bench (${res.totalPhysicsMatches} matches + ${res.gauntletRuns} gauntlet runs) ===`);
    for (let i = 0; i < res.leaderboard.length; i++) {
      const r = res.leaderboard[i];
      console.log(`  #${i + 1} ${r.name.padEnd(16)} | Elo ${String(r.elo).padStart(4)} | WR ${String(r.winRate + '%').padStart(6)} | Tank ${String(r.tankWinRate + '%').padStart(6)} (Rico=${r.ricochets}) | Soccer ${String(r.soccerWinRate + '%').padStart(6)} (G=${r.goals}) | Gauntlet ${r.gauntletAvgRooms}/10 (${r.gauntletClearRate}% clear)`);
    }
    console.log('\nSaved arena-bench.json');
  } else if (cmd === 'publish') {
    cmdPublish();
  } else if (cmd === 'hub') {
    const portIdx = args.indexOf('--port');
    const port = portIdx > 0 ? Number(args[portIdx + 1]) : 4173;
    startServer(port, '/beathub/');
  } else {
    console.log(`Beat-Anything v2 Studio CLI
Usage:
  ba doctor                                          Check environment, Agents, Style Packs & Skills
  ba create <song.mp3> [--mode native|guided]        Run 5-stage pipeline (codex/claude/gemini)
  ba mod <id> "<brief>" [--speed 1.25] [--fast]      Fork & mod an existing game into a new variant
  ba export <id> [--format bundle|single-html]       Export standalone itch.io bundle or single offline HTML
  ba verify <id> | --all                             Run 8-gate verification + No-Text + preview.gif
  ba critic <id> [--agent auto|codex|claude|gemini]  Run Independent VLM Art & Game-Feel Critic
  ba iterate <id> "<feedback>" [--agent ...]         Run Human-in-the-Loop polish round
  ba arena <id>                                      Run JS deterministic Q-Learning RL benchmark
  ba bench [--matches 12] [--episodes 60]            Run 4-Arena 6-Agent Tactical 1v1 Elo Tournament
  ba arena-bench [--matches 8] [--gauntlet 10]       Run 60fps Tank Wars + Soccer + 10-Room Gauntlet Bench
  ba publish                                         Rebuild registry.json
  ba hub [--port 4173]                               Launch BeatHub + BYOS Remix + Live 5-Stage Studio`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
