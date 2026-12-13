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
    name: 'Cursor Code Editor',
    category: 'Game Coding',
    tagline: 'Write TypeScript, HTML5 Canvas, and WebGL game prototypes dramatically faster.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_CURSOR_URL ||
      'https://www.cursor.com/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Explore Cursor',
    matchKeywords: ['cursor', 'copilot', 'ai-assisted', 'ai', 'vibe', 'llm', 'openai', 'gpt'],
  },
  {
    id: 'claude',
    name: 'Claude by Anthropic',
    category: 'Creative Partner',
    tagline: 'Great for sketching Phaser scenes, level balance math, and rapid single-file game ideas.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_CLAUDE_URL ||
      'https://claude.ai/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Try Claude',
    matchKeywords: ['claude', 'anthropic', 'sonnet', 'llm', 'ai'],
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs Sound Effects',
    category: 'Game Audio & SFX',
    tagline: 'Design crisp browser game sound effects, UI clicks, and character audio in seconds.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_ELEVENLABS_URL ||
      'https://elevenlabs.io/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Create SFX',
    matchKeywords: ['suno', 'audio', 'sound', 'music', 'phaser', 'canvas', 'html5'],
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Pages',
    category: 'Free Web Hosting',
    tagline: 'Host static HTML5, WebGPU, and WebAssembly games globally with fast edge speeds.',
    url:
      import.meta.env.PUBLIC_AFFILIATE_CLOUDFLARE_URL ||
      'https://pages.cloudflare.com/?utm_source=vibearcade&utm_medium=affiliate',
    ctaLabel: 'Host Free',
    matchKeywords: ['webgpu', 'wasm', 'webassembly', 'rust', 'vite', 'vercel', 'tailwind', 'react'],
  },
  {
    id: 'supabase',
    name: 'Supabase',
    category: 'Leaderboards & Saves',
    tagline: 'Add Postgres high-score tables, daily seeds, and multiplayer rooms without building a backend.',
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
