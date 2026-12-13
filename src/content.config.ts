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

const episodes = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/episodes' }),
  schema: z.object({
    title: z.string(),
    channel: z.enum([
      'anime-pulse',
      'arcade-news',
      'ai-tech-wire',
      'internet-culture',
      'science-future',
    ]),
    publishedDate: z.coerce.date(),
    durationSeconds: z.number().min(15).max(300),
    formatStyle: z.string(),
    hook: z.string(),
    summary: z.string(),
    relatedGameId: z.string().optional(),
    coverImage: z.string().optional(),
    audioUrl: z.string().optional(),
    sources: z.array(
      z.object({
        label: z.string(),
        url: z.string(),
      })
    ),
    scenes: z
      .array(
        z.object({
          heading: z.string(),
          caption: z.string(),
          narration: z.string(),
          statBadge: z.string().optional(),
          durationSec: z.number().min(3).max(30),
          accentColor: z.string().optional(),
        })
      )
      .min(3),
  }),
});

export const collections = { games, guides, episodes };
