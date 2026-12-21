import fs from 'node:fs';
import path from 'node:path';

function copyFileSafe(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function copyDirRewrite(srcDir, dstDir, rewriter) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRewrite(s, d, rewriter);
    } else if (/\.(html|js|mjs|css)$/i.test(entry.name)) {
      const txt = fs.readFileSync(s, 'utf8');
      fs.writeFileSync(d, rewriter(txt, entry.name));
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

export function exportTrack(rootDir, trackId, { format = 'bundle', outDir = null } = {}) {
  const trackDir = path.join(rootDir, 'tracks', trackId);
  if (!fs.existsSync(path.join(trackDir, 'game/index.html'))) {
    throw new Error(`Track not found: tracks/${trackId}`);
  }

  const baseOut = outDir ? path.resolve(rootDir, outDir) : path.join(rootDir, 'exports');
  fs.mkdirSync(baseOut, { recursive: true });

  const mainSrc = fs.readFileSync(path.join(trackDir, 'game/main.js'), 'utf8');
  const usesThree = mainSrc.includes('three.module.js');

  if (format === 'single-html') {
    const indexHtml = fs.readFileSync(path.join(trackDir, 'game/index.html'), 'utf8');
    const manifestJson = fs.readFileSync(path.join(trackDir, 'manifest.json'), 'utf8');
    const analysisJson = fs.readFileSync(path.join(trackDir, 'analysis.json'), 'utf8');
    const chartJson = fs.existsSync(path.join(trackDir, 'chart.json'))
      ? fs.readFileSync(path.join(trackDir, 'chart.json'), 'utf8')
      : '{}';
    const bpJson = fs.existsSync(path.join(trackDir, 'design/blueprint.json'))
      ? fs.readFileSync(path.join(trackDir, 'design/blueprint.json'), 'utf8')
      : '{}';
    const audioB64 = fs.readFileSync(path.join(trackDir, 'audio.mp3')).toString('base64');

    const bundleDir = path.join(baseOut, `${trackId}-standalone`);
    fs.mkdirSync(bundleDir, { recursive: true });

    const sdkAudio = fs.readFileSync(path.join(rootDir, 'harness/core/sdk/BeatAudioFX.js'), 'utf8')
      .replace(/export\s+class\s+/g, 'class ');
    const sdkByos = fs.readFileSync(path.join(rootDir, 'harness/core/sdk/BrowserBeatAnalyzer.js'), 'utf8')
      .replace(/export\s+(async\s+)?function\s+/g, '$1function ');
    const sdkCore = fs.readFileSync(path.join(rootDir, 'harness/core/sdk/BeatSDK.js'), 'utf8')
      .replace(/import\s+\{[^}]+\}\s+from\s+['"][^'"]+['"];?\s*/g, '')
      .replace(/export\s+class\s+/g, 'class ');

    const gameFiles = fs.readdirSync(path.join(trackDir, 'game')).filter((f) => f.endsWith('.js') && f !== 'main.js');
    if (usesThree || gameFiles.length > 0) {
      // Multi-module or Three.js game: emit self-contained itch.io-ready directory bundle alongside launcher note
      const res = exportTrack(rootDir, trackId, { format: 'bundle', outDir: baseOut });
      return { ...res, note: 'Multi-module / Three.js game exported as self-contained web bundle.' };
    }

    const inlinedMain = mainSrc.replace(/import\s+\{[^}]+\}\s+from\s+['"][^'"]*BeatSDK\.js['"];?\s*/g, '');
    const vfsBoot = `
<script>
(() => {
  const VFS = {
    'manifest.json': ${JSON.stringify(manifestJson)},
    'analysis.json': ${JSON.stringify(analysisJson)},
    'chart.json': ${JSON.stringify(chartJson)},
    'blueprint.json': ${JSON.stringify(bpJson)}
  };
  const AUDIO_B64 = "${audioB64}";
  const b64ToBuf = (b64) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  };
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const u = typeof input === 'string' ? input : input?.url || '';
    for (const [k, v] of Object.entries(VFS)) {
      if (u.endsWith('/' + k) || u === k) return new Response(v, { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.endsWith('audio.mp3')) return new Response(b64ToBuf(AUDIO_B64), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
    return origFetch(input, init);
  };
})();
</script>`;

    const inlineModule = `<script type="module">\n${sdkAudio}\n${sdkByos}\n${sdkCore}\n${inlinedMain}\n</script>`;
    let outHtml = indexHtml
      .replace(/href="\.\.\/\.\.\/\.\.\/beathub\/"/g, 'href="https://llj110.github.io/beat-anything/"')
      .replace(/<script[^>]*src="\.\/main\.js"[^>]*><\/script>/i, `${vfsBoot}\n${inlineModule}`);

    const singlePath = path.join(baseOut, `${trackId}.html`);
    fs.writeFileSync(singlePath, outHtml);
    return { format: 'single-html', outputPath: singlePath, sizeBytes: fs.statSync(singlePath).size };
  }

  // format === 'bundle': Self-contained deployable folder (itch.io / Netlify / static host)
  const outBundle = path.join(baseOut, trackId);
  fs.mkdirSync(outBundle, { recursive: true });

  for (const rel of ['audio.mp3', 'analysis.json', 'chart.json', 'manifest.json', 'design/blueprint.json']) {
    const s = path.join(trackDir, rel);
    if (fs.existsSync(s)) copyFileSafe(s, path.join(outBundle, rel));
  }
  for (const sdkFile of ['BeatSDK.js', 'BeatAudioFX.js', 'BrowserBeatAnalyzer.js']) {
    copyFileSafe(
      path.join(rootDir, 'harness/core/sdk', sdkFile),
      path.join(outBundle, 'sdk', sdkFile)
    );
  }
  if (usesThree) {
    for (const tf of ['three.module.js', 'three.core.js']) {
      const s = path.join(rootDir, 'vendor', tf);
      if (fs.existsSync(s)) copyFileSafe(s, path.join(outBundle, 'vendor', tf));
    }
  }

  copyDirRewrite(path.join(trackDir, 'game'), path.join(outBundle, 'game'), (txt) =>
    txt
      .replace(/\.\.\/\.\.\/\.\.\/harness\/core\/sdk\//g, '../sdk/')
      .replace(/\/harness\/core\/sdk\//g, '../sdk/')
      .replace(/\.\.\/\.\.\/\.\.\/vendor\//g, '../vendor/')
      .replace(/href="\.\.\/\.\.\/\.\.\/beathub\/"/g, 'href="https://llj110.github.io/beat-anything/"')
  );

  fs.writeFileSync(
    path.join(outBundle, 'index.html'),
    `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./game/index.html"><script>location.replace('./game/index.html'+location.search);</script>`
  );

  return { format: 'bundle', outputPath: outBundle, usesThree };
}
