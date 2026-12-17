import { BloggerPost } from '../types';

const CREATORS_POOL = [
  { name: 'Theo - t3․gg', handle: '@t3dotgg', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80', subscribers: '480K', verified: true },
  { name: 'Primeagen', handle: '@theprimeagen', avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80', subscribers: '720K', verified: true },
  { name: 'Veritasium', handle: '@veritasium', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80', subscribers: '15.4M', verified: true },
  { name: 'MKBHD Tech Lab', handle: '@mkbhd', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80', subscribers: '18.9M', verified: true },
  { name: 'Fireship 100s', handle: '@fireship', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80', subscribers: '3.2M', verified: true },
  { name: 'Lofi Girl Live', handle: '@lofigirl', avatar: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=100&auto=format&fit=crop&q=80', subscribers: '14.2M', verified: true },
  { name: 'Red Bull Racing Hub', handle: '@redbullracing', avatar: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=100&auto=format&fit=crop&q=80', subscribers: '5.1M', verified: true },
  { name: 'Traversy Media', handle: '@traversymedia', avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=100&auto=format&fit=crop&q=80', subscribers: '2.1M', verified: true },
  { name: 'Cleo Abram Huge If True', handle: '@cleoabram', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80', subscribers: '2.8M', verified: true },
  { name: 'Huberman Lab Clips', handle: '@hubermanlab', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80', subscribers: '4.6M', verified: true },
  { name: 'IGN Gaming Network', handle: '@ign', avatar: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=100&auto=format&fit=crop&q=80', subscribers: '17.8M', verified: true },
  { name: 'Outdoor Boys Survival', handle: '@outdoorboys', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=80', subscribers: '8.9M', verified: true }
];

const TEMPLATES: Array<{
  category: string;
  title: string;
  thumbnail: string;
  duration: string;
  durationIcon?: 'music' | 'clock' | 'live';
  youtubeId: string;
  desc: string;
}> = [
  {
    category: 'Computer program',
    title: 'Building a Real-Time Collaborative Canvas with WebGL & Rust WebAssembly',
    thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
    duration: '48:12',
    youtubeId: 'R_7w0qQx8vI',
    desc: 'Step-by-step deep dive into CRDT algorithms, WebAssembly SIMD operations, and building a responsive multiplayer whiteboard.'
  },
  {
    category: 'AI & Tech',
    title: 'The Real Reason Quantum Computers Might Change Cryptography Forever',
    thumbnail: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop&q=80',
    duration: '22:45',
    youtubeId: '4q1Bv39vX9E',
    desc: 'Visual explanation of Shor’s algorithm, qubit entanglement coherence times, and the roadmap for post-quantum encryption standards.'
  },
  {
    category: 'Gaming',
    title: 'Unreal Engine 5.5 Next-Gen Physics Demonstration: Destruction & Fluid Mechanics',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
    duration: '16:30',
    youtubeId: 'V-_O7nl0Ii0',
    desc: 'Inspecting Chaos destruction grids, Niagara real-time water simulations, and Nanite geometry rendering at 120 FPS.'
  },
  {
    category: 'Chill-out music',
    title: 'Late Night Synthesizer Jam & Cozy Rain Sound for Deep Work & Coding',
    thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
    duration: '3:00:00',
    durationIcon: 'music',
    youtubeId: '21X5lGlDOfg',
    desc: 'Soothing lo-fi chill beats and generative ambient chords paired with soft window rainfall audio.'
  },
  {
    category: 'Formula 1',
    title: 'How Red Bull Aerodynamics Manipulate Floor Vortices and Underbody Ground Effect',
    thumbnail: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&auto=format&fit=crop&q=80',
    duration: '19:15',
    youtubeId: 'y6120QOlsfU',
    desc: 'Wind tunnel telemetry analysis showing how boundary layers detach and create downforce across high-speed chicanes.'
  },
  {
    category: 'Lessons',
    title: 'The Mathematics Behind Neural Network Backpropagation (Visual Guide)',
    thumbnail: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=80',
    duration: '31:50',
    youtubeId: 'hTWKbfoikeg',
    desc: 'Multivariate calculus and chain-rule visualizations explaining gradient descent updates in deep transformer models.'
  },
  {
    category: 'Camping',
    title: 'Solo Winter Camp in a Deep Blizzard with a Hot Tent & Wood Stove',
    thumbnail: 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?w=800&auto=format&fit=crop&q=80',
    duration: '42:10',
    youtubeId: '0e3GPea1Tyg',
    desc: 'Sub-zero winter bushcraft camp in the mountain wilderness with cast iron skillet cooking and snow shelter building.'
  },
  {
    category: 'Podcasts',
    title: 'The Future of Human-AI Interfaces & Spatial Computing with Top Engineers',
    thumbnail: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80',
    duration: '1:15:20',
    youtubeId: '4q1Bv39vX9E',
    desc: 'An open conversation on neural decoders, ultra-low-latency eye tracking, and how computing devices will evolve over the next decade.'
  },
  {
    category: 'Animation',
    title: 'The 12 Principles of Animation Demonstrated in Modern 3D Rigging',
    thumbnail: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800&auto=format&fit=crop&q=80',
    duration: '27:40',
    youtubeId: 'hTWKbfoikeg',
    desc: 'Squash and stretch, anticipation, staging, and follow-through applied inside Blender geometry nodes.'
  },
  {
    category: 'Music',
    title: 'Tokyo Cyberpunk Synthwave Live DJ Mix with Analog Drum Machines',
    thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80',
    duration: '1:20:00',
    durationIcon: 'music',
    youtubeId: '21X5lGlDOfg',
    desc: 'Dark electronic synthwave beats with live Roland TR-808 percussion and nostalgic 80s neon visual atmospheres.'
  },
  {
    category: 'Computer program',
    title: 'Writing an Operating System Kernel in Pure Zig from Scratch',
    thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
    duration: '58:33',
    youtubeId: 'R_7w0qQx8vI',
    desc: 'Bootloader setup, interrupt descriptor tables, virtual memory paging, and simple shell execution on x86_64 architecture.'
  },
  {
    category: 'Explore',
    title: 'Exploring The Most Remote Island Village in the Norwegian Arctic',
    thumbnail: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
    duration: '35:10',
    youtubeId: '0e3GPea1Tyg',
    desc: 'Cinematic documentary exploration of a secluded fishing harbor surrounded by towering snowy fjords and midnight sun.'
  }
];

const TIME_AGO = ['2 hours ago', '5 hours ago', '18 hours ago', '1 day ago', '2 days ago', '4 days ago', '1 week ago', '2 weeks ago'];
const VIEWS = ['48K views', '125K views', '340K views', '780K views', '1.2M views', '2.5M views', '4.1M views'];

/**
 * Generate a new batch of unique BloggerPost objects for infinite scrolling
 */
export function generateInfiniteBatch(pageNumber: number, batchSize = 8, categoryFilter = 'All'): BloggerPost[] {
  const posts: BloggerPost[] = [];

  for (let i = 0; i < batchSize; i++) {
    const uniqueIndex = (pageNumber - 1) * batchSize + i;
    const template = TEMPLATES[uniqueIndex % TEMPLATES.length];
    const creator = CREATORS_POOL[(uniqueIndex + i) % CREATORS_POOL.length];
    const timeAgo = TIME_AGO[(uniqueIndex + i) % TIME_AGO.length];
    const views = VIEWS[(uniqueIndex * 3 + i) % VIEWS.length];
    
    // Choose category: if filtered to a specific category, match it
    const assignedCategory = (categoryFilter && categoryFilter !== 'All') 
      ? categoryFilter 
      : template.category;

    const id = `infinite-post-p${pageNumber}-${i}-${Date.now() % 10000}`;

    posts.push({
      id,
      title: `${template.title} #${pageNumber}.${i + 1}`,
      url: `https://www.youtube.com/watch?v=${template.youtubeId}`,
      youtubeId: template.youtubeId,
      thumbnail: template.thumbnail,
      duration: template.duration,
      durationIcon: template.durationIcon,
      author: {
        name: creator.name,
        avatar: creator.avatar,
        verified: creator.verified,
        subscribers: creator.subscribers
      },
      views,
      publishedTime: timeAgo,
      category: assignedCategory,
      description: template.desc,
      likes: Math.floor(12000 + (uniqueIndex * 4321) % 180000),
      commentsCount: Math.floor(300 + (uniqueIndex * 157) % 4500),
      comments: [
        {
          id: `inf-c-${uniqueIndex}-1`,
          author: 'TechEnthusiast',
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80',
          text: 'This breakdown is top tier! Keep making content like this 🙌',
          timeAgo: '1 hour ago',
          likes: 64
        }
      ]
    });
  }

  return posts;
}
