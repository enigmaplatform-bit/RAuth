import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, UploadCloud, Film } from 'lucide-react';

export const StudioUploadPage: React.FC = () => {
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
            <UploadCloud className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-black text-white">Upload Video Flow</h1>
          <p className="text-gray-400 text-sm max-w-md mx-auto">
            Upload flow — not yet built.
          </p>

          {/*
            TODO: A real video processing and transcoding service (e.g. AWS MediaConvert,
            Cloudflare Stream, or Mux) needs to be integrated here to handle video uploads,
            resolution chunking (1080p/720p/480p), thumbnail generation, and database insertion
            into the 'videos' table.
          */}

          <div className="pt-4 border-t border-[#24312C] text-xs text-gray-500 font-mono">
            Pipeline Architecture: Transcoding Service Integration Pending
          </div>
        </div>
      </div>
    </div>
  );
};
