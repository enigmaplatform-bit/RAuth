import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, Radio, Flame, Compass, BookOpen, ArrowLeft } from 'lucide-react';
import { ThemeConfig } from '../types';

interface NotFoundPageProps {
  config: ThemeConfig;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ config }) => {
  const navigate = useNavigate();
  const isDark = config.themeMode === 'dark';

  return (
    <div
      className={`min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-16 transition-colors ${
        isDark ? 'bg-[#0f0f0f] text-white' : 'bg-[#f9f9f9] text-gray-900'
      }`}
    >
      <div
        className={`max-w-lg w-full rounded-3xl border p-8 sm:p-10 text-center space-y-6 shadow-xl ${
          isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
        }`}
      >
        <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#FF6A39]/15 border border-[#FF6A39]/30 text-[#FF6A39] font-mono text-xs font-black tracking-widest uppercase">
          404 · Page Not Found
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            This channel or page doesn&apos;t exist
          </h1>
          <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            The video, stream, or link you followed may have been moved or removed. Pick a destination below to jump back in.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Home Feed</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#1d1d1d] border-[#2e2e2e] hover:bg-[#262626] text-gray-200'
                : 'bg-gray-100 border-gray-200 hover:bg-gray-200 text-gray-800'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back</span>
          </button>
        </div>

        <div className="pt-4 border-t border-[#262626]/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            type="button"
            onClick={() => navigate('/streams')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#222] text-gray-300' : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-[#FF6A39]" />
            <span>Streams</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/shorts')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#222] text-gray-300' : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-[#FF6A39]" />
            <span>Klips</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#222] text-gray-300' : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-rose-500" />
            <span>Explore</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/articles')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#222] text-gray-300' : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            <span>Articles</span>
          </button>
        </div>
      </div>
    </div>
  );
};
