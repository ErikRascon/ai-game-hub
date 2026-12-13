import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const games = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/games' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    genre: z.enum([
      'Bullet Heaven',
      'Incremental & Idle',
      'Roguelike Deckbuilder',
      'Browser MMO & .io',
      'Retro & RPG',
      'Strategy & Simulation',
      'Puzzle & Daily',
    ]),
    hostingType: z.enum(['external', 'self-hosted']),
    playUrl: z.string(),
    aiStack: z.array(z.string()),
    engine: z.string(),
    requiresWebGPU: z.boolean().default(false),
    editorScore: z.number().min(1).max(10),
    releaseDate: z.coerce.date(),
    featured: z.boolean().default(false),
    sponsorLabel: z.string().optional(),
    embedUrl: z.string().optional(),
    coverImage: z.string().optional(),
    creationMode: z
      .enum(['fully-ai', 'ai-assisted', 'indie-human'])
      .default('ai-assisted'),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    gameId: z.string(),
    guideType: z.enum(['Tier List', 'Build Guide', 'Beginner Walkthrough', 'Roundup']),
    updatedDate: z.coerce.date(),
    description: z.string(),
  }),
});

export const collections = { games, guides };
