import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Radio,
  Eye,
  Volume2,
  VolumeX,
  Check,
  MessageSquare,
  Swords,
  Flag
} from 'lucide-react';
import { LandscapeStream, ThemeConfig, TwitchStream } from '../types';
import { getLandscapeStreams } from '../data/api';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';
import { StreamLiveVideoPlayer } from './StreamLiveVideoPlayer';
import { StreamLiveChat, LocalLiveChatMessage } from './StreamLiveChat';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';

interface LiveEventItem {
  id: string;
  tag: string;
  title: string;
  hostName: string;
  hostAvatar: string;
  hostFollowers: string;
  date: string;
  time: string;
}

interface StreamItem {
  id: string;
  hostId?: string;
  title: string;
  streamerName: string;
  streamerAvatar: string;
  verified?: boolean;
  game: string;
  viewers: string;
  thumbnail: string;
  videoPreviewUrl?: string;
  tags?: string[];
  isRedLiveDot?: boolean;
  streamCallId?: string | null;
  streamCallType?: string | null;
  streamChatCid?: string | null;
  slowModeSeconds?: number;
  bannedWords?: string[];
}

interface RecommendedCategory {
  id: string;
  title: string;
  poster: string;
  viewers: string;
  tags?: string[];
}

const CATEGORY_TICKER = [
  { name: 'Garena Free Fire', viewers: '76.5k watching' },
  { name: 'Fortnite', viewers: '36.6k watching' },
  { name: 'Minecraft', viewers: '26.6k watching' },
  { name: 'Chats', viewers: '1850.6k watching' },
  { name: 'VALORANT', viewers: '7,519 watching' },
  { name: 'Call of Duty', viewers: '12.3k watching' },
  { name: 'League of Legends', viewers: '4,875 watching' },
  { name: 'Outdoors', viewers: '572.7k watching' },
  { name: 'Apex Legends', viewers: '2,157 watching' }
];

const FILTER_PILLS = [
  'For You',
  'Following',
  'Gaming',
  'Lifestyle',
  'Garena Free Fire',
  'Fortnite',
  'Minecraft',
  'Call of Duty',
  'VALORANT',
  'League of Legends',
  'Apex Legends',
  'Marvel Rivals',
  'PUBG: BATTLEGROUNDS'
];

export interface KickTheaterStream {
  id: string;
  hostId?: string;
  streamerName: string;
  streamerAvatar: string;
  title: string;
  viewers: string;
  category: string;
  language: string;
  hallBadge: string;
  videoUrl: string;
  posterUrl: string;
  battleId: string;
  battleTitle: string;
  streamCallId?: string | null;
  streamCallType?: string | null;
  streamChatCid?: string | null;
  slowModeSeconds?: number;
  bannedWords?: string[];
}

const DEMO_KICK_THEATER_STREAMS: KickTheaterStream[] = [
  {
    id: 'theater-maj',
    streamerName: 'messymaj',
    streamerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    title: 'Another Funky Day w/ Unik',
    viewers: '3.8K',
    category: 'IRL',
    language: 'English',
    hallBadge: 'Messy Maj Hall...',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-living-room-with-a-modern-interior-design-41552-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
    battleId: 'battle-apex-showdown',
    battleTitle: 'Creator Arena Clashes & High-Stakes Duel'
  },
  {
    id: 'theater-shroud',
    streamerName: 'shroud',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    title: 'CS2 Premier 500+ Win Streak Marathon & Pro Scrims',
    viewers: '34.8K',
    category: 'Counter-Strike 2',
    language: 'English',
    hallBadge: 'Cloud9 Pro Hall',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-code-running-on-screen-in-dark-room-41566-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
    battleId: 'battle-apex-showdown',
    battleTitle: 'Shroud vs KennyS Aim Showdown'
  },
  {
    id: 'theater-delta',
    streamerName: 'DeltaForceGame',
    streamerAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
    title: 'Delta Force: Hawk Ops Global Warfare Gameplay Showcase',
    viewers: '6.1K',
    category: 'Shooter',
    language: 'English',
    hallBadge: 'Official Partner',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
    battleId: 'battle-apex-showdown',
    battleTitle: 'Tactical Squad Face-Off'
  },
  {
    id: 'theater-apathy',
    streamerName: 'Apathy',
    streamerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    title: 'High Kill Rebirth Island Resurgence Grind | 345/400 Sub Daily Goal',
    viewers: '1.9K',
    category: 'Call of Duty: Modern Warfare',
    language: 'English',
    hallBadge: 'World Champ Hall',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-neon-lights-in-a-cyberpunk-city-at-night-42624-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
    battleId: 'battle-retro-card-duel',
    battleTitle: 'Resurgence 1v1 Battle'
  },
  {
    id: 'theater-jynxzi',
    streamerName: 'Jynxzi',
    streamerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    title: '🔴 SCARIEST GAMES ON STEAM & 1V1 DUELS WITH SUBS',
    viewers: '58.7K',
    category: 'Just Chatting',
    language: 'English',
    hallBadge: '1v1 Arena Hall',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-card-games-in-a-casino-room-41555-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80',
    battleId: 'battle-apex-showdown',
    battleTitle: 'Jynxzi Sub 1v1 Tournament'
  }
];

interface DemoChatMessageItem {
  id: string;
  badge?: string;
  badgeBg?: string;
  icon?: string;
  name: string;
  nameColor: string;
  text: string;
}

const INITIAL_CHAT_MESSAGES: DemoChatMessageItem[] = [
  { id: 'c1', badge: '16', badgeBg: 'bg-emerald-700', name: 'BelleMarie', nameColor: 'text-amber-300', text: 'yes she did' },
  { id: 'c2', badge: '78', badgeBg: 'bg-cyan-800', name: 'relevemeram', nameColor: 'text-emerald-400', text: 'mhym, you ok?' },
  { id: 'c3', badge: '22', badgeBg: 'bg-pink-700', icon: '🚨', name: 'itzunique_2u', nameColor: 'text-emerald-400', text: "she's a liarrrrrrr" },
  { id: 'c4', name: 'Hiltoda1', nameColor: 'text-white font-bold', text: 'MAJ YOU PETTY ASF' },
  { id: 'c5', badge: '44', badgeBg: 'bg-emerald-600', name: 'desiree_3', nameColor: 'text-pink-400', text: 'she did' },
  { id: 'c6', badge: '27', badgeBg: 'bg-pink-600', name: 'aniyaxchanel', nameColor: 'text-cyan-300', text: 'tts stfu 🚨🚨🚨' },
  { id: 'c7', name: 'lliran92', nameColor: 'text-cyan-400', text: 'W' },
  { id: 'c8', badge: '30', badgeBg: 'bg-cyan-700', icon: '👑', name: 'Alexia_Doe', nameColor: 'text-purple-400', text: 'yes u did' },
  { id: 'c9', badge: '25', badgeBg: 'bg-pink-700', name: 'Summernights', nameColor: 'text-purple-300', text: 'she did' },
  { id: 'c10', badge: '13', badgeBg: 'bg-amber-600', name: 'seiveon', nameColor: 'text-cyan-400', text: 'just lying' },
  { id: 'c11', name: 'yaniiswrld', nameColor: 'text-rose-400', text: 'she did' },
  { id: 'c12', icon: '👑', name: 'ace9238backup', nameColor: 'text-amber-400', text: 'HOW COULD MAJ BE JEALUOF QUEEN!??? SHE DONT EVEN GET PAID FROM HER VIEWS LOLLL' },
  { id: 'c13', name: 'Hello883', nameColor: 'text-emerald-400', text: 'you did' },
  { id: 'c14', badge: '25', badgeBg: 'bg-pink-700', name: 'diorr56', nameColor: 'text-emerald-400', text: 'you did' },
  { id: 'c15', badge: '27', badgeBg: 'bg-pink-600', name: 'miamanuelp', nameColor: 'text-emerald-400', text: 'she did' },
  { id: 'c16', name: 'Butterflyempress73', nameColor: 'text-cyan-400', text: 'YES SHE DID' },
  { id: 'c17', badge: '29', badgeBg: 'bg-pink-700', name: 'anyaanaise', nameColor: 'text-pink-400', text: 'yes you dud' },
  { id: 'c18', badge: '37', badgeBg: 'bg-cyan-700', name: 'baxby_Niya', nameColor: 'text-cyan-300', text: 'shhe did' },
  { id: 'c19', badge: '25', badgeBg: 'bg-pink-700', icon: '👑', name: 'thecolemanhotel', nameColor: 'text-cyan-300', text: 'clock it' },
  { id: 'c20', badge: '31', badgeBg: 'bg-cyan-600', name: 'idekkk', nameColor: 'text-cyan-300', text: 'she was tb all yall' },
  { id: 'c21', badge: '28', badgeBg: 'bg-cyan-600', name: 'kenkennn1', nameColor: 'text-white', text: '😭' },
  { id: 'c22', badge: '29', badgeBg: 'bg-pink-700', icon: '🐸', name: 'badbtchbri', nameColor: 'text-emerald-400', text: 'Maj want everyone to baby is grown ass but he rude asf back to them' }
];

const OVERLAY_CHAT_MESSAGES = [
  { name: 'Alexia_Doe', color: 'text-purple-400', text: 'yes u did' },
  { name: 'Summernights', color: 'text-purple-300', text: 'she did' },
  { name: 'seiveon', color: 'text-cyan-400', text: 'just lying' },
  { name: 'yaniiswrld', color: 'text-rose-400', text: 'she did' },
  { name: 'ace9238backup', color: 'text-amber-400', text: 'HOW COULD MAJ BE JEALUOF QUEEN!??? SHE DONT EVEN GET PAID FROM HER VIEWS LOLLL' },
  { name: 'Hello883', color: 'text-emerald-400', text: 'you did' },
  { name: 'rr56', color: 'text-pink-400', text: 'you did' }
];

const TOP_LIVE_CATEGORIES = [
  {
    id: 'top-cat-1',
    title: 'Just Chatting',
    viewers: '282.6K',
    tags: ['IRL', 'Casual'],
    poster: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-2',
    title: 'Grand Theft Auto V',
    viewers: '169.8K',
    tags: ['Shooter', 'Action'],
    poster: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-3',
    title: 'IRL',
    viewers: '112.4K',
    tags: ['Adventure'],
    poster: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-4',
    title: 'Slots & Casino',
    viewers: '54.5K',
    tags: ['Gambling'],
    poster: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-5',
    title: 'League of Legends',
    viewers: '32.2K',
    tags: ['MOBA', 'Action'],
    poster: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-6',
    title: 'Counter-Strike 2',
    viewers: '20.2K',
    tags: ['Shooter', 'Tactical'],
    poster: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-7',
    title: 'VALORANT',
    viewers: '19K',
    tags: ['Shooter', 'FPS'],
    poster: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-8',
    title: 'Dota 2',
    viewers: '17.7K',
    tags: ['MOBA', 'Action'],
    poster: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-9',
    title: 'Red Dead Redemption II',
    viewers: '17.3K',
    tags: ['Action'],
    poster: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'top-cat-10',
    title: 'EA Sports FC 27',
    viewers: '13.6K',
    tags: ['Sport', 'Simulator'],
    poster: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=500&auto=format&fit=crop&q=80'
  }
];

const LIVE_EVENTS: LiveEventItem[] = [
  {
    id: 'ev-1',
    tag: 'LIVE Event',
    title: '11.11 MARIGOLD BIGGEST SALE!',
    hostName: 'Aeriel Jan Tolentino',
    hostAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    hostFollowers: '6.8M Followers',
    date: 'Wednesday, Nov 4, 2026',
    time: '9:00 PM - 7:00 AM'
  },
  {
    id: 'ev-2',
    tag: 'LIVE Event',
    title: 'HALLOWEEN IPK',
    hostName: 'AJ 🐥',
    hostAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    hostFollowers: '135.2K Followers',
    date: 'Friday, Oct 30, 2026',
    time: '9:30 AM - 12:30 PM'
  },
  {
    id: 'ev-3',
    tag: 'LIVE Event',
    title: 'ติว TGAT1 5 เทคนิค ครบทุกพาร์ต',
    hostName: "Krup'ONE OpenDurian ...",
    hostAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    hostFollowers: '88.8K Followers',
    date: 'Thursday, Nov 19, 2026',
    time: '7:00 AM - 9:00 AM'
  },
  {
    id: 'ev-4',
    tag: 'LIVE Event',
    title: 'Double candles!',
    hostName: 'Anastasia Es❤',
    hostAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    hostFollowers: '30.6K Followers',
    date: 'Saturday, Oct 31, 2026',
    time: '4:00 PM - 5:40 PM'
  }
];

const ESPORTS_STREAMS: StreamItem[] = [
  {
    id: 'esport-1',
    title: 'LIVE | [BM] MPL MY S18 Playoffs',
    streamerName: 'MPL MY',
    streamerAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=100&auto=format&fit=crop&q=80',
    game: 'Mobile Legends: Bang Bang',
    viewers: '29.8k',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=700&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
    isRedLiveDot: false
  },
  {
    id: 'esport-2',
    title: '🔴 TRỰC TIẾP: QUEENS OF GLORY',
    streamerName: 'Cao Thủ Liên Quân Official',
    streamerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    game: 'Arena of Valor',
    viewers: '14.6k',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=700&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-code-running-on-screen-in-dark-room-41566-large.mp4',
    isRedLiveDot: true
  },
  {
    id: 'esport-3',
    title: 'INFINIX MDL | Playoffs - Hari 2',
    streamerName: 'MPL Indonesia',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    game: 'Mobile Legends',
    viewers: '6,231',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=700&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-neon-lights-in-a-cyberpunk-city-at-night-42624-large.mp4',
    isRedLiveDot: false
  },
  {
    id: 'esport-4',
    title: '🔴 LIVE | MDL PH S8 | PLAYOFFS D2',
    streamerName: 'MPL Philippines',
    streamerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    game: 'Mobile Legends: Bang Bang',
    viewers: '4,070',
    thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=700&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    isRedLiveDot: true
  }
];

const FREE_FIRE_STREAMS: StreamItem[] = [
  {
    id: 'ff-1',
    title: 'FreeFire LIVE 💕🌸',
    streamerName: '!mMyBabyGirl',
    streamerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '183',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-2',
    title: 'Rank',
    streamerName: 'Unban_cravoo209',
    streamerAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '21',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-3',
    title: 'WHOS NEXT? FREE FIRE',
    streamerName: 'MATIC LIVE',
    streamerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '17',
    thumbnail: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-4',
    title: 'Follow for a shawarma...',
    streamerName: 'Ali ☪',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '11',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-5',
    title: 'Night Stream',
    streamerName: 'itknivs',
    streamerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '14',
    thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-6',
    title: 'yang padu masuk',
    streamerName: 'Kaizz',
    streamerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '12',
    thumbnail: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-7',
    title: 'Lets Go LIVE!',
    streamerName: 'Annya BEE',
    streamerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '3',
    thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ff-8',
    title: 'Watch now and interact with others in real time!',
    streamerName: 'Eko ⚔ KPK EBAD 47 👑',
    streamerAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=80',
    game: 'Garena Free Fire',
    viewers: '0',
    thumbnail: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=700&auto=format&fit=crop&q=80'
  }
];

const FORTNITE_STREAMS: StreamItem[] = [
  {
    id: 'fn-1',
    title: '🔥 Trio Cash Cup Finals & Ranked Solos',
    streamerName: 'BughaFans',
    streamerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    game: 'Fortnite',
    viewers: '966',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'fn-2',
    title: 'Ranked Grind with Neon Cam 🌙',
    streamerName: 'Zalman339',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    game: 'Fortnite',
    viewers: '709',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'fn-3',
    title: 'Halloween Event & Fortnitemares Special 🎃',
    streamerName: 'Bub_lokez14',
    streamerAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=100&auto=format&fit=crop&q=80',
    game: 'Fortnite',
    viewers: '523',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'fn-4',
    title: 'Unreal Rank in 1 Day! (Drop Maps & Rotates)',
    streamerName: 'MatrixPro',
    streamerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    game: 'Fortnite',
    viewers: '531',
    thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=700&auto=format&fit=crop&q=80'
  }
];

const GAMING_STREAMS: StreamItem[] = [
  {
    id: 'game-1',
    title: 'Owner of City of Love RP 🌆 🎭',
    streamerName: 'AP ⚔',
    streamerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    game: 'GTA V RP',
    viewers: '1,269',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-2',
    title: '0.2 SHOWERS TILL GTA 6',
    streamerName: 'bigcartiier | Xen',
    streamerAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80',
    game: 'Twitch RP',
    viewers: '301',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-3',
    title: 'CRACK THIS EGG',
    streamerName: 'K4LEEM.exe',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    game: 'Interactive Chat',
    viewers: '46',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-4',
    title: 'GTA V Sleep Mode',
    streamerName: 'MAX',
    streamerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    game: 'GTA V',
    viewers: '1,430',
    thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-5',
    title: 'Love In The Hills OTW!! 🎙',
    streamerName: 'DineroOGx 💰',
    streamerAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=100&auto=format&fit=crop&q=80',
    game: 'Music & Vibes',
    viewers: '624',
    thumbnail: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-6',
    title: 'Cozy Sleep Zone 💤 | #fyp',
    streamerName: 'ruledphotography',
    streamerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    game: 'Sleep Streams',
    viewers: '388',
    thumbnail: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-7',
    title: 'MW4 MASTERY CAMO GRIND',
    streamerName: 'Nixstah',
    streamerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    game: 'Call of Duty',
    viewers: '679',
    thumbnail: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'game-8',
    title: 'haii ranked reload solos',
    streamerName: 'Vamp 🩸',
    streamerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80',
    game: 'Fortnite',
    viewers: '248',
    thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=700&auto=format&fit=crop&q=80'
  }
];

const RECOMMENDED_CATEGORIES: RecommendedCategory[] = [
  {
    id: 'cat-ff',
    title: 'FREE FIRE',
    viewers: '76.5K',
    poster: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-fn',
    title: 'FORTNITE',
    viewers: '36.6K',
    poster: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-mc',
    title: 'MINECRAFT',
    viewers: '26.6K',
    poster: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-chats',
    title: 'CHATS',
    viewers: '1.8M',
    poster: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-val',
    title: 'VALORANT',
    viewers: '7.5K',
    poster: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-cod',
    title: 'CALL OF DUTY',
    viewers: '12.3K',
    poster: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-lol',
    title: 'LEAGUE OF LEGENDS',
    viewers: '4.8K',
    poster: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-outdoors',
    title: 'OUTDOORS',
    viewers: '572K',
    poster: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'cat-apex',
    title: 'APEX LEGENDS',
    viewers: '2.1K',
    poster: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=500&auto=format&fit=crop&q=80'
  }
];

interface TwitchStyleLiveSectionProps {
  config: ThemeConfig;
  onSelectStream?: (stream: TwitchStream) => void;
}

export const TwitchStyleLiveSection: React.FC<TwitchStyleLiveSectionProps> = ({
  onSelectStream
}) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { openReportModal } = useSafetyStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [liveStreams, setLiveStreams] = useState<LandscapeStream[]>([]);
  const [isLoading, setIsLoading] = useState(!isDemo);
  const [registeredEvents, setRegisteredEvents] = useState<Record<string, boolean>>({});
  const [theaterIndex, setTheaterIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(true);

  useEffect(() => {
    if (isDemo) {
      setIsLoading(false);
      return;
    }
    let mounted = true;
    setIsLoading(true);
    const categoryFilter =
      selectedFilter === 'All' || selectedFilter === 'For You' || selectedFilter === 'Following'
        ? undefined
        : selectedFilter;
    getLandscapeStreams({ page: 1, pageSize: 20, category: categoryFilter })
      .then((list) => {
        if (!mounted) return;
        setLiveStreams(list);
        setTheaterIndex(0);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isDemo, selectedFilter]);

  const theaterStreams: KickTheaterStream[] = isDemo
    ? DEMO_KICK_THEATER_STREAMS
    : liveStreams.map((s) => ({
        id: s.id,
        hostId: s.hostId,
        streamerName: s.streamerName,
        streamerAvatar: s.streamerAvatar,
        title: s.title,
        viewers: s.viewers.replace(/\s*viewers$/i, ''),
        category: s.game || s.category || 'Live',
        language: 'English',
        hallBadge: 'Live Broadcast',
        videoUrl: s.videoUrl || '',
        posterUrl: s.bannerImage || s.thumbnail,
        battleId: '',
        battleTitle: s.title,
        streamCallId: s.streamCallId,
        streamCallType: s.streamCallType,
        streamChatCid: s.streamChatCid,
        slowModeSeconds: s.slowModeSeconds,
        bannedWords: s.bannedWords
      }));

  const currentStream = theaterStreams.length > 0 ? theaterStreams[theaterIndex % theaterStreams.length] : undefined;

  const handleToggleRegister = (eventId: string) => {
    setRegisteredEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId]
    }));
  };

  const handleNextStream = () => {
    if (theaterStreams.length === 0) return;
    setTheaterIndex((prev) => (prev + 1) % theaterStreams.length);
  };

  const handlePrevStream = () => {
    if (theaterStreams.length === 0) return;
    setTheaterIndex((prev) => (prev === 0 ? theaterStreams.length - 1 : prev - 1));
  };

  const handleGoToBattle = () => {
    if (!currentStream) {
      navigate('/battles');
      return;
    }
    navigate(`/battles?streamer=${encodeURIComponent(currentStream.streamerName)}${currentStream.battleId ? `&battle=${currentStream.battleId}` : ''}`);
  };

  const handleWatchNow = () => {
    if (!currentStream) return;
    if (onSelectStream) {
      onSelectStream({
        id: currentStream.id,
        hostId: currentStream.hostId,
        title: currentStream.title,
        streamerName: currentStream.streamerName,
        streamerAvatar: currentStream.streamerAvatar,
        verified: true,
        game: currentStream.category,
        viewers: `${currentStream.viewers} viewers`,
        thumbnail: currentStream.posterUrl,
        videoPreviewUrl: currentStream.videoUrl,
        tags: [currentStream.category, currentStream.language, 'LIVE'],
        streamCallId: currentStream.streamCallId,
        streamCallType: currentStream.streamCallType,
        streamChatCid: currentStream.streamChatCid,
        slowModeSeconds: currentStream.slowModeSeconds,
        bannedWords: currentStream.bannedWords
      });
    } else {
      navigate(`/stream/${encodeURIComponent(currentStream.id)}`);
    }
  };

  const handleStreamClick = (stream: StreamItem) => {
    if (onSelectStream) {
      onSelectStream({
        id: stream.id,
        hostId: stream.hostId,
        title: stream.title,
        streamerName: stream.streamerName,
        streamerAvatar: stream.streamerAvatar,
        verified: stream.verified,
        game: stream.game,
        viewers: `${stream.viewers} viewers`,
        thumbnail: stream.thumbnail,
        videoPreviewUrl: stream.videoPreviewUrl,
        tags: stream.tags || ['LIVE', stream.game],
        streamCallId: stream.streamCallId,
        streamCallType: stream.streamCallType,
        streamChatCid: stream.streamChatCid,
        slowModeSeconds: stream.slowModeSeconds,
        bannedWords: stream.bannedWords
      });
    } else {
      navigate(`/stream/${encodeURIComponent(stream.id)}`);
    }
  };

  const toStreamItem = (s: LandscapeStream): StreamItem => ({
    id: s.id,
    hostId: s.hostId,
    title: s.title,
    streamerName: s.streamerName,
    streamerAvatar: s.streamerAvatar,
    verified: s.verified,
    game: s.game || s.category,
    viewers: s.viewers.replace(/\s*viewers$/i, ''),
    thumbnail: s.thumbnail,
    videoPreviewUrl: s.videoUrl,
    tags: s.tags,
    streamCallId: s.streamCallId,
    streamCallType: s.streamCallType,
    streamChatCid: s.streamChatCid,
    slowModeSeconds: s.slowModeSeconds,
    bannedWords: s.bannedWords
  });

  const allProductionStreamItems = liveStreams.map(toStreamItem);
  const esportsStreams = isDemo
    ? ESPORTS_STREAMS
    : allProductionStreamItems.filter((s) => /esport|valorant|league|counter|cs2|dota|mobile/i.test(s.game));
  const freeFireStreams = isDemo
    ? FREE_FIRE_STREAMS
    : allProductionStreamItems.filter((s) => /free fire/i.test(s.game));
  const fortniteStreams = isDemo
    ? FORTNITE_STREAMS
    : allProductionStreamItems.filter((s) => /fortnite/i.test(s.game));
  const gamingStreams = isDemo ? GAMING_STREAMS : allProductionStreamItems;
  const visibleEvents = isDemo ? LIVE_EVENTS : [];
  const overlayMessages = isDemo ? OVERLAY_CHAT_MESSAGES : [];

  const derivedCategories: RecommendedCategory[] = isDemo
    ? RECOMMENDED_CATEGORIES
    : Array.from(
        liveStreams.reduce((map, s) => {
          const cat = s.game || s.category || 'Live';
          if (!map.has(cat)) {
            map.set(cat, {
              id: `cat-${cat.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
              title: cat.toUpperCase(),
              poster: s.thumbnail,
              viewers: s.viewers.replace(/\s*viewers$/i, ''),
              tags: s.tags && s.tags.length > 0 ? s.tags.slice(0, 2) : ['LIVE']
            });
          }
          return map;
        }, new Map<string, RecommendedCategory & { tags: string[] }>())
      ).map(([, v]) => v);

  return (
    <div id="twitch-live-section" className="w-full mb-10 select-none text-white space-y-6">
      {/* 1. Top Real-time Category Watching Ticker */}
      {isDemo && (
        <div className="w-full overflow-x-auto no-scrollbar border-b border-white/5 pb-2">
          <div className="flex items-center gap-6 sm:gap-8 min-w-max px-1 text-xs">
            {CATEGORY_TICKER.map((cat, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedFilter(cat.name)}
                className="flex items-center gap-1.5 text-gray-300 hover:text-white transition-colors cursor-pointer group"
              >
                <span className="font-semibold text-white/90 group-hover:text-white">
                  {cat.name}
                </span>
                <span className="text-gray-400 font-normal">
                  {cat.viewers}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Category Filter Pills Row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {['All', ...FILTER_PILLS].map((pill) => {
          const isActive = selectedFilter === pill;
          return (
            <button
              key={pill}
              onClick={() => setSelectedFilter(pill)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-white text-black font-bold shadow-md'
                  : 'bg-[#18181b] hover:bg-[#27272e] text-white/90 border border-white/5'
              }`}
            >
              {pill}
            </button>
          );
        })}
      </div>

      {/* 3. Featured Hero LIVE Stream Theater & Live Chat */}
      {isLoading ? (
        <div className="w-full rounded-2xl bg-[#0c0c0e] border border-white/10 min-h-[420px] lg:h-[550px] animate-pulse flex flex-col lg:flex-row overflow-hidden">
          <div className="flex-1 bg-white/5" />
          <div className="w-full lg:w-[320px] p-4 space-y-3 border-t lg:border-t-0 lg:border-l border-white/10">
            <div className="h-4 w-24 bg-white/10 rounded" />
            <div className="h-3 w-full bg-white/5 rounded" />
            <div className="h-3 w-4/5 bg-white/5 rounded" />
            <div className="h-3 w-3/4 bg-white/5 rounded" />
          </div>
        </div>
      ) : !currentStream ? (
        <div className="w-full rounded-2xl bg-[#121216] border border-white/10 p-10 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#53FC18]/10 border border-[#53FC18]/30 flex items-center justify-center text-[#53FC18]">
            <Radio className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">No live broadcasts right now</h3>
          <p className="text-xs text-gray-400 max-w-md">
            {selectedFilter !== 'All'
              ? `No creators are currently streaming in ${selectedFilter}.`
              : 'Creators will appear here automatically as soon as they go live.'}
          </p>
          <div className="flex items-center gap-2 pt-1">
            {selectedFilter !== 'All' && (
              <button
                onClick={() => setSelectedFilter('All')}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
              >
                Show All Categories
              </button>
            )}
            <button
              onClick={() => navigate('/studio/go-live')}
              className="px-4 py-2 rounded-xl bg-[#53FC18] hover:bg-[#43d911] text-black text-xs font-black cursor-pointer"
            >
              Go Live Now
            </button>
          </div>
        </div>
      ) : (
      <div className="relative w-full rounded-2xl overflow-hidden bg-[#0c0c0e] border border-white/10 shadow-2xl flex flex-col lg:flex-row min-h-[500px] lg:h-[550px] group">
        {/* Left: Main Video Stream Theater Area */}
        <div className="relative flex-1 h-[360px] sm:h-[420px] lg:h-full bg-black overflow-hidden flex flex-col justify-between">
          <div className="absolute inset-0">
            <StreamLiveVideoPlayer
              mode="broadcast"
              broadcastId={currentStream.id}
              callId={currentStream.streamCallId}
              callType={currentStream.streamCallType || 'livestream'}
              hostId={currentStream.hostId}
              posterUrl={currentStream.posterUrl}
              fallbackVideoUrl={currentStream.videoUrl}
              title={currentStream.title}
              muted={isMuted}
              isDemo={isDemo}
            />
          </div>

          {/* Top Overlay Bar */}
          <div className="relative z-20 p-3 sm:p-4 flex items-center justify-between pointer-events-none">
            {/* Top-Left Live Viewers Pill Badge */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-md border border-white/10 text-white shadow-md">
                <span className="w-2.5 h-2.5 rounded-full bg-[#53FC18] animate-pulse shadow-[0_0_8px_#53FC18]" />
                <span className="text-xs font-black tracking-wide">{currentStream.viewers}</span>
              </div>

              {/* Live Battle Arena Quick-Tag */}
              <button
                onClick={handleGoToBattle}
                className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600/80 hover:bg-red-600 text-white text-[11px] font-bold shadow-md cursor-pointer transition-all active:scale-95"
                title="Go to Live Battle Arena"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>Live Battle Arena</span>
              </button>
            </div>

            {/* Top-Right Mute & Controls (Screenshot 1) */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="w-8 h-8 rounded-md bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                aria-label={isMuted ? 'Unmute stream' : 'Mute stream'}
                title={isMuted ? 'Unmute stream' : 'Mute stream'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-[#53FC18]" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated && !isDemo) {
                    navigate('/login', { state: { from: '/live' } });
                    return;
                  }
                  openReportModal({
                    targetType: 'broadcast',
                    targetId: currentStream.id,
                    targetOwnerId: currentStream.hostId,
                    targetTitle: currentStream.title,
                    targetAuthorName: currentStream.streamerName
                  });
                }}
                className="w-8 h-8 rounded-md bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/15 text-gray-200 hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                aria-label="Report live stream"
                title="Report live stream"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setIsChatOpen(!isChatOpen)}
                className="lg:hidden w-8 h-8 rounded-md bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Toggle chat"
                title="Toggle Live Chat"
              >
                <MessageSquare className="w-4 h-4 text-[#53FC18]" />
              </button>
            </div>
          </div>

          {/* On-Screen Video Chat Overlay */}
          {overlayMessages.length > 0 && (
            <div className="relative z-10 px-3 sm:px-4 py-2 pointer-events-none max-w-sm space-y-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {overlayMessages.map((msg, idx) => (
                <div key={idx} className="text-[11px] sm:text-xs leading-tight font-medium opacity-90 transition-opacity">
                  <span className={`font-bold mr-1.5 ${msg.color}`}>{msg.name}:</span>
                  <span className="text-white drop-shadow">{msg.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Floating Glass Player Bar (Matching Screenshot 1) */}
          <div className="relative z-20 m-2 sm:m-4 p-2.5 sm:p-3 rounded-xl bg-black/75 backdrop-blur-md border border-white/10 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shadow-2xl">
            {/* Left Details: Avatar, Streamer Name, Title, Badges */}
            <div className="flex items-center gap-3 min-w-0">
              {/* Streamer Avatar with glowing green ring */}
              <div className="relative shrink-0">
                <img
                  src={currentStream.streamerAvatar}
                  alt={currentStream.streamerName}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-[#53FC18] shadow-[0_0_10px_rgba(83,252,24,0.5)]"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#53FC18] border-2 border-black" />
              </div>

              {/* Title & Metadata */}
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-extrabold text-white truncate hover:underline cursor-pointer">
                    {currentStream.streamerName}
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-gray-200 font-semibold truncate max-w-[200px] sm:max-w-xs">
                    {currentStream.title}
                  </span>

                  {/* Hall / Special badge */}
                  <span className="px-2 py-0.5 rounded-full bg-amber-900/40 border border-amber-500/30 text-amber-300 font-bold text-[10px] truncate max-w-[140px]">
                    🎁 {currentStream.hallBadge}
                  </span>

                  {/* Category badge */}
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-gray-200 font-medium text-[10px]">
                    {currentStream.category}
                  </span>

                  {/* Language badge */}
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-gray-200 font-medium text-[10px]">
                    {currentStream.language}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Controls: Dots Indicator, Watch Now Button & Arrow Navigation (Screenshot 1) */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
              {/* Carousel Dot Indicators */}
              <div className="hidden md:flex items-center gap-1 px-1">
                {theaterStreams.map((_, dotIdx) => (
                  <span
                    key={dotIdx}
                    onClick={() => setTheaterIndex(dotIdx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      dotIdx === theaterIndex ? 'w-5 bg-white shadow' : 'w-1.5 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>

              {/* "Watch now" button -> Streams the current featured live broadcast */}
              <button
                onClick={handleWatchNow}
                className="px-4 py-2 rounded-lg bg-[#53FC18] hover:bg-[#43d911] text-black font-black text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(83,252,24,0.4)] transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                title={`Watch ${currentStream.streamerName} Live Stream`}
              >
                <span>Watch now</span>
              </button>

              {/* Previous / Next Arrow Controls */}
              <div className="flex items-center gap-1 text-white/80">
                <button
                  onClick={handlePrevStream}
                  className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                  aria-label="Previous stream"
                  title="Previous stream"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextStream}
                  className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                  aria-label="Next stream"
                  title="Next stream"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Real GetStream Live Chat Panel */}
        {isChatOpen && (
          <div className="w-full lg:w-[320px] bg-[#121214] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col h-[340px] lg:h-full shrink-0">
            <StreamLiveChat
              broadcastId={currentStream.id}
              chatCid={currentStream.streamChatCid}
              callId={currentStream.streamCallId}
              hostId={currentStream.hostId}
              isDemo={isDemo}
              initialMessages={
                isDemo
                  ? INITIAL_CHAT_MESSAGES.map(
                      (m): LocalLiveChatMessage => ({
                        id: m.id,
                        user: m.name,
                        text: m.text,
                        badge: m.badge
                      })
                    )
                  : []
              }
              slowModeSeconds={currentStream.slowModeSeconds}
              bannedWords={currentStream.bannedWords}
              theme="twitch"
            />
          </div>
        )}
      </div>
      )}

      {/* 4. LIVE Events Shelf */}
      {visibleEvents.length > 0 && (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white tracking-tight">LIVE Events</h2>
          <button
            onClick={() => setSelectedFilter('All')}
            className="text-xs text-gray-400 hover:text-white font-medium cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleEvents.map((event) => {
            const isRegistered = registeredEvents[event.id];
            return (
              <div
                key={event.id}
                className="bg-[#141417] hover:bg-[#1a1a1f] border border-[#24242b] rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 shadow-md group"
              >
                <div className="space-y-2.5">
                  {/* Badge */}
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FE2C55] text-white text-[10px] font-black uppercase tracking-wider">
                    {event.tag}
                  </span>

                  {/* Title */}
                  <h3 className="text-sm font-black text-white line-clamp-1 group-hover:text-[#FE2C55] transition-colors">
                    {event.title}
                  </h3>

                  {/* Host info */}
                  <div className="flex items-center gap-2 text-xs">
                    <img
                      src={event.hostAvatar}
                      alt={event.hostName}
                      className="w-5 h-5 rounded-full object-cover border border-[#FE2C55]/60"
                    />
                    <span className="font-semibold text-white truncate max-w-[120px]">
                      {event.hostName}
                    </span>
                    <span className="text-gray-400 text-[11px] truncate">
                      {event.hostFollowers}
                    </span>
                  </div>

                  {/* Date & Time */}
                  <div className="space-y-1 pt-1 text-[11px] text-gray-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{event.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{event.time}</span>
                    </div>
                  </div>
                </div>

                {/* Register Button */}
                <div className="pt-4 mt-auto">
                  <button
                    onClick={() => handleToggleRegister(event.id)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow ${
                      isRegistered
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-[#FE2C55] hover:bg-[#e0264b] active:scale-95 text-white'
                    }`}
                  >
                    {isRegistered ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Registered</span>
                      </>
                    ) : (
                      <span>Register</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* 5. Esports Shelf */}
      {esportsStreams.length > 0 && (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white tracking-tight">Esports</h2>
          <button
            onClick={() => setSelectedFilter('Esports')}
            className="text-xs text-gray-400 hover:text-white font-medium cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {esportsStreams.map((stream) => (
            <div
              key={stream.id}
              onClick={() => handleStreamClick(stream)}
              className="group cursor-pointer space-y-2.5 transition-all"
            >
              {/* Thumbnail 16:9 with LIVE badge */}
              <div className="relative aspect-video rounded-xl overflow-hidden bg-[#18181b] border border-white/5 group-hover:border-[#FE2C55]/60 transition-all">
                <img
                  src={stream.thumbnail}
                  alt={stream.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />

                {/* Top Left LIVE | Viewers Badge */}
                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-black uppercase tracking-wider shadow">
                  <span>LIVE</span>
                  <span className="text-white/60">|</span>
                  <Eye className="w-3 h-3 ml-0.5" />
                  <span>{stream.viewers}</span>
                </div>
              </div>

              {/* Title & Host Info Row */}
              <div className="flex gap-2.5 px-0.5">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-9 h-9 rounded-full object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-[#FE2C55] transition-colors">
                    {stream.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {stream.streamerName}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* 6. Garena Free Fire Shelf */}
      {freeFireStreams.length > 0 && (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white tracking-tight">Garena Free Fire</h2>
          <button
            onClick={() => setSelectedFilter('Garena Free Fire')}
            className="text-xs text-gray-400 hover:text-white font-medium cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {freeFireStreams.map((stream) => (
            <div
              key={stream.id}
              onClick={() => handleStreamClick(stream)}
              className="group cursor-pointer space-y-2.5 transition-all"
            >
              <div className="relative aspect-video rounded-xl overflow-hidden bg-[#18181b] border border-white/5 group-hover:border-[#FE2C55]/60 transition-all">
                <img
                  src={stream.thumbnail}
                  alt={stream.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-black uppercase tracking-wider shadow">
                  <span>LIVE</span>
                  <span className="text-white/60">|</span>
                  <Eye className="w-3 h-3 ml-0.5" />
                  <span>{stream.viewers}</span>
                </div>
              </div>

              <div className="flex gap-2.5 px-0.5">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-9 h-9 rounded-full object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-[#FE2C55] transition-colors">
                    {stream.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {stream.streamerName}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* 7. Fortnite Shelf */}
      {fortniteStreams.length > 0 && (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white tracking-tight">Fortnite</h2>
          <button
            onClick={() => setSelectedFilter('Fortnite')}
            className="text-xs text-gray-400 hover:text-white font-medium cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {fortniteStreams.map((stream) => (
            <div
              key={stream.id}
              onClick={() => handleStreamClick(stream)}
              className="group cursor-pointer space-y-2.5 transition-all"
            >
              <div className="relative aspect-video rounded-xl overflow-hidden bg-[#18181b] border border-white/5 group-hover:border-[#FE2C55]/60 transition-all">
                <img
                  src={stream.thumbnail}
                  alt={stream.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-black uppercase tracking-wider shadow">
                  <span>LIVE</span>
                  <span className="text-white/60">|</span>
                  <Eye className="w-3 h-3 ml-0.5" />
                  <span>{stream.viewers}</span>
                </div>
              </div>

              <div className="flex gap-2.5 px-0.5">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-9 h-9 rounded-full object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-[#FE2C55] transition-colors">
                    {stream.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {stream.streamerName}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* 8. Gaming & Live Shelf */}
      {gamingStreams.length > 0 && (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white tracking-tight">{isDemo ? 'Gaming' : 'Live Broadcasts'}</h2>
          <button
            onClick={() => setSelectedFilter('Gaming')}
            className="text-xs text-gray-400 hover:text-white font-medium cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {gamingStreams.map((stream) => (
            <div
              key={stream.id}
              onClick={() => handleStreamClick(stream)}
              className="group cursor-pointer space-y-2.5 transition-all"
            >
              <div className="relative aspect-video rounded-xl overflow-hidden bg-[#18181b] border border-white/5 group-hover:border-[#FE2C55]/60 transition-all">
                <img
                  src={stream.thumbnail}
                  alt={stream.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-black uppercase tracking-wider shadow">
                  <span>LIVE</span>
                  <span className="text-white/60">|</span>
                  <Eye className="w-3 h-3 ml-0.5" />
                  <span>{stream.viewers}</span>
                </div>
              </div>

              <div className="flex gap-2.5 px-0.5">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-9 h-9 rounded-full object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-[#FE2C55] transition-colors">
                    {stream.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {stream.streamerName}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* 9. Top Live Categories Rail */}
      {derivedCategories.length > 0 && (
      <div className="space-y-3 pt-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-white tracking-tight">Top Live Categories</h2>
          <button
            onClick={() => setSelectedFilter('All')}
            className="text-xs text-gray-400 hover:text-white font-semibold transition-colors cursor-pointer"
          >
            View all
          </button>
        </div>

        {/* Horizontal Category Cards Rail */}
        <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar pb-3 pt-1">
          {derivedCategories.map((cat) => {
            const isSelected = selectedFilter.toLowerCase() === cat.title.toLowerCase();
            return (
              <div
                key={cat.id}
                onClick={() => setSelectedFilter(cat.title)}
                className="group w-[140px] sm:w-[155px] md:w-[170px] shrink-0 cursor-pointer space-y-2 select-none"
              >
                {/* Vertical Cover Art with green viewer pill badge (Screenshot 2) */}
                <div
                  className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-[#18181b] border transition-all duration-200 shadow-lg group-hover:scale-[1.03] ${
                    isSelected ? 'border-[#53FC18] ring-2 ring-[#53FC18]/40' : 'border-white/10 group-hover:border-white/30'
                  }`}
                >
                  <img
                    src={cat.poster}
                    alt={cat.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />

                  {/* Top-Left Green Viewers Badge (Screenshot 2) */}
                  <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-md border border-white/10 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-[#53FC18] shadow-[0_0_6px_#53FC18]" />
                    <span className="text-[11px] font-black text-white tracking-tight">{cat.viewers}</span>
                  </div>
                </div>

                {/* Category Title & Genre Tag Pills (Screenshot 2) */}
                <div className="space-y-1.5 px-0.5">
                  <h4 className="text-xs sm:text-sm font-extrabold text-white truncate group-hover:text-[#53FC18] transition-colors">
                    {cat.title}
                  </h4>

                  {/* Badges / Tags */}
                  <div className="flex flex-wrap items-center gap-1">
                    {(cat.tags || []).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-[#242428] hover:bg-[#323238] text-gray-300 text-[10px] font-semibold transition-colors"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
};
