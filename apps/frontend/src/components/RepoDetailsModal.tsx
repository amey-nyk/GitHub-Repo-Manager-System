import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { RepoItem, CollaboratorItem, BadgeStatus } from '@repo-manager/shared';
import { ConfirmationModal } from './ConfirmationModal';
import {
  X,
  Users,
  Calendar,
  Archive,
  Trash2,
  UserX,
  ExternalLink,
  ShieldAlert,
  Clock,
  CheckCircle,
} from 'lucide-react';

interface RepoDetailsModalProps {
  repo: RepoItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const RepoDetailsModal: React.FC<RepoDetailsModalProps> = ({
  repo,
  isOpen,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const [overrideDateInput, setOverrideDateInput] = useState('');
  const [overrideActionInput, setOverrideActionInput] = useState<'delete' | 'archive'>('delete');
  const [activeModal, setActiveModal] = useState<'archive' | 'delete' | 'revoke_one' | 'revoke_outside' | null>(null);
  const [targetCollaborator, setTargetCollaborator] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const repoName = repo?.name || '';

  // Fetch collaborators
  const { data: collaboratorsResponse, isLoading: loadingCollabs, refetch: refetchCollabs } = useQuery({
    queryKey: ['collaborators', repoName],
    queryFn: async () => {
      if (!repoName) return [];
      const res: any = await apiClient.get(`/repos/${repoName}/collaborators`);
      return (res.data || []) as CollaboratorItem[];
    },
    enabled: isOpen && !!repoName,
  });

  const collaborators = collaboratorsResponse || [];
  const outsideCount = collaborators.filter((c) => c.isOutside).length;

  // Revoke single collaborator mutation
  const revokeOneMutation = useMutation({
    mutationFn: async (username: string) => {
      return apiClient.post(`/repos/${repoName}/revoke`, { username });
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Collaborator revoked successfully' });
      refetchCollabs();
      queryClient.invalidateQueries({ queryKey: ['repos'] });
      setActiveModal(null);
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  // Revoke all outside collaborators mutation
  const revokeOutsideMutation = useMutation({
    mutationFn: async () => {
      return apiClient.post(`/repos/${repoName}/revoke-outside`);
    },
    onSuccess: (res: any) => {
      setFeedback({ type: 'success', message: res.message || 'Outside collaborators revoked' });
      refetchCollabs();
      queryClient.invalidateQueries({ queryKey: ['repos'] });
      setActiveModal(null);
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  // Archive repo mutation
  const archiveMutation = useMutation({
    mutationFn: async () => {
      return apiClient.post(`/repos/${repoName}/archive`);
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Repository archived successfully' });
      queryClient.invalidateQueries({ queryKey: ['repos'] });
      setActiveModal(null);
      onClose();
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  // Delete repo mutation
  const deleteMutation = useMutation({
    mutationFn: async (confirmName: string) => {
      return apiClient.post(`/repos/${repoName}/delete`, { confirmRepoName: confirmName });
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Repository deleted permanently' });
      queryClient.invalidateQueries({ queryKey: ['repos'] });
      setActiveModal(null);
      onClose();
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  // Set override date mutation
  const overrideMutation = useMutation({
    mutationFn: async () => {
      if (!overrideDateInput) return;
      return apiClient.post(`/repos/${repoName}/override-date`, {
        customExpiryDate: new Date(overrideDateInput).toISOString(),
        customAction: overrideActionInput,
      });
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Expiry override date saved successfully' });
      queryClient.invalidateQueries({ queryKey: ['repos'] });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message });
    },
  });

  if (!isOpen || !repo) return null;

  const getBadgeColor = (status: BadgeStatus) => {
    switch (status) {
      case BadgeStatus.GREEN:
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case BadgeStatus.AMBER:
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case BadgeStatus.RED:
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case BadgeStatus.EXPIRED:
        return 'bg-slate-200 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full overflow-hidden border border-slate-200 my-8">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-lg text-slate-900">{repo.name}</h2>
              <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getBadgeColor(repo.badgeStatus)}`}>
                {repo.daysRemaining > 0 ? `${repo.daysRemaining} days left` : 'Expired'}
              </span>
              {repo.isArchived && (
                <span className="px-2 py-0.5 text-xs font-medium bg-slate-200 text-slate-700 rounded">
                  Archived
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Candidate: <strong className="text-slate-700">{repo.candidateName}</strong> | Role: <strong className="text-slate-700">{repo.role}</strong>
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div className={`px-6 py-3 text-xs font-medium flex items-center justify-between ${
            feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-100' : 'bg-red-50 text-red-800 border-b border-red-100'
          }`}>
            <span>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} className="underline ml-2">Dismiss</button>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Section 1: Repo Information */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-lg text-xs">
            <div>
              <span className="text-slate-500 block">Created On</span>
              <strong className="text-slate-800 text-sm">{new Date(repo.createdAt).toLocaleDateString()}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Days Since Creation</span>
              <strong className="text-slate-800 text-sm">{repo.daysSinceCreation} days</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Days Remaining</span>
              <strong className="text-slate-800 text-sm">{repo.daysRemaining} days</strong>
            </div>
            <div>
              <span className="text-slate-500 block">GitHub Link</span>
              <a
                href={repo.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sky-600 hover:underline flex items-center gap-1 font-semibold text-xs mt-1"
              >
                Open GitHub <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Section 2: Expiry Override */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-slate-700" />
              <h3 className="font-semibold text-sm text-slate-900">Custom Retention Expiry Override</h3>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Set a custom expiry date for this specific repository to override the default system retention policy.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="date"
                defaultValue={repo.customExpiryDate ? repo.customExpiryDate.split('T')[0] : ''}
                onChange={(e) => setOverrideDateInput(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
              <select
                value={overrideActionInput}
                onChange={(e) => setOverrideActionInput(e.target.value as any)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              >
                <option value="delete">Auto-Delete on Expiry</option>
                <option value="archive">Auto-Archive on Expiry</option>
              </select>
              <button
                onClick={() => overrideMutation.mutate()}
                disabled={overrideMutation.isPending || !overrideDateInput}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 disabled:bg-slate-300 transition-colors"
              >
                {overrideMutation.isPending ? 'Saving...' : 'Save Override'}
              </button>
            </div>
          </div>

          {/* Section 3: Collaborators Management */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white">
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-700" />
                <h3 className="font-semibold text-sm text-slate-900">Repository Collaborators</h3>
                <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-semibold">
                  {collaborators.length}
                </span>
              </div>
              {outsideCount > 0 && (
                <button
                  onClick={() => setActiveModal('revoke_outside')}
                  className="px-3 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors border border-rose-200 flex items-center gap-1"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Remove All Outside ({outsideCount})
                </button>
              )}
            </div>

            {loadingCollabs ? (
              <div className="py-6 text-center text-xs text-slate-400">Loading collaborators...</div>
            ) : collaborators.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">No collaborators found on GitHub</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {collaborators.map((collab) => (
                  <div key={collab.username} className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img src={collab.avatarUrl} alt={collab.username} className="w-7 h-7 rounded-full" />
                      <div>
                        <span className="text-xs font-semibold text-slate-800 block">{collab.username}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500 capitalize">{collab.roleName}</span>
                          {collab.isOutside && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-medium">
                              Outside Collaborator
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setTargetCollaborator(collab.username);
                        setActiveModal('revoke_one');
                      }}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      Revoke Access
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Quick Actions */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 className="font-semibold text-xs text-slate-700 uppercase tracking-wider mb-3">
              Lifecycle Danger Zone
            </h3>
            <div className="flex flex-wrap gap-3">
              {!repo.isArchived && (
                <button
                  onClick={() => setActiveModal('archive')}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 transition-colors"
                >
                  <Archive className="w-4 h-4" />
                  Archive Repository
                </button>
              )}
              <button
                onClick={() => setActiveModal('delete')}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete Repository
              </button>
            </div>
          </div>
        </div>

        {/* Confirmation Modals */}
        <ConfirmationModal
          isOpen={activeModal === 'archive'}
          onClose={() => setActiveModal(null)}
          onConfirm={() => archiveMutation.mutate()}
          title="Archive Repository"
          description={`Are you sure you want to archive '${repo.name}'? This will make the repository read-only.`}
          confirmText="Archive Repository"
          danger={false}
          loading={archiveMutation.isPending}
        />

        <ConfirmationModal
          isOpen={activeModal === 'delete'}
          onClose={() => setActiveModal(null)}
          onConfirm={() => deleteMutation.mutate(repo.name)}
          title="Delete Repository Permanently"
          description={`WARNING: This action CANNOT be undone. This will permanently delete the GitHub repository '${repo.name}' and all its code.`}
          confirmText="Delete Repository"
          requiredTypedText={repo.name}
          danger={true}
          loading={deleteMutation.isPending}
        />

        <ConfirmationModal
          isOpen={activeModal === 'revoke_one'}
          onClose={() => {
            setActiveModal(null);
            setTargetCollaborator(null);
          }}
          onConfirm={() => {
            if (targetCollaborator) revokeOneMutation.mutate(targetCollaborator);
          }}
          title="Revoke Collaborator Access"
          description={`Are you sure you want to remove '${targetCollaborator}' from repository '${repo.name}'?`}
          confirmText="Revoke Access"
          danger={true}
          loading={revokeOneMutation.isPending}
        />

        <ConfirmationModal
          isOpen={activeModal === 'revoke_outside'}
          onClose={() => setActiveModal(null)}
          onConfirm={() => revokeOutsideMutation.mutate()}
          title="Remove All Outside Collaborators"
          description={`Are you sure you want to remove all ${outsideCount} outside collaborators from '${repo.name}'?`}
          confirmText="Remove All Outside Collaborators"
          danger={true}
          loading={revokeOutsideMutation.isPending}
        />
      </div>
    </div>
  );
};
