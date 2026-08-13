import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { SystemConfigDto } from '@repo-manager/shared';
import { Settings as SettingsIcon, Save, Play, ShieldAlert, CheckCircle2 } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<Partial<SystemConfigDto>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res: any = await apiClient.get('/settings');
      const config: SystemConfigDto = res.data;
      setFormData(config);
      return config;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: Partial<SystemConfigDto>) => {
      return apiClient.post('/settings/update', data);
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Settings saved successfully' });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['repos'] });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  const triggerSchedulerMutation = useMutation({
    mutationFn: async () => {
      return apiClient.post('/scheduler/trigger');
    },
    onSuccess: (res: any) => {
      const details = res.data?.data?.details?.join(', ') || 'Retention check completed';
      setFeedback({ type: 'success', message: `Scheduler trigger completed: ${details}` });
      queryClient.invalidateQueries({ queryKey: ['repos'] });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading settings...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-sky-100 text-sky-800 rounded-xl">
          <SettingsIcon className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Configuration</h1>
          <p className="text-xs text-sky-700">Manage repository lifecycle policies and organization target settings</p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card-bg rounded-xl shadow-sm p-6 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">Repository Retention & Rules</h2>
          <p className="text-xs text-sky-700">
            Define default lifecycle rules for all candidate practical test repositories.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Repository Prefix</label>
            <input
              type="text"
              value={formData.repoPrefix || ''}
              onChange={(e) => setFormData({ ...formData, repoPrefix: e.target.value })}
              placeholder="pt-"
              className="w-full px-3.5 py-2 border border-sky-100 rounded-lg text-xs font-mono focus:ring-2 focus:ring-sky-300 focus:outline-none"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Only repositories starting with this prefix will be managed by the application.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Organization (Optional)</label>
            <input
              type="text"
              value={formData.githubOrg || ''}
              onChange={(e) => setFormData({ ...formData, githubOrg: e.target.value })}
              placeholder="e.g. my-company-org"
              className="w-full px-3.5 py-2 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1">Leave empty to target personal GitHub user repositories.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Retention Days</label>
            <input
              type="number"
              min="1"
              max="365"
              value={formData.retentionDays || 90}
              onChange={(e) => setFormData({ ...formData, retentionDays: parseInt(e.target.value, 10) })}
              className="w-full px-3.5 py-2 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">Number of days before a repository is considered expired.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Warning Days Period</label>
            <input
              type="number"
              min="1"
              max="60"
              value={formData.warningDays || 7}
              onChange={(e) => setFormData({ ...formData, warningDays: parseInt(e.target.value, 10) })}
              className="w-full px-3.5 py-2 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">Threshold days before expiry to display warning badges.</p>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-800 mb-1">Default Expiry Action</label>
            <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                <input
                  type="radio"
                  name="defaultExpiryAction"
                  value="delete"
                  checked={formData.defaultExpiryAction === 'delete'}
                  onChange={(e) => setFormData({ ...formData, defaultExpiryAction: 'delete' })}
                  className="text-slate-900 focus:ring-slate-900"
                />
                <span>Delete Permanently</span>
              </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                <input
                  type="radio"
                  name="defaultExpiryAction"
                  value="archive"
                  checked={formData.defaultExpiryAction === 'archive'}
                  onChange={(e) => setFormData({ ...formData, defaultExpiryAction: 'archive' })}
                  className="text-slate-900 focus:ring-slate-900"
                />
                <span>Archive (Set Read-Only)</span>
              </label>
            </div>
            <p className="text-[11px] text-sky-700 mt-1">
              Automated scheduler action performed when a repository exceeds its retention period.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
          <button
            type="button"
            onClick={() => triggerSchedulerMutation.mutate()}
            disabled={triggerSchedulerMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-900 text-xs font-semibold rounded-lg transition-colors"
          >
            <Play className="w-3.5 h-3.5 text-slate-900" />
            <span>Test Scheduler Execution</span>
          </button>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
