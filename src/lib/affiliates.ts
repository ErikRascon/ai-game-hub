export interface AffiliateTool {
  id: string;
  name: string;
  category: string;
  tagline: string;
  url: string;
  ctaLabel: string;
  matchKeywords: string[];
}

const AFFILIATE_CATALOG: AffiliateTool[] = [
  {
    id: 'cursor',
    name: 'Cursor AI Code Editor',
    category: 'AI Coding',
    tagline: 'Ship playable TypeScript, Canvas, and WebGL games 5x faster with multi-file AI edits.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_CURSOR_URL ||
      'https://www.cursor.com/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Try Cursor',
    matchKeywords: ['cursor', 'copilot', 'ai-assisted', 'ai', 'vibe', 'llm', 'openai', 'gpt'],
  },
  {
    id: 'claude',
    name: 'Claude by Anthropic',
    category: 'AI Game Design',
    tagline: 'Generate clean Phaser scenes, shaders, balancing math, and single-file prototypes.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_CLAUDE_URL ||
      'https://claude.ai/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Build with Claude',
    matchKeywords: ['claude', 'anthropic', 'sonnet', 'llm', 'ai'],
  },
  {
    id: 'gemini',
    name: 'Google AI Studio (Gemini)',
    category: 'AI & Multimodal',
    tagline: 'Fast multimodal models for procedural quests, dialogue, and automated game balancing.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_GEMINI_URL ||
      'https://aistudio.google.com/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Open AI Studio',
    matchKeywords: ['gemini', 'google', 'ai', 'llm'],
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs Sound Effects',
    category: 'AI Audio & SFX',
    tagline: 'Create custom browser game sound effects, UI clicks, and boss voiceovers in seconds.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_ELEVENLABS_URL ||
      'https://elevenlabs.io/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Generate SFX',
    matchKeywords: ['suno', 'audio', 'sound', 'music', 'phaser', 'canvas', 'html5'],
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Pages & Workers',
    category: 'Zero-Cost Hosting',
    tagline: 'Deploy static HTML5, WebGPU, and WASM browser games globally with unlimited bandwidth.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_CLOUDFLARE_URL ||
      'https://pages.cloudflare.com/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Deploy Free',
    matchKeywords: ['webgpu', 'wasm', 'webassembly', 'rust', 'vite', 'vercel', 'tailwind', 'react'],
  },
  {
    id: 'supabase',
    name: 'Supabase for Game Backends',
    category: 'Leaderboards & Saves',
    tagline: 'Add Postgres high scores, daily challenge seeds, and realtime multiplayer rooms in minutes.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_SUPABASE_URL ||
      'https://supabase.com/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Start Free',
    matchKeywords: ['mmo', 'multiplayer', 'daily', 'supabase', 'leaderboard', 'typescript', 'three'],
  },
];

export function getRecommendedTools(
  aiStack: string[],
  engine: string,
  requiresWebGPU: boolean,
  limit = 3
): AffiliateTool[] {
  const haystack = [...aiStack, engine, requiresWebGPU ? 'webgpu' : '']
    .join(' ')
    .toLowerCase();

  const scored = AFFILIATE_CATALOG.map((tool) => {
    const score = tool.matchKeywords.reduce(
      (sum, keyword) => sum + (haystack.includes(keyword) ? 1 : 0),
      0
    );
    return { tool, score };
  }).sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.tool);
}
