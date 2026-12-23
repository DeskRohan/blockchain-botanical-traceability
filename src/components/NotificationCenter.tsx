import React, { useState, useEffect } from 'react';
import { UserNotification } from '../types/index.js';
import { firebaseService } from '../services/firebaseService.js';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  FileText,
  X,
  Trash2,
  ArrowRight,
  Tag,
} from 'lucide-react';

interface NotificationCenterProps {
  userId: string;
  onNavigate: (screen: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  userId,
  onNavigate,
}) => {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const fetchNotifs = async () => {
    if (!userId) return;
    try {
      const data = await firebaseService.getUserNotifications(userId);
      setNotifications(data);
    } catch (e) {
      console.warn('Could not fetch notifications:', e);
    }
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 8000);
    return () => clearInterval(interval);
  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNotificationClick = async (notif: UserNotification) => {
    if (!notif.read) {
      await firebaseService.markNotificationRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
    }
    setIsOpen(false);

    if (notif.type === 'BATCH_CREATED') {
      onNavigate('dashboard');
    } else if (
      notif.type === 'KYC_APPROVED' ||
      notif.type === 'KYC_REJECTED' ||
      notif.type === 'KYC_SUBMITTED'
    ) {
      onNavigate('profile');
    }
  };

  const handleClearAll = async () => {
    if (!userId) return;
    setIsClearing(true);
    try {
      await firebaseService.clearAllUserNotifications(userId);
      setNotifications([]);
    } catch (e) {
      console.error('Failed to clear notifications:', e);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg bg-white hover:bg-[#F3F0E9] border border-botani-border text-[#302D2B] transition-colors"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-md bg-[#0053E2] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/15 sm:bg-transparent"
          onClick={() => setIsOpen(false)}
        />
      )}

      {isOpen && (
        <div className="fixed inset-x-3 top-20 sm:absolute sm:inset-auto sm:right-0 sm:mt-2 sm:w-96 max-w-sm mx-auto sm:mx-0 max-h-[80dvh] bg-white border border-botani-border rounded-2xl shadow-elevated z-50 flex flex-col overflow-hidden animate-fadeIn">
          <div className="px-4 py-3 bg-[#FCFAF6] border-b border-botani-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#0053E2]" />
              <h4 className="font-semibold text-sm text-[#302D2B]">Activity Alerts</h4>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#0053E2]/10 text-[#0053E2] text-[10px] font-bold tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-[#66635C] hover:text-[#302D2B] hover:bg-[#F3F0E9]"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-botani-border-subtle custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-[#66635C] text-xs">
                No notifications right now.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3.5 hover:bg-[#FCFAF6] transition-colors cursor-pointer flex items-start gap-3 ${
                    !n.read ? 'bg-[#0053E2]/[0.03]' : ''
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {n.type === 'BATCH_CREATED' && (
                      <div className="w-7 h-7 rounded-lg bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center">
                        <Tag className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {n.type === 'KYC_APPROVED' && (
                      <div className="w-7 h-7 rounded-lg bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {n.type === 'KYC_REJECTED' && (
                      <div className="w-7 h-7 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {n.type === 'KYC_SUBMITTED' && (
                      <div className="w-7 h-7 rounded-lg bg-[#FFF7DC] text-[#B45309] flex items-center justify-center">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-xs font-semibold text-[#302D2B] truncate">{n.title}</h5>
                      <span className="text-[10px] text-[#827F77] shrink-0 tabular-nums">
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-[#66635C] leading-snug">{n.message}</p>
                    <div className="text-[10px] font-semibold text-[#0053E2] flex items-center gap-1 pt-0.5">
                      <span>
                        {n.type === 'BATCH_CREATED'
                          ? 'View Batch Records'
                          : 'View Verification Details'}
                      </span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-2.5 bg-[#FCFAF6] border-t border-botani-border text-center">
              <button
                type="button"
                onClick={handleClearAll}
                disabled={isClearing}
                className="text-xs font-semibold text-red-600 hover:text-red-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isClearing ? 'Clearing...' : 'Clear Notifications'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
