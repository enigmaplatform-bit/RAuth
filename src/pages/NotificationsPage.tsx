import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocialStore } from '../stores/useSocialStore';
import {
  Bell,
  CheckCheck,
  Flame,
  UserPlus,
  MessageSquare,
  Gift,
  Share2,
  Radio,
  Filter,
  Trash2
} from 'lucide-react';
import { NotificationType } from '../types';

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading } = useSocialStore();
  const [filter, setFilter] = useState<'all' | 'unread' | 'gifts' | 'comments'>('all');
  const navigate = useNavigate();

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'gifts') return n.type === 'gift' || n.type === 'tip';
    if (filter === 'comments') return n.type === 'comment' || n.type === 'reply';
    return true;
  });

  const renderIcon = (type: NotificationType) => {
    switch (type) {
      case 'gift':
        return <Gift className="w-4 h-4 text-amber-400" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-blue-400" />;
      case 'comment':
      case 'reply':
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case 'repost':
        return <Share2 className="w-4 h-4 text-purple-400" />;
      case 'live_start':
        return <Radio className="w-4 h-4 text-red-500 animate-pulse" />;
      default:
        return <Flame className="w-4 h-4 text-[#FF6A39]" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#24312C] mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6A39] to-rose-600 flex items-center justify-center shadow-md">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Activity &amp; Notifications
              </h1>
              <p className="text-xs text-gray-400">
                Track live gifts, followers, mentions, and video engagements
              </p>
            </div>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="px-4 py-2 rounded-xl bg-[#14201C] hover:bg-[#1f2e29] border border-[#24312C] text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-2 transition-all cursor-pointer shadow-sm"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all ({unreadCount}) as read</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            filter === 'all'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          All Activity ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            filter === 'unread'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          Unread ({unreadCount})
        </button>
        <button
          onClick={() => setFilter('gifts')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            filter === 'gifts'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          Gifts &amp; Hype Tips
        </button>
        <button
          onClick={() => setFilter('comments')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            filter === 'comments'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          Comments &amp; Replies
        </button>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {isLoading && notifications.length === 0 ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-[#14201C] border border-[#24312C] flex items-start gap-4 animate-pulse"
            >
              <div className="w-11 h-11 rounded-full bg-[#1b2924] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-[#1f302a]" />
                <div className="h-3 w-3/4 rounded bg-[#1f302a]" />
              </div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#14201C] border border-[#24312C] text-gray-400">
            <Bell className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="font-semibold text-white">No notifications matching this filter</p>
            <p className="text-xs text-gray-500 mt-1">When someone interacts with your streams or videos, they will appear here.</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                markAsRead(item.id);
                if (item.targetId) {
                  if (item.type === 'gift') {
                    navigate('/battles');
                  } else {
                    navigate(`/watch/${item.targetId}`);
                  }
                }
              }}
              className={`p-4 rounded-2xl border transition-all flex items-start gap-4 cursor-pointer ${
                !item.isRead
                  ? 'bg-[#182620] border-[#FF6A39]/30 shadow-md shadow-[#FF6A39]/5'
                  : 'bg-[#14201C] border-[#24312C] hover:bg-[#1a2924]'
              }`}
            >
              <div className="relative shrink-0 mt-1">
                <img
                  src={item.actorAvatar}
                  alt={item.actorName}
                  className="w-11 h-11 rounded-full object-cover border-2 border-[#24312C]"
                />
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#0E1714] border border-[#24312C] flex items-center justify-center shadow">
                  {renderIcon(item.type)}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>{item.actorName}</span>
                    <span className="text-xs font-mono font-normal text-gray-400">{item.actorHandle}</span>
                  </h4>
                  <span className="text-[11px] text-gray-500 shrink-0">
                    {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <p className="text-sm text-gray-300 mt-1 leading-relaxed">
                  {item.message}
                </p>

                {item.targetTitle && (
                  <div className="mt-2.5 p-2 px-3 rounded-lg bg-[#0E1714] border border-[#24312C] text-xs text-[#FF6A39] font-medium inline-block truncate max-w-full">
                    📺 {item.targetTitle}
                  </div>
                )}
              </div>

              {!item.isRead && (
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF6A39] shrink-0 mt-3 animate-pulse" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
