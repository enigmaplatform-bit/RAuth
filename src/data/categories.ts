import type { ArticleCategory, ArticleSourceType } from '../types';

export const CHIP_CATEGORIES = [
  'All',
  'Gaming',
  'Pokémon',
  'AI',
  'Drop shipping',
  'Podcasts',
  'Music',
  'HTML',
  'Mixes',
  'Mods',
  'Live',
  'Ideas',
  'Data Structures',
  'Cars',
  'Recently uploaded',
  'New to you'
] as const;

export const EXPLORE_CATEGORIES = [
  'All',
  'Singing & Dancing',
  'Comedy',
  'Sports',
  'Anime & Comics',
  'Relationship',
  'Shows',
  'Lipsync',
  'Daily Life',
  'Beauty Care',
  'Games',
  'Society',
  'Outfit',
  'Cars',
  'Food',
  'Animals',
  'Family',
  'Drama',
  'Fitness & Health',
  'Education',
  'Technology'
] as const;

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'All',
  'Independent Media',
  'World News',
  'Technology',
  'Science & Climate',
  'Culture & Music',
  'Business & Economy',
  'Investigations',
  'Opinion & Essays'
];

export const ARTICLE_SOURCE_TYPES: ArticleSourceType[] = [
  'All Sources',
  'Independent Media',
  'Global Wire',
  'Investigative Desk',
  'Tech & Science',
  'Cultural Journal'
];
