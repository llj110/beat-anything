import fs from 'node:fs';
import path from 'node:path';
import { resolveAgent, runAgentPrompt } from './AgentRunner.mjs';
import { verifyTrackV2 } from '../evaluation/verify-v2.mjs';

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

function slugify(s) {
  return String(s || 'mod')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || `mod-${Date.now().toString(36)}`;
}

export async function runModTrack(
  rootDir,
  {
    sourceTrackId,
    modBrief = 'Overclock remix variant',
    targetId = null,
    speedScale = 1.0,
    fast = false,
    agent = 'auto',
    verify = true,
    onLog = console.log,
  }
) {
  const srcDir = path.join(rootDir, 'tracks', sourceTrackId);
  if (!fs.existsSync(path.join(srcDir, 'manifest.json'))) {
    throw new Error(`Parent track not found: tracks/${sourceTrackId}`);
  }

  const modId = targetId ? slugify(targetId) : slugify(`${sourceTrackId}-mod-${Date.now().toString(36).slice(-4)}`);
  const dstDir = path.join(rootDir, 'tracks', modId);
  if (fs.existsSync(dstDir)) throw new Error(`Target track already exists: tracks/${modId}`);

  onLog(`[mod] Cloning tracks/${sourceTrackId} -> tracks/${modId}...`);
  copyDirRecursive(srcDir, dstDir);
  if (fs.existsSync(path.join(dstDir, 'qa'))) {
    for (const f of fs.readdirSync(path.join(dstDir, 'qa'))) {
      if (f === 'critic.json' || f === 'verification.json') {
        fs.renameSync(path.join(dstDir, 'qa', f), path.join(dstDir, 'qa', `parent-${f}`));
      }
    }
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(dstDir, 'manifest.json'), 'utf8'));
  manifest.id = modId;
  manifest.parentTrackId = sourceTrackId;
  manifest.isMod = true;
  manifest.modBrief = modBrief;
  manifest.entry = `/tracks/${modId}/game/index.html`;
  manifest.title = `${manifest.title} · Mod`;
  manifest.titleZh = `${manifest.titleZh || manifest.title} · 模组`;
  if (speedScale !== 1.0) manifest.speedScale = speedScale;
  manifest.createdAt = new Date().toISOString();
  fs.writeFileSync(path.join(dstDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

  const reqPath = path.join(dstDir, 'requirements.json');
  const req = fs.existsSync(reqPath)
    ? JSON.parse(fs.readFileSync(reqPath, 'utf8'))
    : { schemaVersion: '2.0.0', createdAt: new Date().toISOString(), userWords: modBrief, revisions: [] };
  req.parentTrackId = sourceTrackId;
  req.revisions = req.revisions || [];
  req.revisions.push({
    rev: req.revisions.length + 1,
    at: new Date().toISOString(),
    note: `Mod from ${sourceTrackId}: ${modBrief}${speedScale !== 1 ? ` (speed ${speedScale}x)` : ''}`,
  });
  fs.writeFileSync(reqPath, JSON.stringify(req, null, 2));

  if (fast) {
    const htmlPath = path.join(dstDir, 'game/index.html');
    if (fs.existsSync(htmlPath)) {
      let html = fs.readFileSync(htmlPath, 'utf8');
      const badge = `<style>body::after{content:"MOD · ${modBrief.replace(/"/g, '').slice(0, 28)}";position:fixed;right:14px;bottom:14px;z-index:50;padding:4px 10px;border-radius:999px;background:rgba(232,93,63,0.86);color:#0b0b0d;font:700 11px ui-monospace,monospace;pointer-events:none;}body.ba-notext::after{display:none!important;}</style>`;
      if (html.includes('</head>')) html = html.replace('</head>', `${badge}\n</head>`);
      fs.writeFileSync(htmlPath, html);
    }
    if (speedScale !== 1.0) {
      const mainPath = path.join(dstDir, 'game/main.js');
      if (fs.existsSync(mainPath)) {
        const src = fs.readFileSync(mainPath, 'utf8');
        if (src.includes('sdk.init()')) {
          fs.writeFileSync(
            mainPath,
            src.replace('sdk.init();', `sdk.init();\nsdk.setDifficulty('${speedScale >= 1.35 ? 'overclock' : 'master'}');`)
          );
        }
      }
    }
    onLog(`[mod] Applied fast deterministic mod to tracks/${modId}`);
  } else {
    const chosen = resolveAgent(agent);
    const skillPath = path.join(rootDir, 'modes/skills/game-modding/SKILL.md');
    const skillText = fs.existsSync(skillPath) ? fs.readFileSync(skillPath, 'utf8') : '';
    const prompt = [
      `You are modding an existing standalone Beat-Anything game in ${rootDir}.`,
      `Target directory: tracks/${modId} (cloned from tracks/${sourceTrackId}).`,
      `Mod brief: ${modBrief}`,
      speedScale !== 1.0 ? `Requested tempo/difficulty multiplier: ${speedScale}x` : '',
      skillText,
      `Modify tracks/${modId}/game/index.html, tracks/${modId}/game/main.js, and update tracks/${modId}/design/blueprint.json & manifest.json so the mod feels unmistakably distinct while preserving BeatSDK, subpath-relative imports (../../../harness/core/sdk/BeatSDK.js), autoPlay, and body.ba-notext.`,
    ].join('\n\n');
    onLog(`[mod] Invoking ${chosen} to build bespoke mod tracks/${modId}...`);
    await runAgentPrompt({ agent: chosen, rootDir, prompt, onLine: (l) => { if (l.length < 180) onLog(`[mod] ${l}`); } });
  }

  let report = null;
  if (verify) {
    onLog(`[mod] Running 8-gate verification on tracks/${modId}...`);
    report = await verifyTrackV2(rootDir, modId);
  }
  return { modId, trackDir: dstDir, verified: Boolean(report?.allPassed), report };
}
