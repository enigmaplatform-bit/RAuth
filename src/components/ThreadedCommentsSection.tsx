import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSocialStore } from '../stores/useSocialStore';
import { useAuthStore, isDemoModeEnabled } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  MessageSquare,
  ThumbsUp,
  CornerDownRight,
  Send,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Flag
} from 'lucide-react';
import { ThreadedCommentItem } from '../types';

interface ThreadedCommentsSectionProps {
  targetId: string;
  isDark: boolean;
  initialCommentsCount?: number;
}

export const ThreadedCommentsSection: React.FC<ThreadedCommentsSectionProps> = ({
  targetId,
  isDark
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    getCommentsForTarget,
    fetchCommentsForTarget,
    isLoadingComments,
    addComment,
    toggleLikeComment
  } = useSocialStore();
  const { user, isAuthenticated } = useAuthStore();

  const [newCommentText, setNewCommentText] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (targetId) {
      void fetchCommentsForTarget(targetId);
    }
  }, [targetId, fetchCommentsForTarget]);

  const dynamicComments = getCommentsForTarget(targetId);

  // Demo-only seeded comments when running strictly offline demo mode
  const demoComments: ThreadedCommentItem[] = useMemo(
    () =>
      isDemoModeEnabled && !isSupabaseConfigured
        ? [
            {
              id: `seed-1-${targetId}`,
              authorId: 'usr-kai',
              authorName: 'Kai Cenat',
              authorHandle: '@kaicenat',
              authorAvatar:
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
              authorVerified: true,
              body: 'The real-time live battle mechanics on Rauth are next level! Card multipliers completely changed our strategy.',
              likes: 342,
              isLiked: false,
              timeAgo: '2 hours ago',
              createdAt: new Date().toISOString(),
              replies: [
                {
                  id: `seed-1-rep-1-${targetId}`,
                  authorId: 'usr-speed',
                  authorName: 'IShowSpeed',
                  authorHandle: '@ishowspeed',
                  authorAvatar:
                    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80',
                  authorVerified: true,
                  body: 'Bro I need a rematch ASAP! My 2x multiplier card did not trigger in time.',
                  likes: 89,
                  isLiked: false,
                  timeAgo: '1 hour ago',
                  createdAt: new Date().toISOString()
                }
              ]
            }
          ]
        : [],
    [targetId]
  );

  const allComments = [...dynamicComments, ...demoComments];
  const totalCount = useMemo(
    () => allComments.reduce((sum, c) => sum + 1 + (c.replies?.length || 0), 0),
    [allComments]
  );

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return;
    }
    action();
  };

  const handleAddTopComment = (e: React.FormEvent) => {
    e.preventDefault();
    requireAuth(() => {
      if (!newCommentText.trim()) return;
      addComment(targetId, newCommentText.trim());
      setNewCommentText('');
    });
  };

  const handleAddReply = (parentId: string) => {
    requireAuth(() => {
      if (!replyText.trim()) return;
      addComment(targetId, replyText.trim(), parentId);
      setReplyText('');
      setReplyingToId(null);
      setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
    });
  };

  const toggleReplies = (commentId: string) => {
    setExpandedReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#FF6A39]" />
          <h3 className="text-lg font-bold text-white">
            Comments ({totalCount})
          </h3>
        </div>
      </div>

      {/* Top Comment Input Box */}
      <form onSubmit={handleAddTopComment} className="flex items-start gap-3">
        <img
          src={
            user?.avatarUrl ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'
          }
          alt={user?.displayName || 'User'}
          className="w-10 h-10 rounded-full object-cover border border-[#24312C] shrink-0 mt-0.5"
        />

        <div className="flex-1 space-y-2">
          <textarea
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder={
              isAuthenticated
                ? 'Add a public comment or reply to this creator...'
                : 'Sign in to add a comment...'
            }
            rows={2}
            className={`w-full p-3 rounded-2xl border text-xs text-white placeholder:text-gray-500 focus:outline-none transition-colors resize-none ${
              isDark
                ? 'bg-[#14201C] border-[#24312C] focus:border-[#FF6A39]'
                : 'bg-white border-gray-200 focus:border-[#FF6A39] text-gray-900'
            }`}
          />

          <div className="flex items-center justify-end gap-2">
            {newCommentText && (
              <button
                type="button"
                onClick={() => setNewCommentText('')}
                className="px-3 py-1.5 text-xs text-gray-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isAuthenticated && !newCommentText.trim()}
              className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] text-white text-xs font-bold shadow-sm transition-all active:scale-95 disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Comment' : 'Sign in to comment'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Comment List with Threading */}
      <div className="space-y-4 pt-2">
        {isLoadingComments && allComments.length === 0 ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((k) => (
              <div key={k} className="p-4 rounded-2xl bg-[#14201C]/40 border border-[#24312C] flex gap-3">
                <div className="w-9 h-9 rounded-full bg-[#24312C] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-36 bg-[#24312C] rounded" />
                  <div className="h-3 w-4/5 bg-[#1b2b25] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : allComments.length === 0 ? (
          <div className="py-10 text-center rounded-2xl border border-[#24312C] bg-[#14201C]/30 text-gray-400 text-xs space-y-1">
            <MessageSquare className="w-8 h-8 mx-auto text-gray-500 opacity-50 mb-2" />
            <p className="font-semibold text-gray-300">No comments yet</p>
            <p className="text-gray-500">Be the first to share your thoughts on this video.</p>
          </div>
        ) : (
          allComments.map((comment) => (
          <div
            key={comment.id}
            className="p-4 rounded-2xl bg-[#14201C]/60 border border-[#24312C] space-y-3"
          >
            {/* Top-Level Comment Content */}
            <div className="flex items-start gap-3">
              <img
                src={comment.authorAvatar}
                alt={comment.authorName}
                className="w-9 h-9 rounded-full object-cover border border-[#24312C] shrink-0"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    {comment.authorName}
                    {comment.authorVerified && (
                      <ShieldCheck className="w-3 h-3 text-[#FF6A39]" />
                    )}
                  </span>
                  <span className="text-[11px] text-gray-400 font-mono">
                    {comment.authorHandle}
                  </span>
                  <span className="text-[10px] text-gray-500">• {comment.timeAgo}</span>
                </div>

                <p className="text-xs text-gray-200 leading-relaxed">{comment.body}</p>

                {/* Comment Actions */}
                <div className="flex items-center gap-4 mt-2.5">
                  <button
                    type="button"
                    onClick={() => requireAuth(() => toggleLikeComment(targetId, comment.id))}
                    className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      comment.isLiked ? 'text-[#FF6A39]' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{comment.likes}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      requireAuth(() =>
                        setReplyingToId(replyingToId === comment.id ? null : comment.id)
                      )
                    }
                    className="text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <CornerDownRight className="w-3.5 h-3.5 text-[#FF6A39]" />
                    <span>Reply</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      useSafetyStore.getState().openReportModal({
                        targetType: 'comment',
                        targetId: comment.id,
                        targetOwnerId: comment.authorId,
                        targetTitle: comment.body.slice(0, 80),
                        targetAuthorName: comment.authorName
                      })
                    }
                    className="text-xs font-medium text-gray-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer transition-colors"
                    title="Report comment"
                  >
                    <Flag className="w-3 h-3" />
                    <span>Report</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Inline Reply Input */}
            {replyingToId === comment.id && (
              <div className="ml-10 pl-3 border-l-2 border-[#FF6A39]/50 flex items-start gap-2 pt-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Replying to ${comment.authorHandle}...`}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39]"
                />
                <button
                  type="button"
                  onClick={() => handleAddReply(comment.id)}
                  disabled={!replyText.trim()}
                  className="px-3 py-1.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  Reply
                </button>
                <button
                  type="button"
                  onClick={() => setReplyingToId(null)}
                  className="px-2 py-1.5 text-xs text-gray-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Nested Replies Section */}
            {comment.replies && comment.replies.length > 0 && (
              <div className="ml-6 sm:ml-10 pl-3 sm:pl-4 border-l-2 border-[#24312C] space-y-3 pt-2">
                {/* Collapse / Expand Toggle */}
                <button
                  type="button"
                  onClick={() => toggleReplies(comment.id)}
                  className="text-xs font-bold text-[#FF6A39] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {expandedReplies[comment.id] !== false ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Hide {comment.replies.length} replies</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>View {comment.replies.length} replies</span>
                    </>
                  )}
                </button>

                {/* Indented reply nodes */}
                {expandedReplies[comment.id] !== false && (
                  <div className="space-y-3 pt-1">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="flex items-start gap-2.5">
                        <img
                          src={reply.authorAvatar}
                          alt={reply.authorName}
                          className="w-7 h-7 rounded-full object-cover border border-[#24312C] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-xs font-bold text-white flex items-center gap-1">
                              {reply.authorName}
                              {reply.authorVerified && (
                                <ShieldCheck className="w-3 h-3 text-[#FF6A39]" />
                              )}
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              {reply.authorHandle}
                            </span>
                            <span className="text-[9px] text-gray-500">• {reply.timeAgo}</span>
                          </div>
                          <p className="text-xs text-gray-300">{reply.body}</p>
                          <button
                            type="button"
                            onClick={() =>
                              useSafetyStore.getState().openReportModal({
                                targetType: 'comment',
                                targetId: reply.id,
                                targetOwnerId: reply.authorId,
                                targetTitle: reply.body.slice(0, 80),
                                targetAuthorName: reply.authorName
                              })
                            }
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-gray-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Flag className="w-3 h-3" /> Report
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          ))
        )}
      </div>
    </div>
  );
};
