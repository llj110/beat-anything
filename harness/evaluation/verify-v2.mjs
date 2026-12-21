#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { verifyChartMath } from './verify-chart-math.mjs';
import { BeatEnv } from '../agent-api/js/BeatEnv.mjs';
import { runArena } from '../agent-api/baselines/arena.mjs';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export function computeBuildId(trackDir) {
  const hash = crypto.createHash('sha256');
  for (const rel of ['game/index.html', 'game/main.js', 'design/blueprint.json', 'manifest.json', 'chart.json']) {
    const p = path.join(trackDir, rel);
    if (fs.existsSync(p)) hash.update(fs.readFileSync(p));
  }
  return hash.digest('hex').slice(0, 10);
}

export function checkBlueprintSpec(trackDir) {
  const bpPath = path.join(trackDir, 'design/blueprint.json');
  if (!fs.existsSync(bpPath)) {
    return { pass: false, reason: 'Missing design/blueprint.json' };
  }
  try {
    const bp = JSON.parse(fs.readFileSync(bpPath, 'utf8'));
    const hasFields = Boolean(bp.title && bp.stylePack && bp.genre && bp.coreLoop && bp.foleyPlan && bp.antiDominanceRule);
    const serialized = JSON.stringify(bp).toLowerCase();
    const bannedClone = serialized.includes('4-lane highway') && !serialized.includes('not a 4-lane');
    return {
      pass: hasFields && !bannedClone,
      stylePack: bp.stylePack || 'custom',
      genre: bp.genre || 'unknown',
      hasAllFields: hasFields,
    };
  } catch (e) {
    return { pass: false, reason: e.message };
  }
}

export function findChromeBinary() {
  if (process.env.BA_CHROME_PATH && fs.existsSync(process.env.BA_CHROME_PATH)) {
    return process.env.BA_CHROME_PATH;
  }
  // Prefer isolated Playwright chrome-headless-shell FIRST so macOS never touches the user's Google Chrome.app!
  const cacheDir = path.join(process.env.HOME || '', 'Library/Caches/ms-playwright');
  if (fs.existsSync(cacheDir)) {
    const dirs = fs.readdirSync(cacheDir).filter((d) => d.startsWith('chromium')).sort().reverse();
    for (const d of dirs) {
      for (const sub of [
        'chrome-headless-shell-mac-arm64/chrome-headless-shell',
        'chrome-headless-shell-mac-x64/chrome-headless-shell',
        'chrome-headless-shell-linux64/chrome-headless-shell',
      ]) {
        const full = path.join(cacheDir, d, sub);
        if (fs.existsSync(full)) return full;
      }
    }
  }
  const candidates = [
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return undefined;
}

function findFfmpeg() {
  const home = process.env.HOME || '';
  const envPath = `${home}/opt/anaconda3/bin:${home}/miniconda3/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}`;
  const res = spawnSync('which', ['ffmpeg'], { encoding: 'utf8', env: { ...process.env, PATH: envPath } });
  return res.status === 0 ? res.stdout.trim() : null;
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      let rel = decodeURIComponent(cleanUrl);
      if (rel.endsWith('/')) rel += 'index.html';
      const filePath = path.join(rootDir, rel);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function bufferDiffRatio(a, b) {
  let diff = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) diff++;
  return n > 0 ? diff / n : 0;
}

export async function verifyTrackV2(rootDir, trackId, options = {}) {
  const trackDir = path.join(rootDir, 'tracks', trackId);
  const qaDir = path.join(trackDir, 'qa');
  const framesDir = path.join(qaDir, '_gif_frames');
  fs.mkdirSync(qaDir, { recursive: true });

  const manifest = JSON.parse(fs.readFileSync(path.join(trackDir, 'manifest.json'), 'utf8'));
  const analysis = JSON.parse(fs.readFileSync(path.join(trackDir, 'analysis.json'), 'utf8'));
  const chart = JSON.parse(fs.readFileSync(path.join(trackDir, 'chart.json'), 'utf8'));
  const buildId = computeBuildId(trackDir);

  const blueprintGate = checkBlueprintSpec(trackDir);
  const mathRes = verifyChartMath(analysis, chart);

  // Gate 8: Deterministic Replay & RL Arena Mastery
  const envA = new BeatEnv(chart, { seed: 777 });
  const envB = new BeatEnv(chart, { seed: 777 });
  while (!envA.done) {
    const act = Math.floor(envA.t * 10) % 4 === 0 ? 1 : 0;
    envA.step(act);
    envB.step(act);
  }
  const deterministic = JSON.stringify(envA.getMetrics()) === JSON.stringify(envB.getMetrics());
  const arena = runArena(chart, { episodes: 22 });
  const masteryPass = deterministic && arena.policies.qLearning.accuracy >= 75 && arena.masteryGain >= 40;

  const { server, port } = await startStaticServer(rootDir);
  const consoleErrors = [];
  let controlsPass = false;
  let antiDominancePass = false;
  let visualsPass = false;
  let visualJudgePass = false;
  let controlsDetails = {};
  let antiDominanceDetails = {};
  let visualsDetails = {};
  let visualJudgeDetails = {};
  let gifGenerated = false;

  let browser;
  try {
    const launchOpts = {
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
    };
    const chromeBin = findChromeBinary();
    if (chromeBin) launchOpts.executablePath = chromeBin;
    browser = await chromium.launch(launchOpts);

    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    page.on('response', (res) => { if (res.status() >= 400) consoleErrors.push(`HTTP ${res.status()} ${res.url()}`); });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));

    const entryPath = manifest.entry || `game/index.html`;
    const url = `http://127.0.0.1:${port}/tracks/${encodeURIComponent(trackId)}/${entryPath}?auto=1`;
    await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
    await page.waitForFunction(() => window.__BA_GAME__ && window.__BA_GAME__.getState().state === 'ready', null, { timeout: 15000 });

    // Capture Title screen
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(qaDir, 'shot-title.png') });

    // Start via #ba-start-btn (or Space fallback)
    const startBtn = page.locator('#ba-start-btn');
    if (await startBtn.count()) await startBtn.click();
    else await page.keyboard.press('Space');
    await page.waitForTimeout(350);
    const sPlay = await page.evaluate(() => window.__BA_GAME__.getState());

    // Pause -> Resume
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const sPause = await page.evaluate(() => window.__BA_GAME__.getState());
    await page.keyboard.press('Escape');
    await page.waitForTimeout(180);
    const sResume = await page.evaluate(() => window.__BA_GAME__.getState());

    // Verse screenshot
    const verseSec = (analysis.sections || []).find((s) => s.label === 'verse' || s.label === 'intro') || { start: 4 };
    const verseT = Math.min(analysis.meta.duration - 6, verseSec.start + 3.5);
    await page.evaluate((t) => window.__BA_GAME__.seek(t), verseT);
    await page.waitForTimeout(750);
    const verseBuf = await page.screenshot({ path: path.join(qaDir, 'shot-verse.png') });

    // Drop section + animated preview.gif frames
    const dropT = analysis.drops?.[0]?.t
      ? Math.min(analysis.meta.duration - 5, analysis.drops[0].t + 1.5)
      : Math.min(24, analysis.meta.duration * 0.45);
    await page.evaluate((t) => window.__BA_GAME__.seek(t), dropT);
    await page.waitForTimeout(550);

    const makeGif = options.gif !== false;
    if (makeGif) {
      fs.rmSync(framesDir, { recursive: true, force: true });
      fs.mkdirSync(framesDir, { recursive: true });
    }
    let buf1 = null;
    let buf2 = null;
    const nFrames = makeGif ? 8 : 2;
    for (let f = 0; f < nFrames; f++) {
      await page.waitForTimeout(170);
      const b = await page.screenshot(
        makeGif ? { path: path.join(framesDir, `f_${String(f).padStart(2, '0')}.png`) } : undefined
      );
      if (f === 0) buf1 = b;
      if (f === Math.floor(nFrames / 2)) {
        fs.writeFileSync(path.join(qaDir, 'shot-drop.png'), b);
        buf2 = b;
      }
    }

    const sAfterDrop = await page.evaluate(() => window.__BA_GAME__.getState());

    // Sample real composited screenshot pixels
    const canvasMetrics = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 90;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 160, 90);
      const data = g.getImageData(0, 0, 160, 90).data;
      let lumSum = 0, lumSq = 0, satSum = 0, nonDark = 0;
      const n = 160 * 90;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i] / 255, gr = data[i + 1] / 255, b = data[i + 2] / 255;
        const lum = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
        const mx = Math.max(r, gr, b), mn = Math.min(r, gr, b);
        lumSum += lum;
        lumSq += lum * lum;
        satSum += mx > 0.01 ? (mx - mn) / mx : 0;
        if (lum > 0.05) nonDark++;
      }
      const meanLum = lumSum / n;
      const stdLum = Math.sqrt(Math.max(0, lumSq / n - meanLum * meanLum));
      return {
        meanLum: Number(meanLum.toFixed(3)),
        contrastStd: Number(stdLum.toFixed(3)),
        colorfulness: Number((satSum / n).toFixed(3)),
        litCoverage: Number((nonDark / n).toFixed(3)),
      };
    }, buf2.toString('base64'));

    // NO-TEXT screenshot (`setNoText(true)`)
    await page.evaluate(() => window.__BA_GAME__.setNoText(true));
    await page.waitForTimeout(140);
    const noTextBuf = await page.screenshot({ path: path.join(qaDir, 'shot-notext.png') });
    await page.evaluate(() => window.__BA_GAME__.setNoText(false));

    // Gate 5: ANTI-DOMINANCE IDLE TEST (zero inputs for 3.0s during active Drop!)
    await page.evaluate((t) => {
      window.__BA_GAME__.restart();
      window.__BA_GAME__.setAutoPlay(false);
      window.__BA_GAME__.seek(t);
    }, dropT);
    await page.waitForTimeout(3000);
    const sIdle = await page.evaluate(() => window.__BA_GAME__.getState());

    // Restart check
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(180);
    const sRestart = await page.evaluate(() => window.__BA_GAME__.getState());

    // Pack preview.gif
    const ffmpegBin = findFfmpeg();
    if (makeGif && ffmpegBin) {
      const palettePath = path.join(framesDir, 'pal.png');
      const gifOut = path.join(qaDir, 'preview.gif');
      const p1 = spawnSync(
        ffmpegBin,
        ['-y', '-framerate', '6', '-i', path.join(framesDir, 'f_%02d.png'), '-vf', 'scale=480:-1:flags=lanczos,palettegen=max_colors=96', palettePath],
        { stdio: 'ignore' }
      );
      if (p1.status === 0) {
        const p2 = spawnSync(
          ffmpegBin,
          ['-y', '-framerate', '6', '-i', path.join(framesDir, 'f_%02d.png'), '-i', palettePath, '-lavfi', 'scale=480:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4', gifOut],
          { stdio: 'ignore' }
        );
        gifGenerated = p2.status === 0 && fs.existsSync(gifOut);
      }
      fs.rmSync(framesDir, { recursive: true, force: true });
    }

    const animDiff = bufferDiffRatio(buf1, buf2);
    const verseDropDiff = bufferDiffRatio(verseBuf, buf2);
    const autoHits = sAfterDrop.hits || 0;
    const idleMisses = sIdle.misses || 0;
    const idleHealth = sIdle.health ?? 100;

    controlsDetails = {
      consoleErrors,
      startedState: sPlay.state,
      pausedState: sPause.state,
      resumedState: sResume.state,
      restartedTime: sRestart.songTime,
      autoPlayHits: autoHits,
    };
    controlsPass =
      consoleErrors.length === 0 &&
      sPlay.state === 'playing' &&
      sPause.state === 'paused' &&
      sResume.state === 'playing' &&
      sRestart.state === 'playing' &&
      sRestart.songTime < 2.5 &&
      autoHits >= 1;

    antiDominanceDetails = {
      idleDurationSec: 3.0,
      idleMisses,
      idleHits: sIdle.hits || 0,
      idleHealth,
      autoPlayHits: autoHits,
      verdict: idleMisses >= 1 || idleHealth < 98 ? 'non-degenerate' : 'too-forgiving',
    };
    antiDominancePass = idleMisses >= 1 || idleHealth < 98;

    visualsDetails = {
      frameCount: sAfterDrop.frameCount,
      animationByteDiffRatio: Number(animDiff.toFixed(4)),
      verseToDropDiffRatio: Number(verseDropDiff.toFixed(4)),
      noTextBytes: noTextBuf.length,
      previewGif: (gifGenerated || fs.existsSync(path.join(qaDir, 'preview.gif'))) ? 'qa/preview.gif' : null,
      screenshots: ['qa/shot-title.png', 'qa/shot-verse.png', 'qa/shot-drop.png', 'qa/shot-notext.png'],
    };
    visualsPass = sAfterDrop.frameCount >= 10 && animDiff > 0.04 && buf2.length > 18000 && noTextBuf.length > 15000;

    // Incorporate VLM critic receipt if present
    const criticPath = path.join(qaDir, 'critic.json');
    const critic = fs.existsSync(criticPath) ? JSON.parse(fs.readFileSync(criticPath, 'utf8')) : null;
    const pixelOk = visualsPass && verseDropDiff > 0.08 && canvasMetrics.litCoverage >= 0.25 && canvasMetrics.contrastStd >= 0.05;
    let criticOk = true;
    if (critic) {
      const dims = [critic.aesthetics, critic.originality, critic.mechanicDepth, critic.noTextClarity, critic.dropSpectacle]
        .filter((x) => typeof x === 'number');
      const avg = dims.length ? dims.reduce((a, b) => a + b, 0) / dims.length : 0;
      const strongAvg =
        avg >= 7.5 &&
        (critic.aesthetics ?? 0) >= 8 &&
        (critic.originality ?? 0) >= 7 &&
        (critic.mechanicDepth ?? 7) >= 7 &&
        (critic.dropSpectacle ?? 0) >= 7 &&
        (critic.noTextClarity ?? 0) >= 6;
      criticOk = critic.verdict === 'approve' || strongAvg;
    }

    visualJudgeDetails = {
      pass: pixelOk && criticOk,
      verdict: pixelOk && criticOk ? 'approve' : 'revise',
      canvasMetrics,
      verseToDropShift: Number(verseDropDiff.toFixed(4)),
      vlmCritic: critic,
    };
    visualJudgePass = pixelOk && criticOk;
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  const allPassed =
    blueprintGate.pass &&
    mathRes.sync.pass &&
    mathRes.groundTruth.pass &&
    controlsPass &&
    antiDominancePass &&
    visualsPass &&
    visualJudgePass &&
    masteryPass;

  const report = {
    trackId,
    buildId,
    version: '2.0.0',
    stylePack: manifest.stylePack || blueprintGate.stylePack,
    title: manifest.title,
    verifiedAt: new Date().toISOString(),
    allPassed,
    gates: {
      blueprint: blueprintGate,
      sync: mathRes.sync,
      groundTruth: mathRes.groundTruth,
      controls: { pass: controlsPass, ...controlsDetails },
      antiDominance: { pass: antiDominancePass, ...antiDominanceDetails },
      visuals: { pass: visualsPass, ...visualsDetails },
      visualJudge: visualJudgeDetails,
      mastery: {
        pass: masteryPass,
        deterministic,
        masteryGain: arena.masteryGain,
        policies: arena.policies,
        learningCurve: arena.learningCurve,
      },
    },
  };

  fs.writeFileSync(path.join(qaDir, 'verification.json'), JSON.stringify(report, null, 2));
  return report;
}
