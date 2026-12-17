import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { VideoPlayerView } from '../components/VideoPlayerView';
import { VideoPost, ThemeConfig } from '../types';
import { getPostById, getPostsPaginated, incrementVideoViews, formatCount } from '../data/api';

interface WatchPageProps {
  config: ThemeConfig;
}

export const WatchPage: React.FC<WatchPageProps> = ({ config }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<VideoPost | null>(null);
  const [recommended, setRecommended] = useState<VideoPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);

    Promise.all([
      getPostById(id),
      getPostsPaginated({ page: 1, pageSize: 12, sort: 'trending' })
    ])
      .then(([found, recRes]) => {
        if (!active) return;
        setPost(found || null);
        setRecommended(recRes.items);
        setLoading(false);

        if (found) {
          incrementVideoViews(id).then((newViews) => {
            if (active && newViews > 0) {
              setPost((prev) =>
                prev ? { ...prev, views: `${formatCount(newViews)} views` } : prev
              );
            }
          });
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-2 md:px-6 py-4 animate-pulse">
        <div className="h-8 w-32 bg-[#222] rounded-full mb-4" />
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 space-y-4">
            <div className="w-full aspect-video rounded-2xl bg-[#1e1e1e]" />
            <div className="h-6 bg-[#272727] rounded w-3/4" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#272727]" />
              <div className="space-y-2">
                <div className="h-3.5 w-36 bg-[#272727] rounded" />
                <div className="h-2.5 w-24 bg-[#222] rounded" />
              </div>
            </div>
          </div>
          <div className="w-full lg:w-96 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-2.5">
                <div className="w-40 aspect-video rounded-lg bg-[#222]" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-[#272727] rounded w-full" />
                  <div className="h-2.5 bg-[#222] rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-white">Video not found</h2>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-xl bg-[#FF6A39] text-white text-xs font-bold cursor-pointer"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <VideoPlayerView
      post={post}
      config={config}
      recommendedPosts={recommended}
      onSelectPost={(p) => navigate(`/watch/${p.id}`)}
      onBack={() => navigate('/')}
    />
  );
};
