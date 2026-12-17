import { ExplorePost } from '../types';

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

export const INITIAL_EXPLORE_POSTS: ExplorePost[] = [
  {
    id: 'exp-1',
    type: 'carousel',
    category: 'Outfit',
    images: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: '1winingmachine',
      handle: '1winingmachine',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      verified: true,
      isFollowing: false
    },
    caption: 'Mrs.mood board 🤎',
    tags: ['#fashion', '#ootd', '#streetstyle', '#vintage', '#moodboard'],
    likes: 6749,
    likesFormatted: '6.7K',
    likedByPreview: 'monae2_talented',
    commentsCount: 100,
    commentsCountFormatted: '100',
    timeAgo: '2d',
    location: 'Kingston, Jamaica',
    isLiked: false,
    isSaved: false,
    comments: [
      {
        id: 'ec-1',
        author: 'monae2_talented',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=80&auto=format&fit=crop&q=80',
        text: 'A whole masterpiece girl 🔥🔥🔥',
        timeAgo: '1d',
        likes: 42
      },
      {
        id: 'ec-2',
        author: 'kyle_styles',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&auto=format&fit=crop&q=80',
        text: 'The boots with the bag combo is crazy ✨',
        timeAgo: '1d',
        likes: 19
      },
      {
        id: 'ec-3',
        author: 'sasha.raw',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&auto=format&fit=crop&q=80',
        text: 'Frame worthy photoshoot 😍',
        timeAgo: '18h',
        likes: 12
      }
    ]
  },
  {
    id: 'exp-2',
    type: 'video',
    category: 'Food',
    images: [
      'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    creator: {
      name: 'Boston Richey Official',
      handle: 'bostonrichey',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Boston Richey said he wanted some lobster, had to get him right 🦞🔥',
    tags: ['#miamibeach', '#lifestyle', '#travel', '#vlog', '#1minforme'],
    likes: 45200,
    likesFormatted: '45.2K',
    likedByPreview: 'champagnepapi',
    commentsCount: 1420,
    commentsCountFormatted: '1.4K',
    timeAgo: '4h',
    location: 'South Beach, Miami',
    isLiked: true,
    isSaved: true,
    comments: [
      {
        id: 'ec-4',
        author: 'chef_marco',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80',
        text: 'Fresh catch straight out the sea 🌊',
        timeAgo: '3h',
        likes: 85
      }
    ]
  },
  {
    id: 'exp-3',
    type: 'video',
    category: 'Beauty Care',
    images: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-typing-on-a-laptop-keyboard-41584-large.mp4',
    creator: {
      name: 'Tatted Braider',
      handle: 'pov.hairstyles',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      verified: false
    },
    caption: 'POV: She is a hairstylist who takes perfection to the next level 💜✂️',
    tags: ['#braids', '#hairstylist', '#inked', '#pov', '#glam'],
    likes: 89400,
    likesFormatted: '89.4K',
    likedByPreview: 'hairby_nina',
    commentsCount: 2310,
    commentsCountFormatted: '2.3K',
    timeAgo: '1d',
    location: 'Atlanta, GA',
    comments: []
  },
  {
    id: 'exp-4',
    type: 'photo',
    category: 'Relationship',
    images: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Street Love Duo',
      handle: 'soulvibez',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
    },
    caption: 'Golden hour moments with my favorite person ☀️💛',
    tags: ['#couples', '#sunlight', '#vibes', '#love', '#photography'],
    likes: 18300,
    likesFormatted: '18.3K',
    likedByPreview: 'visualsoflife',
    commentsCount: 340,
    commentsCountFormatted: '340',
    timeAgo: '3d',
    location: 'Brooklyn, NY',
    comments: []
  },
  {
    id: 'exp-5',
    type: 'video',
    category: 'Singing & Dancing',
    images: [
      'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-supermarket-shopping-cart-rolling-fast-41581-large.mp4',
    creator: {
      name: 'Hip Hop Central',
      handle: 'hiphopdaily',
      avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'In the studio cooking up something legendary 🎙️🔥',
    tags: ['#studio', '#music', '#rap', '#hiphop', '#1minforme'],
    likes: 62100,
    likesFormatted: '62.1K',
    commentsCount: 950,
    commentsCountFormatted: '950',
    timeAgo: '5h',
    location: 'Los Angeles, CA',
    comments: []
  },
  {
    id: 'exp-6',
    type: 'carousel',
    category: 'Shows',
    images: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'WMV News',
      handle: 'wmvnews',
      avatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'SKIPPA JOINS YUNG MIAMI AND LUCKY DAYE FOR BILLBOARD R&B/HIP-HOP LIVE IN BROOKLYN 📰🎤',
    tags: ['#billboard', '#yungmiami', '#luckydaye', '#brooklyn', '#livemusic'],
    likes: 104000,
    likesFormatted: '104K',
    likedByPreview: 'billboard',
    commentsCount: 3820,
    commentsCountFormatted: '3.8K',
    timeAgo: '6h',
    location: 'Barclays Center, Brooklyn',
    comments: []
  },
  {
    id: 'exp-7',
    type: 'carousel',
    category: 'Family',
    images: [
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1519741497674-611481863552?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'The Campbell Family',
      handle: 'campbellvibes',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      verified: false
    },
    caption: 'Sunday blessings with the family! Baby’s first church service 🤍🙏',
    tags: ['#family', '#blessed', '#sundaybest', '#love', '#babyboy'],
    likes: 24900,
    likesFormatted: '24.9K',
    commentsCount: 812,
    commentsCountFormatted: '812',
    timeAgo: '1d',
    location: 'Houston, Texas',
    comments: []
  },
  {
    id: 'exp-8',
    type: 'video',
    category: 'Lipsync',
    images: [
      'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-code-running-on-screen-in-dark-room-41566-large.mp4',
    creator: {
      name: 'On The Radar Radio',
      handle: 'ontheradar',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Exclusive freestyle session in the green room! Bars after bars 🔥',
    tags: ['#ontheradar', '#freestyle', '#nyc', '#radio', '#hiphop'],
    likes: 78500,
    likesFormatted: '78.5K',
    commentsCount: 1690,
    commentsCountFormatted: '1.7K',
    timeAgo: '12h',
    location: 'Manhattan, New York',
    comments: []
  },
  {
    id: 'exp-9',
    type: 'photo',
    category: 'Anime & Comics',
    images: [
      'https://images.unsplash.com/photo-1563089145-599997674d42?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Toon Art Studio',
      handle: 'inkandmotion',
      avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80'
    },
    caption: 'Original cartoon character design sketch "God Bless". What should we name him? ✍️🎨',
    tags: ['#art', '#illustration', '#characterdesign', '#digitalart', '#creative'],
    likes: 31200,
    likesFormatted: '31.2K',
    commentsCount: 650,
    commentsCountFormatted: '650',
    timeAgo: '2d',
    comments: []
  },
  {
    id: 'exp-10',
    type: 'video',
    category: 'Comedy',
    images: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    creator: {
      name: 'Island Girl Shani',
      handle: 'shani_vibes',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
    },
    caption: 'Him: "B me soon come" / Me waiting for 3 business days: 😭😂',
    tags: ['#islandhumor', '#relatable', '#funny', '#caribbean', '#reels'],
    likes: 142000,
    likesFormatted: '142K',
    commentsCount: 4100,
    commentsCountFormatted: '4.1K',
    timeAgo: '1d',
    location: 'Montego Bay',
    comments: []
  },
  {
    id: 'exp-11',
    type: 'photo',
    category: 'Outfit',
    images: [
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Sneaker Syndicate',
      handle: 'kicksdaily',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Custom Air Force 1s with illuminated RGB air unit soles 👟⚡ Rate 1-10!',
    tags: ['#sneakers', '#kicks', '#customshoes', '#hypebeast', '#nike'],
    likes: 93400,
    likesFormatted: '93.4K',
    commentsCount: 1840,
    commentsCountFormatted: '1.8K',
    timeAgo: '8h',
    location: 'Tokyo, Japan',
    comments: []
  },
  {
    id: 'exp-12',
    type: 'carousel',
    category: 'Daily Life',
    images: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Vogue Archive',
      handle: 'voguearchive',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Runway details from Paris Fashion Week Autumn/Winter Collection ✨',
    tags: ['#pfw', '#runway', '#couture', '#highfashion', '#model'],
    likes: 128000,
    likesFormatted: '128K',
    commentsCount: 3100,
    commentsCountFormatted: '3.1K',
    timeAgo: '2d',
    location: 'Paris, France',
    comments: []
  },
  {
    id: 'exp-13',
    type: 'video',
    category: 'Cars',
    images: [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    creator: {
      name: 'Jetson',
      handle: 'jetson_garage',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Midnight canyon run with the twin-turbo build 🏎️💨',
    tags: ['#cars', '#supercars', '#build', '#trackday'],
    likes: 89300,
    likesFormatted: '89.3K',
    commentsCount: 1120,
    commentsCountFormatted: '1.1K',
    timeAgo: '7h',
    location: 'Malibu, CA',
    comments: []
  },
  {
    id: 'exp-14',
    type: 'photo',
    category: 'Sports',
    images: [
      'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Courtside Pulse',
      handle: 'courtsidepulse',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Fourth-quarter buzzer beater from downtown! Unbelievable finish 🏀🔥',
    tags: ['#sports', '#basketball', '#highlights', '#clutch'],
    likes: 53600,
    likesFormatted: '53.6K',
    commentsCount: 890,
    commentsCountFormatted: '890',
    timeAgo: '9h',
    location: 'Chicago, IL',
    comments: []
  },
  {
    id: 'exp-15',
    type: 'photo',
    category: 'Games',
    images: [
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Arena Esports',
      handle: 'arenaesports',
      avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Grand finals LAN stage setup is unreal tonight 🎮⚡',
    tags: ['#games', '#esports', '#lan', '#setup'],
    likes: 65800,
    likesFormatted: '65.8K',
    commentsCount: 1240,
    commentsCountFormatted: '1.2K',
    timeAgo: '5h',
    location: 'Seoul, South Korea',
    comments: []
  },
  {
    id: 'exp-16',
    type: 'photo',
    category: 'Society',
    images: [
      'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'GTV Civic',
      handle: 'gtv_civic',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Townhall discussion on youth entrepreneurship and local policy.',
    tags: ['#society', '#community', '#civic', '#discussion'],
    likes: 35200,
    likesFormatted: '35.2K',
    commentsCount: 740,
    commentsCountFormatted: '740',
    timeAgo: '14h',
    location: 'Accra & Kingston',
    comments: []
  },
  {
    id: 'exp-17',
    type: 'photo',
    category: 'Animals',
    images: [
      'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Paws & Trails',
      handle: 'pawsandtrails',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
    },
    caption: 'Weekend morning walk with the happiest golden on the block 🐶☀️',
    tags: ['#animals', '#dogs', '#pets', '#wholesome'],
    likes: 112000,
    likesFormatted: '112K',
    commentsCount: 1920,
    commentsCountFormatted: '1.9K',
    timeAgo: '1d',
    location: 'Portland, OR',
    comments: []
  },
  {
    id: 'exp-18',
    type: 'photo',
    category: 'Fitness & Health',
    images: [
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Iron & Tempo',
      handle: 'ironandtempo',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: '5AM kettlebell & mobility circuit before the city wakes up 💪🔥',
    tags: ['#fitness', '#health', '#training', '#workout'],
    likes: 47900,
    likesFormatted: '47.9K',
    commentsCount: 510,
    commentsCountFormatted: '510',
    timeAgo: '1d',
    location: 'Austin, TX',
    comments: []
  },
  {
    id: 'exp-19',
    type: 'photo',
    category: 'Education',
    images: [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Code With Antonio',
      handle: 'codewithantonio',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Visual breakdown of React Server Components & streaming layouts.',
    tags: ['#education', '#coding', '#webdev', '#tutorial'],
    likes: 58400,
    likesFormatted: '58.4K',
    commentsCount: 830,
    commentsCountFormatted: '830',
    timeAgo: '10h',
    location: 'Remote',
    comments: []
  },
  {
    id: 'exp-20',
    type: 'photo',
    category: 'Technology',
    images: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&auto=format&fit=crop&q=80'
    ],
    creator: {
      name: 'Circuit Lab',
      handle: 'circuitlab',
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Testing custom edge AI silicon on our desk rig today ⚡🤖',
    tags: ['#technology', '#hardware', '#ai', '#engineering'],
    likes: 73100,
    likesFormatted: '73.1K',
    commentsCount: 1180,
    commentsCountFormatted: '1.2K',
    timeAgo: '6h',
    location: 'San Jose, CA',
    comments: []
  },
  {
    id: 'exp-21',
    type: 'video',
    category: 'Drama',
    images: [
      'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=900&auto=format&fit=crop&q=80'
    ],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-code-running-on-screen-in-dark-room-41566-large.mp4',
    creator: {
      name: 'Indie Frame Films',
      handle: 'indieframe',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      verified: true
    },
    caption: 'Behind the scenes of our 1-minute dramatic short shot on 35mm 🎬',
    tags: ['#drama', '#shortfilm', '#cinema', '#bts'],
    likes: 39600,
    likesFormatted: '39.6K',
    commentsCount: 620,
    commentsCountFormatted: '620',
    timeAgo: '2d',
    location: 'Toronto, Canada',
    comments: []
  }
];
