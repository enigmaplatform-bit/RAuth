import React, { useState } from 'react';
import { X, Plus, Youtube, Image as ImageIcon, Sparkles } from 'lucide-react';
import { VideoPost, ThemeConfig } from '../types';
import { RauthMarkIcon } from './RauthLogo';

interface CreatePostModalProps {
  config: ThemeConfig;
  isOpen: boolean;
  onClose: () => void;
  onAddPost: (post: VideoPost) => void;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  config,
  isOpen,
  onClose,
  onAddPost
}) => {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [title, setTitle] = useState('');
  const [channelName, setChannelName] = useState(config.channelName || 'My Channel');
  const [duration, setDuration] = useState('15:20');
  const [category, setCategory] = useState('Lessons');
  const [description, setDescription] = useState('');
  const [customThumbnail, setCustomThumbnail] = useState('');
  const [isMature, setIsMature] = useState(false);

  if (!isOpen) return null;

  const extractYoutubeId = (url: string): string | null => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const handleYoutubeUrlChange = (url: string) => {
    setYoutubeUrl(url);
    const id = extractYoutubeId(url);
    if (id) {
      setCustomThumbnail(`https://img.youtube.com/vi/${id}/maxresdefault.jpg`);
      if (!title) {
        setTitle('New Rauth Video Post');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const ytId = extractYoutubeId(youtubeUrl);
    const thumb =
      customThumbnail.trim() ||
      (ytId
        ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
        : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80');

    const newPost: VideoPost = {
      id: `post-${Date.now()}`,
      title: title.trim(),
      url: youtubeUrl || '#',
      youtubeId: ytId || undefined,
      thumbnail: thumb,
      duration: duration || '10:00',
      author: {
        name: channelName.trim() || 'Creator',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
        verified: true,
        subscribers: '100K'
      },
      views: '1.2K views',
      publishedTime: 'Just now',
      category: category || 'All',
      description:
        description.trim() ||
        'Welcome to this video on Rauth! Check out the description and follow for more content.',
      ageRestricted: isMature,
      isMature,
      likes: 54,
      commentsCount: 2,
      comments: [
        {
          id: `c-${Date.now()}`,
          author: 'Alex Dev',
          avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=80&auto=format&fit=crop&q=80',
          text: 'Great upload! Loving the high-bitrate streaming on Rauth.',
          timeAgo: 'Just now',
          likes: 2
        }
      ]
    };

    onAddPost(newPost);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-in fade-in duration-200">
      <div className="bg-[#0f0f0f] border border-[#2a2a2a] w-full max-w-lg rounded-xl flex flex-col shadow-2xl overflow-hidden text-white max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between bg-[#121212]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] p-1 flex items-center justify-center text-white font-bold">
              <RauthMarkIcon size={20} color={config.accentColor || '#FF6A39'} />
            </div>
            <div>
              <h3 className="font-bold text-base">Publish Video or Broadcast</h3>
              <p className="text-xs text-gray-400">Share high-definition videos with the Rauth community</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#272727] text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
              <Youtube className="w-3.5 h-3.5 text-red-500" />
              <span>Rauth Video URL (Optional)</span>
            </label>
            <input
              type="text"
              value={youtubeUrl}
              onChange={(e) => handleYoutubeUrlChange(e.target.value)}
              placeholder="https://www.rauth.com/watch?v=... or video link"
              className="w-full bg-[#121212] border border-[#333] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Video / Post Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Next.js 15 Complete Full Stack Course"
              className="w-full bg-[#121212] border border-[#333] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Channel / Author
              </label>
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="Channel name"
                className="w-full bg-[#121212] border border-[#333] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Duration Badge
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 14:30"
                className="w-full bg-[#121212] border border-[#333] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Category / Label
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#121212] border border-[#333] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="Lessons">Lessons</option>
              <option value="Computer program">Computer program</option>
              <option value="Gaming">Gaming</option>
              <option value="Chill-out music">Chill-out music</option>
              <option value="Formula 1">Formula 1</option>
              <option value="Podcasts">Podcasts</option>
              <option value="Klips">Klips</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Post Description / Summary
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a brief overview of the post..."
              className="w-full bg-[#121212] border border-[#333] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#151515] border border-[#2a2a2a] cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={isMature}
              onChange={(e) => setIsMature(e.target.checked)}
              className="mt-0.5 accent-[#FF6A39] w-4 h-4 rounded"
            />
            <div>
              <span className="font-bold text-white block">Mature content (18+)</span>
              <span className="text-gray-400 text-[11px]">
                Restrict visibility for accounts under 18 and users with mature filters enabled.
              </span>
            </div>
          </label>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-500 shadow-lg flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Feed</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
