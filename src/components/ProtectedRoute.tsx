import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore, isDemoModeEnabled } from '../stores/useAuthStore';
import { Lock, Sparkles, LogIn, UserPlus } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading, loginAsDemoUser } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#FF6A39] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 font-medium">Verifying Rauth session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const returnTarget = `${location.pathname}${location.search}`;
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[#14201C] border border-[#24312C] shadow-2xl text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#FF6A39]/20 to-purple-600/20 border border-[#FF6A39]/40 flex items-center justify-center mb-5 shadow-lg">
            <Lock className="w-8 h-8 text-[#FF6A39]" />
          </div>

          <h2 className="text-2xl font-black text-white tracking-tight mb-2">
            Sign In Required
          </h2>
          <p className="text-sm text-gray-300 mb-6 leading-relaxed">
            Sign in to access Creator Studio, upload videos, start live broadcasts, manage direct messages, and customize your channel.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => navigate('/login', { state: { from: returnTarget } })}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] hover:to-rose-500 text-white font-bold text-sm shadow-lg shadow-[#FF6A39]/25 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to Continue</span>
            </button>

            <button
              onClick={() => navigate('/signup', { state: { from: returnTarget } })}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1f2e29] hover:bg-[#283b35] text-gray-200 border border-[#2e423b] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <UserPlus className="w-4 h-4 text-gray-400" />
              <span>Create New Account</span>
            </button>

            {isDemoModeEnabled && (
              <div className="pt-3 border-t border-[#24312C]">
                <button
                  onClick={() => loginAsDemoUser()}
                  className="w-full py-2 text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Instant 1-Click Demo Login</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
