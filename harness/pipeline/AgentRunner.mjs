import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

export function buildPortableEnv() {
  const home = os.homedir();
  const extraPaths = [
    process.env.BA_BIN_DIR,
    path.join(home, 'opt/anaconda3/bin'),
    path.join(home, 'anaconda3/bin'),
    path.join(home, 'miniconda3/bin'),
    path.join(home, '.local/bin'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
  ].filter(Boolean);
  const mergedPath = [...extraPaths, process.env.PATH || ''].join(path.delimiter);
  return { ...process.env, PATH: mergedPath };
}

export function findPythonWithLibrosa() {
  const home = os.homedir();
  const candidates = [
    process.env.BA_PYTHON,
    path.join(process.cwd(), '.venv/bin/python'),
    path.join(home, 'opt/anaconda3/bin/python'),
    path.join(home, 'miniconda3/bin/python'),
    path.join(home, 'anaconda3/bin/python'),
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    'python3',
    'python',
  ].filter(Boolean);

  const env = buildPortableEnv();
  for (const py of candidates) {
    if (py.includes(path.sep) && !fs.existsSync(py)) continue;
    const res = spawnSync(py, ['-c', 'import librosa, numpy; print(librosa.__version__)'], {
      encoding: 'utf8',
      env,
    });
    if (res.status === 0) return { bin: py, librosa: res.stdout.trim() };
  }
  return null;
}

const AGENT_DEFS = [
  { id: 'codex', name: 'OpenAI Codex CLI', bin: 'codex', versionArgs: ['--version'] },
  { id: 'claude', name: 'Claude Code CLI', bin: 'claude', versionArgs: ['--version'] },
  { id: 'gemini', name: 'Gemini CLI', bin: 'gemini', versionArgs: ['--version'] },
];

export function listAvailableAgents() {
  const env = buildPortableEnv();
  return AGENT_DEFS.map((a) => {
    const res = spawnSync(a.bin, a.versionArgs, { encoding: 'utf8', env, timeout: 4000 });
    const available = res.status === 0;
    const version = available ? (res.stdout || res.stderr || '').trim().split(/\r?\n/)[0] : null;
    return { id: a.id, name: a.name, bin: a.bin, available, version };
  });
}

export function resolveAgent(preferred = 'auto') {
  const req = String(preferred || process.env.BA_AGENT || 'auto').toLowerCase();
  const all = listAvailableAgents();
  if (req !== 'auto') {
    const found = all.find((a) => a.id === req);
    if (!found || !found.available) {
      throw new Error(
        `Requested Coding Agent "${req}" is not installed on PATH. Available: ${
          all.filter((x) => x.available).map((x) => x.id).join(', ') || 'none'
        }. Install Codex CLI, Claude Code, or Gemini CLI first.`
      );
    }
    return found.id;
  }
  const first = all.find((a) => a.available);
  if (!first) {
    throw new Error(
      'No supported Coding Agent CLI found (codex / claude / gemini). Install one and sign in, then re-run `ba doctor`.'
    );
  }
  return first.id;
}

export function runAgentPrompt({ agent = 'auto', rootDir, prompt, images = [], onLine = () => {} }) {
  const chosen = resolveAgent(agent);
  const env = buildPortableEnv();
  const validImages = (images || []).filter((p) => p && fs.existsSync(p));

  let cmd = chosen;
  let args = [];

  if (chosen === 'codex') {
    args = ['exec', '-s', 'workspace-write', '--skip-git-repo-check', '--ephemeral', '-C', rootDir];
    for (const img of validImages) args.push('-i', img);
    args.push('--', prompt);
  } else if (chosen === 'claude') {
    const imgBlock = validImages.length
      ? `\n\nIMPORTANT — Inspect these local screenshot files with your Read tool before making judgments/edits:\n${validImages.map((p) => `- ${p}`).join('\n')}`
      : '';
    args = [
      '-p',
      `${prompt}${imgBlock}`,
      '--permission-mode',
      'acceptEdits',
      '--allowedTools',
      'Bash,Read,Edit,Write,Glob,Grep',
    ];
  } else if (chosen === 'gemini') {
    const imgBlock = validImages.length
      ? `\n\nInspect these local screenshot files:\n${validImages.map((p) => `@${path.relative(rootDir, p)}`).join('\n')}`
      : '';
    args = ['-p', `${prompt}${imgBlock}`, '--approval-mode', 'auto_edit'];
  }

  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: rootDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const handle = (chunk) => {
      for (const line of chunk.toString('utf8').split(/\r?\n/)) {
        if (line.trim()) onLine(line);
      }
    };
    child.stdout.on('data', handle);
    child.stderr.on('data', handle);
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ agent: chosen });
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}
