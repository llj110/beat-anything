export const LLM_PROVIDERS = {
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek (deepseek-chat)',
    baseUrl: 'https://api.deepseek.com/v1/chat/completions',
    defaultModel: 'deepseek-chat',
    envKey: 'DEEPSEEK_API_KEY',
  },
  openai: {
    id: 'openai',
    label: 'OpenAI GPT (gpt-4o-mini)',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    envKey: 'OPENAI_API_KEY',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini (gemini-2.5-flash)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'gemini-2.5-flash',
    envKey: 'GEMINI_API_KEY',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter (Claude / GPT / DeepSeek / Gemini)',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'anthropic/claude-3.5-haiku',
    envKey: 'OPENROUTER_API_KEY',
  },
};

export function buildSpatialPrompt(gameMode, snapshot, unitIdx) {
  if (gameMode === 'tanks') {
    const me = snapshot.tanks[unitIdx];
    const enemies = snapshot.tanks
      .filter((t) => t.alive && t.idx !== unitIdx)
      .map((e) => ({ id: e.id, x: Math.round(e.x), y: Math.round(e.y), hp: Math.round(e.hp), weapon: e.weapon }));
    const crates = snapshot.powerups.map((p) => ({ kind: p.kind, x: Math.round(p.x), y: Math.round(p.y) }));
    return [
      `You are tactical AI commander for tank "${me.name}" in Beat Tank Wars (960x624 arena, storm radius=${Math.round(snapshot.stormRadius)}).`,
      `State: me={x:${Math.round(me.x)},y:${Math.round(me.y)},hp:${Math.round(me.hp)},shield:${Math.round(me.shield)},weapon:"${me.weapon}"}, enemies=${JSON.stringify(enemies)}, crates=${JSON.stringify(crates)}.`,
      `Return ONLY compact JSON: {"targetX":number,"targetY":number,"priorityEnemy":"id","fire":boolean,"dash":boolean,"thought":"<=6 words tactical callout"}`,
    ].join('\n');
  }
  const me = snapshot.players[unitIdx];
  const b = snapshot.ball;
  const oppGoalX = me.team === 0 ? 950 : 10;
  return [
    `You are tactical AI commander for "${me.name}" (team ${me.team + 1}, attackGoalX=${oppGoalX}) in Beat Striker Soccer (960x580).`,
    `Score=${snapshot.score[0]}-${snapshot.score[1]}, me={x:${Math.round(me.x)},y:${Math.round(me.y)},boost:${Math.round(me.boost)}}, ball={x:${Math.round(b.x)},y:${Math.round(b.y)},vx:${Math.round(b.vx)},vy:${Math.round(b.vy)}}.`,
    `Return ONLY compact JSON: {"targetX":number,"targetY":number,"fire":boolean,"dash":boolean,"thought":"<=6 words tactical callout"}`,
  ].join('\n');
}

export function parseDirectiveJson(rawText) {
  const txt = String(rawText || '');
  const m = txt.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const d = JSON.parse(m[0]);
    return {
      targetX: Number.isFinite(Number(d.targetX)) ? Number(d.targetX) : undefined,
      targetY: Number.isFinite(Number(d.targetY)) ? Number(d.targetY) : undefined,
      priorityEnemy: d.priorityEnemy ? String(d.priorityEnemy) : undefined,
      fire: Boolean(d.fire),
      dash: Boolean(d.dash),
      thought: d.thought ? String(d.thought).slice(0, 44) : '',
    };
  } catch (_) {
    return null;
  }
}

export async function queryLLMCommander({ provider = 'deepseek', apiKey, model, baseUrl, prompt, timeoutMs = 4500 }) {
  const cfg = LLM_PROVIDERS[provider] || LLM_PROVIDERS.deepseek;
  const endpoint = baseUrl || cfg.baseUrl;
  const chosenModel = model || cfg.defaultModel;
  if (!apiKey) throw new Error(`Missing API key for provider "${provider}"`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: chosenModel,
        temperature: 0.35,
        max_tokens: 90,
        messages: [
          { role: 'system', content: 'Output strictly valid JSON with no markdown fences.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    return parseDirectiveJson(content);
  } finally {
    clearTimeout(timer);
  }
}
