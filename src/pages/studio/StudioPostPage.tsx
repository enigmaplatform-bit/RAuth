import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Plus } from 'lucide-react';

export const StudioPostPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0B0F0E] text-white p-6 sm:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          to="/studio"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#FF6A39] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Creator Studio
        </Link>

        <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-[#24312C] text-[#FF6A39] flex items-center justify-center mx-auto shadow-inner">
            <ImageIcon className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-black text-white">Create Community Post</h1>
          <p className="text-gray-400 text-sm max-w-md mx-auto">
            Create Post flow — not yet built.
          </p>

          {/*
            TODO: A real storage upload service (e.g. Supabase Storage bucket or Cloudflare Images)
            needs to be wired here to allow image selection, client-side cropping/compression,
            and database insertion into the 'posts' table with user captions and tags.
          */}

          <div className="pt-4 border-t border-[#24312C] text-xs text-gray-500 font-mono">
            Pipeline Architecture: Supabase Storage CDN Image Pipeline Pending
          </div>
        </div>
      </div>
    </div>
  );
};
