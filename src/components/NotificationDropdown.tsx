import React, { useRef, useEffect } from 'react';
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
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { NotificationType } from '../types';

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  isOpen,
  onClose,
  isDark
}) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocialStore();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const renderIcon = (type: NotificationType) => {
    switch (type) {
      case 'gift':
        return <Gift className="w-3.5 h-3.5 text-amber-400" />;
      case 'follow':
        return <UserPlus className="w-3.5 h-3.5 text-blue-400" />;
      case 'comment':
      case 'reply':
        return <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />;
      case 'repost':
        return <Share2 className="w-3.5 h-3.5 text-purple-400" />;
      case 'live_start':
        return <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />;
      default:
        return <Flame className="w-3.5 h-3.5 text-[#FF6A39]" />;
    }
  };

  return (
    <div
      ref={dropdownRef}
      className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl border z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
        isDark
          ? 'bg-[#14201C] border-[#24312C] text-gray-200'
          : 'bg-white border-gray-200 text-gray-900'
      }`}
    >
      {/* Header */}
      <div className="p-3.5 px-4 border-b border-[#24312C] flex items-center justify-between bg-[#0E1714]/60">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#FF6A39]" />
          <h3 className="text-sm font-bold text-white">Notifications</h3>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#FF6A39] text-white text-[10px] font-bold">
              {unreadCount} new
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="max-h-[380px] overflow-y-auto divide-y divide-[#24312C]/60">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-xs">
            No notifications right now. Activity will appear here!
          </div>
        ) : (
          notifications.slice(0, 8).map((item) => (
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
                  onClose();
                }
              }}
              className={`p-3.5 px-4 flex items-start gap-3 transition-colors cursor-pointer ${
                !item.isRead
                  ? isDark
                    ? 'bg-[#182620]'
                    : 'bg-orange-50/60'
                  : isDark
                  ? 'hover:bg-[#1a2924]'
                  : 'hover:bg-gray-50'
              }`}
            >
              {/* Avatar + Action Badge */}
              <div className="relative shrink-0 mt-0.5">
                <img
                  src={item.actorAvatar}
                  alt={item.actorName}
                  className="w-9 h-9 rounded-full object-cover border border-[#24312C]"
                />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#0E1714] border border-[#24312C] flex items-center justify-center">
                  {renderIcon(item.type)}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-200 leading-snug">
                  <strong className="text-white font-bold">{item.actorName}</strong>{' '}
                  <span className="text-gray-300">{item.message}</span>
                </p>
                {item.targetTitle && (
                  <p className="text-[11px] text-[#FF6A39] truncate font-medium mt-0.5">
                    {item.targetTitle}
                  </p>
                )}
                <span className="text-[10px] text-gray-500 mt-1 block">
                  {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              {/* Unread Dot */}
              {!item.isRead && (
                <div className="w-2 h-2 rounded-full bg-[#FF6A39] shrink-0 mt-2 animate-pulse" />
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer view all */}
      <div className="p-2.5 px-4 bg-[#0E1714]/80 border-t border-[#24312C] text-center">
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate('/notifications');
          }}
          className="w-full text-xs font-bold text-[#FF6A39] hover:underline flex items-center justify-center gap-1 py-1 cursor-pointer"
        >
          <span>View all activity feed</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
