import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { RepoItem, BadgeStatus, AccessStatus, RepoLifecycleStatus } from '@repo-manager/shared';
import { RepoDetailsModal } from '../components/RepoDetailsModal';
import {
  Search,
  Filter,
  ArrowUpDown,
  FolderGit2,
  AlertTriangle,
  Clock,
  CheckCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Eye,
  Shield,
  Activity,
  UserX,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<string>('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'daysRemaining'>('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedRepo, setSelectedRepo] = useState<RepoItem | null>(null);

  const { data: response, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['repos', search, role, status, sortBy, order, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (role) params.append('role', role);
      if (status) params.append('status', status);
      if (sortBy) params.append('sortBy', sortBy);
      if (order) params.append('order', order);
      params.append('page', page.toString());
      params.append('limit', '10');

      const res: any = await apiClient.get(`/dashboard/repos?${params.toString()}`);
      return res.data;
    },
  });

  const repos: RepoItem[] = response?.repos || [];
  const totalPages = response?.totalPages || 1;
  const total = response?.total || 0;
  const availableRoles: string[] = response?.availableRoles || [];

  const getBadgeStyle = (status: BadgeStatus, days: number) => {
    switch (status) {
      case BadgeStatus.GREEN:
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          label: `${days} days left`,
          dot: 'bg-emerald-500',
        };
      case BadgeStatus.AMBER:
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          label: `${days} days left`,
          dot: 'bg-amber-500',
        };
      case BadgeStatus.RED:
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          label: `${days} days left`,
          dot: 'bg-rose-500',
        };
      case BadgeStatus.EXPIRED:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          label: 'Expired',
          dot: 'bg-slate-400',
        };
    }
  };

  const getAccessBadge = (access: AccessStatus) => {
    switch (access) {
      case 'Active Outside Access':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Clean / Revoked':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Internal Only':
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getRepoStatusBadge = (status: RepoLifecycleStatus) => {
    switch (status) {
      case 'Live':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Archived':
        return 'bg-slate-200 text-slate-700 border-slate-300';
      case 'Pending Deletion':
        return 'bg-rose-100 text-rose-800 border-rose-200 animate-pulse';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-sky-50 p-4 rounded-xl shadow-sm border border-sky-100">
        <div>
          <h1 className="text-3xl font-extrabold text-sky-800 tracking-tight">Repository Dashboard</h1>
          <p className="text-sm text-sky-700 mt-2 max-w-xl">
            Monitoring candidate practical test repositories and lifecycle status across your configured GitHub organization.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-4 py-2 bg-white/95 border border-sky-100 hover:bg-white text-sky-800 font-medium text-sm rounded-lg transition-colors shadow-sm self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh GitHub Repos</span>
        </button>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-bg p-5 rounded-xl shadow-sm flex items-center gap-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-lg">
            <FolderGit2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-sky-500 uppercase tracking-wider">Total Repos</span>
            <div className="text-2xl font-bold text-slate-900">{total}</div>
          </div>
        </div>

        <div className="card-bg p-5 rounded-xl shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-sky-500 uppercase tracking-wider">Healthy (&gt;30d)</span>
            <div className="text-2xl font-bold text-slate-900">
              {repos.filter((r) => r.badgeStatus === BadgeStatus.GREEN).length}
            </div>
          </div>
        </div>

        <div className="card-bg p-5 rounded-xl shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-sky-500 uppercase tracking-wider">Warning (10-30d)</span>
            <div className="text-2xl font-bold text-slate-900">
              {repos.filter((r) => r.badgeStatus === BadgeStatus.AMBER).length}
            </div>
          </div>
        </div>

        <div className="card-bg p-5 rounded-xl shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-sky-500 uppercase tracking-wider">Critical (&lt;10d)</span>
            <div className="text-2xl font-bold text-slate-900">
              {repos.filter((r) => r.badgeStatus === BadgeStatus.RED || r.badgeStatus === BadgeStatus.EXPIRED).length}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="card-bg p-4 rounded-xl shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search repo, candidate or role..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-sky-100 rounded-lg text-xs bg-white text-slate-700 focus:ring-2 focus:ring-sky-300 focus:outline-none"
          >
            <option value="">All Roles</option>
            {availableRoles.map((r) => (
              <option key={r} value={r}>
                Role: {r}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-sky-100 rounded-lg text-xs bg-white text-slate-700 focus:ring-2 focus:ring-sky-300 focus:outline-none"
          >
            <option value="">All Countdown Statuses</option>
            <option value={BadgeStatus.GREEN}>Green (&gt; 30 Days)</option>
            <option value={BadgeStatus.AMBER}>Amber (10 - 30 Days)</option>
            <option value={BadgeStatus.RED}>Red (&lt; 10 Days)</option>
            <option value={BadgeStatus.EXPIRED}>Expired</option>
          </select>

          <div className="flex items-center gap-1 border border-sky-100 rounded-lg px-2 bg-white">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="py-2 text-xs bg-transparent text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="createdAt">Created Date</option>
              <option value="name">Repo Name</option>
              <option value="daysRemaining">Days Remaining</option>
            </select>
            <button
              onClick={() => setOrder(order === 'asc' ? 'desc' : 'asc')}
              className="text-xs font-mono font-bold text-slate-500 hover:text-slate-900 px-1"
              title="Toggle Ascending/Descending"
            >
              {order.toUpperCase()}
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="card-bg rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading repositories from GitHub...</div>
        ) : isError ? (
          <div className="p-12 text-center text-sm text-rose-600 font-medium">
            {(error as any)?.message || 'Failed to load repositories.'}
          </div>
        ) : repos.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-700">
            <div className="mx-auto mb-4 w-32 h-32 rounded-xl bg-white/20 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M8 7V5a4 4 0 018 0v2" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 11h10M7 15h6" />
              </svg>
            </div>
            <div className="text-lg font-semibold mb-1">No repositories found</div>
            <div className="mb-4">No matching repositories were returned from GitHub. Confirm your organization and repo prefix settings.</div>
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => refetch()} className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg shadow">
                Retry
              </button>
              <a href="/settings" className="px-4 py-2 bg-white/10 hover:bg-white/20 text-slate-900 rounded-lg border border-sky-100">
                Settings
              </a>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-sky-50 border-b border-sky-100 text-xs font-semibold text-sky-700 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Repository Name</th>
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Access Status</th>
                  <th className="py-3.5 px-4">Repo Status</th>
                  <th className="py-3.5 px-4 text-center">Remaining Days</th>
                  <th className="py-3.5 px-4">Countdown Badge</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {repos.map((repo) => {
                  const badge = getBadgeStyle(repo.badgeStatus, repo.daysRemaining);
                  return (
                    <tr key={repo.name} className="hover:bg-sky-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <FolderGit2 className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{repo.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">{repo.candidateName}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 bg-white/50 text-slate-700 rounded text-[11px] font-medium">
                          {repo.role}
                        </span>
                      </td>

                      {/* Access Status Column (Calculated from collaborator list) */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getAccessBadge(
                            repo.accessStatus,
                          )}`}
                        >
                          <Shield className="w-3 h-3" />
                          {repo.accessStatus}
                        </span>
                      </td>

                      {/* Repo Status Column (Calculated Live / Archived / Pending Deletion) */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${getRepoStatusBadge(
                            repo.repoStatus,
                          )}`}
                        >
                          <Activity className="w-3 h-3" />
                          {repo.repoStatus}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center font-bold text-slate-800">
                        {repo.daysRemaining}d
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedRepo(repo)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-medium text-xs transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200 text-xs">
            <span className="text-slate-600">
              Page <strong className="text-slate-900">{page}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong> ({total} total items)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 border border-slate-300 rounded-lg hover:bg-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 border border-slate-300 rounded-lg hover:bg-white disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details & Actions Modal */}
      <RepoDetailsModal
        repo={selectedRepo}
        isOpen={!!selectedRepo}
        onClose={() => setSelectedRepo(null)}
      />
    </div>
  );
};
