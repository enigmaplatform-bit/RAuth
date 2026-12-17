export interface TwitchStream {
  id: string;
  title: string;
  streamerName: string;
  streamerHandle?: string;
  streamerAvatar: string;
  verified?: boolean;
  game: string;
  viewers: string;
  thumbnail: string;
  videoPreviewUrl?: string;
  webcamUrl?: string;
  tags: string[];
  isFeatured?: boolean;
  isPartner?: boolean;
}

export const FEATURED_CAROUSEL_STREAMS: TwitchStream[] = [
  {
    id: 'tw-feat-1',
    title: 'Ranked Grinding to Diamond & Sub Games! | Drops Enabled',
    streamerName: 'EkaZoko',
    streamerAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
    verified: true,
    isPartner: true,
    game: 'THE FINALS',
    viewers: '12K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
    webcamUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
    tags: ['Interactivewithchat', 'Educational', 'Competitive', 'English']
  },
  {
    id: 'tw-feat-2',
    title: '500+ Win Streak CS2 Premier with Pro Squad!',
    streamerName: 'Shroud_Official',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    verified: true,
    isPartner: true,
    game: 'Counter-Strike 2',
    viewers: '34.8K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-code-running-on-screen-in-dark-room-41566-large.mp4',
    webcamUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
    tags: ['FPS', 'ProPlayer', 'English', 'HighElo']
  },
  {
    id: 'tw-feat-3',
    title: 'IRL Shibuya Night Walk & Street Food Tour Tokyo 🗼🍜',
    streamerName: 'TokyoVibes',
    streamerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    verified: true,
    game: 'Just Chatting',
    viewers: '18.4K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    tags: ['IRL', 'Travel', 'Tokyo', 'Food']
  },
  {
    id: 'tw-feat-4',
    title: 'Grand Finals - Team Falcons vs. Team Liquid | The International',
    streamerName: 'dota2ti',
    streamerAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
    verified: true,
    isPartner: true,
    game: 'Dota 2',
    viewers: '122K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
    videoPreviewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
    tags: ['Esports', 'Tournament', 'GrandFinals', 'DropsEnabled']
  },
  {
    id: 'tw-feat-5',
    title: 'Late Night Retro Speedruns & Chill Lounge 🍄',
    streamerName: 'PixelKing',
    streamerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    verified: false,
    game: 'Super Mario 64',
    viewers: '6.2K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
    tags: ['Speedrun', 'Retro', 'WorldRecord', 'Chill']
  }
];

export const LIVE_TWITCH_STREAMS: TwitchStream[] = [
  {
    id: 'tw-1',
    title: '[593/730] 🔴 DAY 2 🔴 PLAYING THE SCARIEST GAMES ON STEAM',
    streamerName: 'Jynxzi',
    streamerAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=100&auto=format&fit=crop&q=80',
    verified: true,
    game: "I'm Only Sleeping",
    viewers: '9.2K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&auto=format&fit=crop&q=80',
    tags: ['English', 'DropsEnabled']
  },
  {
    id: 'tw-2',
    title: '⭐ CINNATHON DAY 19 ⭐ GUESS THE WORD & SUB GOALS',
    streamerName: 'Cinna',
    streamerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    verified: true,
    game: "I'm Only Sleeping",
    viewers: '3.7K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop&q=80',
    tags: ['English', 'DropsEnabled']
  },
  {
    id: 'tw-3',
    title: '🔴 100 HOUR CS2 MARATHON ft. TARIK & S1MPLE',
    streamerName: 'Ludwig',
    streamerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    verified: true,
    game: 'Counter-Strike',
    viewers: '3.5K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80',
    tags: ['lolcow', 'English', 'AIOptedOut']
  },
  {
    id: 'tw-4',
    title: '[EN] Nigma Galaxy vs. Team Falcons - The International Playoffs',
    streamerName: 'dota2ti',
    streamerAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
    verified: true,
    game: 'Dota 2',
    viewers: '122K viewers',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80',
    tags: ['Esports', 'English']
  }
];
