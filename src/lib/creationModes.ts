export const CREATION_MODES = ['fully-ai', 'ai-assisted', 'indie-human'] as const;

export type CreationMode = (typeof CREATION_MODES)[number];

export interface CreationModeMeta {
  id: CreationMode;
  shortLabel: string;
  fullLabel: string;
  filterLabel: string;
  description: string;
  badgeClass: string;
}

export const CREATION_MODE_META: Record<CreationMode, CreationModeMeta> = {
  'fully-ai': {
    id: 'fully-ai',
    shortLabel: '✦ Fully AI',
    fullLabel: 'Fully AI-Created',
    filterLabel: '✦ Fully AI',
    description: 'Generated end-to-end by AI (code, mechanics, and artwork).',
    badgeClass: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
  },
  'ai-assisted': {
    id: 'ai-assisted',
    shortLabel: '⚡ Human + AI',
    fullLabel: 'Human + AI Assisted',
    filterLabel: '⚡ Human + AI',
    description: 'Created by indie developers with the help of AI tools.',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  'indie-human': {
    id: 'indie-human',
    shortLabel: '◆ Handcrafted',
    fullLabel: 'Indie Handcrafted',
    filterLabel: '◆ Handcrafted',
    description: 'Built by indie creators without AI noted.',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
};

export function getCreationModeMeta(mode?: string): CreationModeMeta {
  if (mode === 'fully-ai' || mode === 'ai-assisted' || mode === 'indie-human') {
    return CREATION_MODE_META[mode];
  }
  return CREATION_MODE_META['ai-assisted'];
}
