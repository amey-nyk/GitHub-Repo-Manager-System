import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { AuditLogDto } from '@repo-manager/shared';
import { History, Download, ShieldCheck, ShieldAlert, ChevronLeft, ChevronRight, Hash } from 'lucide-react';

export const AuditLogPage: React.FC = () => {
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [repository, setRepository] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const { data: response, isLoading } = useQuery({
    queryKey: ['auditLogs', actor, action, repository, startDate, endDate, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (actor) params.append('actor', actor);
      if (action) params.append('action', action);
      if (repository) params.append('repository', repository);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      params.append('page', page.toString());
      params.append('limit', '15');

      const res: any = await apiClient.get(`/audit?${params.toString()}`);
      return res.data;
    },
  });

  // Verify SHA-256 Hash Chain Integrity
  const { data: verification } = useQuery({
    queryKey: ['auditVerify'],
    queryFn: async () => {
      const res: any = await apiClient.get('/audit/verify');
      return res.data as { isChainValid: boolean; totalChecked: number; tamperedRecordId: string | null };
    },
  });

  const logs: AuditLogDto[] = response?.logs || [];
  const total = response?.total || 0;
  const totalPages = response?.totalPages || 1;

  const handleExportCsv = () => {
    const params = new URLSearchParams();
    if (actor) params.append('actor', actor);
    if (action) params.append('action', action);
    if (repository) params.append('repository', repository);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
    window.open(`${backendUrl}/audit/export?${params.toString()}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-sky-50 p-4 rounded-xl shadow-sm border border-sky-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-100 text-sky-800 rounded-xl">
            <History className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Audit Trail Logs</h1>
            <p className="text-xs text-sky-700 mt-0.5">
              Append-only, cryptographic SHA-256 hash-chained tamper-evident activity logs
            </p>
          </div>
        </div>

        <button
          onClick={handleExportCsv}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-900 text-xs font-semibold rounded-lg shadow-sm transition-colors self-start md:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Tamper-Evident Cryptographic Hash Chain Verification Banner */}
      {verification && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between shadow-sm ${
            verification.isChainValid
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {verification.isChainValid ? (
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div>
              <span className="block font-bold">
                {verification.isChainValid
                  ? 'SHA-256 Hash Chain Verified (Tamper-Evident Audit Active)'
                  : 'TAMPER ALERT: Audit Log Hash Chain Mismatch Detected!'}
              </span>
              <span className="text-[11px] font-normal opacity-90">
                {verification.isChainValid
                  ? `All ${verification.totalChecked} audit entries are cryptographically linked and verified.`
                  : `Tampering detected at record ID: ${verification.tamperedRecordId}`}
              </span>
            </div>
          </div>
          <span className="font-mono text-[10px] uppercase font-bold px-2 py-1 rounded bg-yellow-50 text-slate-900 border border-yellow-100">
            SHA-256 Merkle Chain
          </span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="card-bg p-4 rounded-xl border border-sky-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Actor</label>
          <input
            type="text"
            placeholder="Filter by user..."
            value={actor}
            onChange={(e) => {
              setActor(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-1.5 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Action</label>
          <input
            type="text"
            placeholder="Filter by action..."
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-1.5 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Repository</label>
          <input
            type="text"
            placeholder="Filter by repo..."
            value={repository}
            onChange={(e) => {
              setRepository(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-1.5 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-1.5 border border-sky-100 rounded-lg text-xs focus:ring-2 focus:ring-sky-300 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Audit Table */}
      <div className="card-bg rounded-xl border border-sky-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading audit records...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-700">No audit logs found matching criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-sky-50 border-b border-sky-100 text-xs font-semibold text-sky-700 uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp (UTC)</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Repository</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">SHA-256 Hash</th>
                  <th className="py-3 px-4">Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50 text-xs font-mono">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-sky-50/60 transition-colors">
                    <td className="py-3 px-4 text-slate-700">
                      {new Date(log.timestamp).toISOString().replace('T', ' ').substring(0, 19)}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 font-sans">{log.actor}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-yellow-50 text-slate-900 rounded font-semibold text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{log.repository}</td>
                    <td className="py-3 px-4 text-slate-700 font-bold">{log.ipAddress}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[10px]" title={`Prev: ${log.previousHash || 'GENESIS'}`}>
                      {log.hash ? `${log.hash.substring(0, 12)}...` : '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                      {log.context ? JSON.stringify(log.context) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 bg-sky-50 border-t border-sky-100 text-xs">
            <span className="text-slate-700">
              Page <strong className="text-slate-900">{page}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong> ({total} total logs)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 border border-sky-100 rounded hover:bg-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 border border-sky-100 rounded hover:bg-white disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
