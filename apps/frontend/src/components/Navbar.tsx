import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { NotificationDto } from '@repo-manager/shared';
import {
  FolderGit2,
  Settings,
  History,
  LogOut,
  ShieldCheck,
  Bell,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [showNotifications, setShowNotifications] = useState(false);

  // Fetch notifications
  const { data: notificationsResponse } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res: any = await apiClient.get('/notifications');
      return res.data as { notifications: NotificationDto[]; unreadCount: number };
    },
    enabled: !!user,
    refetchInterval: 15000, // Poll every 15 seconds
  });

  const notifications = notificationsResponse?.notifications || [];
  const unreadCount = notificationsResponse?.unreadCount || 0;

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiClient.post(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      return apiClient.post('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  if (!user) return null;

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="bg-sky-50 backdrop-blur-sm border-b border-sky-100 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/dashboard" className="flex items-center gap-2 font-bold text-xl text-sky-800">
              <div className="p-2 bg-sky-100 text-sky-800 rounded-lg">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <span>PT Repo Manager</span>
            </Link>

            <div className="hidden sm:flex space-x-4">
              <Link
                to="/dashboard"
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/dashboard')
                    ? 'bg-sky-100 text-sky-800 font-semibold'
                    : 'text-sky-700 hover:text-sky-900 hover:bg-sky-100'
                }`}
              >
                <FolderGit2 className="w-4 h-4" />
                Dashboard
              </Link>

              <Link
                to="/settings"
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/settings')
                    ? 'bg-sky-100 text-sky-800 font-semibold'
                    : 'text-sky-700 hover:text-sky-900 hover:bg-sky-100'
                }`}
              >
                <Settings className="w-4 h-4" />
                Settings
              </Link>

              <Link
                to="/audit"
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/audit')
                    ? 'bg-sky-100 text-sky-800 font-semibold'
                    : 'text-sky-700 hover:text-sky-900 hover:bg-sky-100'
                }`}
              >
                <History className="w-4 h-4" />
                Audit Log
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Persistent yellow CTA */}
            <Link to="/audit" className="hidden sm:inline-flex items-center gap-2 px-3 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-900 rounded-md text-sm font-semibold">
              <History className="w-4 h-4" />
              Audit
            </Link>
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg relative transition-colors"
                title="In-App Warnings & Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="p-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-slate-700" />
                      <span className="text-xs font-semibold text-slate-900">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.2 rounded-full">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllReadMutation.mutate()}
                        className="text-[11px] text-sky-600 hover:underline font-medium"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-slate-400 text-xs">No notifications yet</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 transition-colors flex gap-2.5 items-start ${
                            n.read ? 'bg-white text-slate-500' : 'bg-amber-50/50 text-slate-800 font-medium'
                          }`}
                        >
                          <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${n.severity === 'danger' ? 'text-rose-600' : 'text-amber-600'}`} />
                          <div className="flex-1">
                            <p className="text-xs">{n.message}</p>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {!n.read && (
                            <button
                              onClick={() => markReadMutation.mutate(n.id)}
                              className="text-slate-400 hover:text-slate-700 p-1"
                              title="Mark as read"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold px-2.5 py-1 bg-sky-50 text-sky-700 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
              Tech Lead Access
            </div>

            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <img
                src={user.avatarUrl}
                alt={user.username}
                className="w-8 h-8 rounded-full border border-slate-300"
              />
              <span className="text-sm font-medium text-slate-700 hidden md:inline">
                {user.name || user.username}
              </span>
              <button
                onClick={logout}
                title="Logout"
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
