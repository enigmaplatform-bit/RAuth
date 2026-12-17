import { ShortPost } from '../types';

export const INITIAL_SHORTS: ShortPost[] = [
  {
    id: 'short-yt-1',
    creator: {
      name: 'Dougherty Family',
      handle: '@doughertydozen',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: false
    },
    overlayText: 'Feeding a family of 11 for $15?',
    caption: 'Feeding a Family of 11 for $15?... Can we actually do it at the local market? 🛒🥖',
    tags: ['#budget', '#family', '#food', '#groceryhaul', '#viral'],
    audioTrack: 'Upbeat Acoustic - Happy Kitchen',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-supermarket-shopping-cart-rolling-fast-41581-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1543353071-873f17a7a088?w=800&auto=format&fit=crop&q=80',
    likes: 640000,
    likesFormatted: '640K',
    commentsCount: 9200,
    commentsCountFormatted: '9.2K',
    bookmarksCount: 45000,
    bookmarksCountFormatted: '45K',
    sharesCount: 180000,
    sharesCountFormatted: '180K',
    isLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'sc-yt-1',
        author: 'BudgetMom',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&auto=format&fit=crop&q=80',
        text: 'The pasta bake meal prep was pure genius! 👏',
        timeAgo: '4h ago',
        likes: 1420
      },
      {
        id: 'sc-yt-2',
        author: 'Dave_C',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80',
        text: 'In 2026 inflation that is practically a miracle 😂',
        timeAgo: '1d ago',
        likes: 3120
      }
    ]
  },
  {
    id: 'short-yt-2',
    creator: {
      name: 'Creator Earnings HQ',
      handle: '@creatorearnings',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: true
    },
    overlayText: 'How much money Rauth paid me for 15k views',
    caption: 'How much money Rauth paid me for 15k views 💸 Breakdown of RPM & creator analytics!',
    tags: ['#analytics', '#rauthearnings', '#creatoreconomy', '#creatorfund', '#finance'],
    audioTrack: 'Tech Lo-Fi Study Beats',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-typing-on-a-laptop-keyboard-41584-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
    likes: 88000,
    likesFormatted: '88K',
    commentsCount: 1240,
    commentsCountFormatted: '1.2K',
    bookmarksCount: 19400,
    bookmarksCountFormatted: '19.4K',
    sharesCount: 31000,
    sharesCountFormatted: '31K',
    isLiked: false,
    isBookmarked: true,
    comments: [
      {
        id: 'sc-yt-21',
        author: 'RauthCreatorGrowth',
        avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=80&auto=format&fit=crop&q=80',
        text: 'Tech niche RPM is crazy high compared to gaming!',
        timeAgo: '1d ago',
        likes: 840
      }
    ]
  },
  {
    id: 'short-yt-3',
    creator: {
      name: 'Vocal Check',
      handle: '@vocalcheck',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: false
    },
    overlayText: 'No Autotune VS Autotune',
    caption: 'Autotune 🎤 VS No Autotune 🎶 Oliver Tree , d4vd , laufey , Coi Leray...',
    tags: ['#music', '#vocals', '#autotune', '#singer', '#comparison'],
    audioTrack: 'Raw Vocals vs Studio Mix',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-cheerful-young-girl-listening-to-music-with-headphones-40915-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&auto=format&fit=crop&q=80',
    likes: 7000000,
    likesFormatted: '7M',
    commentsCount: 48000,
    commentsCountFormatted: '48K',
    bookmarksCount: 420000,
    bookmarksCountFormatted: '420K',
    sharesCount: 950000,
    sharesCountFormatted: '950K',
    isLiked: true,
    isBookmarked: false,
    comments: [
      {
        id: 'sc-yt-31',
        author: 'MelodyLover',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=80&auto=format&fit=crop&q=80',
        text: 'Laufey has angelic natural pitch without any correction 💖',
        timeAgo: '6h ago',
        likes: 21300
      }
    ]
  },
  {
    id: 'short-yt-4',
    creator: {
      name: 'Nostalgia Vault',
      handle: '@nostalgiavault',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: false
    },
    overlayText: 'How much $1 got you in 1989',
    caption: 'What a snack run looked like in 1989 with just one dollar 📼🍫',
    tags: ['#nostalgia', '#80s', '#history', '#vintage', '#prices'],
    audioTrack: 'Synthwave 1989 Retro Tape',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80',
    likes: 41000000,
    likesFormatted: '41M',
    commentsCount: 94000,
    commentsCountFormatted: '94K',
    bookmarksCount: 1200000,
    bookmarksCountFormatted: '1.2M',
    sharesCount: 2400000,
    sharesCountFormatted: '2.4M',
    isLiked: false,
    isBookmarked: true,
    comments: [
      {
        id: 'sc-yt-41',
        author: 'RetroKid88',
        avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=80&auto=format&fit=crop&q=80',
        text: '25 cent candy bars and 10 cent soda cans were glorious times.',
        timeAgo: '2d ago',
        likes: 45000
      }
    ]
  },
  {
    id: 'short-yt-5',
    creator: {
      name: 'MRSUPERYACHTS',
      handle: '@mrsuperyachts',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: true
    },
    overlayText: 'Conor McGregor Tecnomar Lamborghini 63 Yacht',
    caption: "Conor McGregor's 4,000hp Lamborghini yacht arriving at the F1 Monaco Grand Prix 🛥️💨",
    tags: ['#superyacht', '#lamborghini', '#f1', '#luxury', '#monaco'],
    audioTrack: 'V12 Twin Engine Roar & Bass',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=800&auto=format&fit=crop&q=80',
    likes: 25000000,
    likesFormatted: '25M',
    commentsCount: 38200,
    commentsCountFormatted: '38.2K',
    bookmarksCount: 890000,
    bookmarksCountFormatted: '890K',
    sharesCount: 1650000,
    sharesCountFormatted: '1.6M',
    isLiked: true,
    isBookmarked: false,
    comments: [
      {
        id: 'sc-yt-51',
        author: 'MonacoLife',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80',
        text: 'The carbon fiber finish in real life is breathtaking 🔥',
        timeAgo: '12h ago',
        likes: 19800
      }
    ]
  },
  {
    id: 'short-1',
    creator: {
      name: 'Joe Mele',
      handle: '@joemele',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: false
    },
    overlayText: 'POV: your girlfriend is behind the wheel',
    caption: 'always braking at the LAST second 😅',
    tags: ['#comedy', '#driving', '#relationship', '#pov', '#humor'],
    audioTrack: 'Easy - Commodores',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?w=800&auto=format&fit=crop&q=80',
    likes: 2400000,
    likesFormatted: '2.4M',
    commentsCount: 7201,
    commentsCountFormatted: '7.2K',
    bookmarksCount: 97200,
    bookmarksCountFormatted: '97.2K',
    sharesCount: 429700,
    sharesCountFormatted: '429.7K',
    isLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'sc-1',
        author: 'Sarah Jenkins',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&auto=format&fit=crop&q=80',
        text: 'The two-foot braking technique is crazy 😂😭',
        timeAgo: '2h ago',
        likes: 18420
      }
    ]
  },
  {
    id: 'short-2',
    creator: {
      name: 'Code With Antonio',
      handle: '@codewithantonio',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: true
    },
    overlayText: 'When you find the missing bracket after 4 hours 💀',
    caption: 'TypeScript was screaming for a reason... who else has done this? 💻🔥',
    tags: ['#coding', '#developer', '#nextjs', '#programming', '#tech'],
    audioTrack: 'Original Sound - Code Beats Lo-Fi',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-typing-on-a-laptop-keyboard-41584-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
    likes: 845200,
    likesFormatted: '845.2K',
    commentsCount: 3410,
    commentsCountFormatted: '3.4K',
    bookmarksCount: 64100,
    bookmarksCountFormatted: '64.1K',
    sharesCount: 112000,
    sharesCountFormatted: '112K',
    isLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'sc-21',
        author: 'FrontendGuru',
        avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=80&auto=format&fit=crop&q=80',
        text: 'And then Prettier formats the whole document and breaks 10 other things 😭',
        timeAgo: '1d ago',
        likes: 12040
      }
    ]
  }
];

