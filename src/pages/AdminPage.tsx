import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Flag,
  Scale,
  Users,
  FileWarning,
  MessageSquare,
  ScrollText,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Ban,
  AlertTriangle,
  EyeOff,
  RotateCcw,
  Loader2
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

type AdminTab = 'reports' | 'dmca' | 'users' | 'content' | 'tickets' | 'audit';

interface AdminOverviewResponse {
  stats: {
    pendingReports: number;
    pendingDmca: number;
    suspendedOrBannedUsers: number;
    removedContentCount: number;
    openTickets: number;
  };
  reports: any[];
  dmcaNotices: any[];
  users: any[];
  content: any[];
  auditLogs: any[];
  supportTickets: any[];
}

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<AdminTab>('reports');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reportFilter, setReportFilter] = useState<'all' | 'pending' | 'resolved'>('pending');
  const [userSearch, setUserSearch] = useState('');
  const [contentFilter, setContentFilter] = useState<'all' | 'removed'>('all');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [suspendDaysById, setSuspendDaysById] = useState<Record<string, number>>({});

  const getToken = async () => {
    if (!isSupabaseConfigured) return null;
    const { data: sessionData } = await supabase.auth.getSession();
    return sessionData.session?.access_token || null;
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Authentication session missing. Please sign in again.');
      }
      const resp = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || 'Unable to load moderation console.');
      }
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'Failed to load moderation data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.isAdmin) {
      void fetchOverview();
    } else {
      setLoading(false);
    }
  }, [user?.isAdmin, fetchOverview]);

  const callAdminPost = async (url: string, body: Record<string, any>, busyKey: string, successText: string) => {
    setBusyId(busyKey);
    setError(null);
    setActionMsg(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing admin session.');
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || 'Moderation action failed.');
      }
      setActionMsg(successText);
      await fetchOverview();
    } catch (err: any) {
      setError(err?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  if (!user?.isAdmin) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#0f0f0f] text-[#f5f5f7] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#26262a] bg-[#141416] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 mx-auto flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">403 — Moderator &amp; Admin Access Required</h1>
          <p className="text-xs text-[#a1a1aa] leading-relaxed">
            This console is restricted to accounts assigned an administrator or moderator role in the server <code className="font-mono text-[#ff6a39]">user_roles</code> table.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-xl bg-[#ff6a39] hover:bg-[#ff5822] text-xs font-bold text-white cursor-pointer"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  const reports = (data?.reports || []).filter((r) => {
    if (reportFilter === 'pending') return r.status === 'pending' || r.status === 'reviewing';
    if (reportFilter === 'resolved') return r.status !== 'pending' && r.status !== 'reviewing';
    return true;
  });

  const filteredUsers = (data?.users || []).filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.trim().toLowerCase();
    return (
      String(u.handle || '').toLowerCase().includes(q) ||
      String(u.display_name || '').toLowerCase().includes(q) ||
      String(u.id || '').toLowerCase().includes(q)
    );
  });

  const filteredContent = (data?.content || []).filter((c) => {
    if (contentFilter === 'removed') return Boolean(c.isRemoved);
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#f5f5f7] pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#242428] pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ff6a39]/35 bg-[#ff6a39]/15 text-[#ff6a39]">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Trust &amp; Safety Moderation Console
              </h1>
              <p className="text-xs text-[#a1a1aa]">
                Signed in as @{user.handle} · Role: <span className="uppercase font-semibold text-white">{user.adminRole || 'admin'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchOverview()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#2c2c32] bg-[#161619] hover:bg-[#1e1e22] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Queue</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Pending Reports', value: data?.stats.pendingReports ?? 0 },
            { label: 'Open DMCA', value: data?.stats.pendingDmca ?? 0 },
            { label: 'Restricted Users', value: data?.stats.suspendedOrBannedUsers ?? 0 },
            { label: 'Removed Content', value: data?.stats.removedContentCount ?? 0 },
            { label: 'Open Tickets', value: data?.stats.openTickets ?? 0 }
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#26262a] bg-[#141416] p-4 space-y-1"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                {stat.label}
              </p>
              <p className="text-2xl font-bold tabular-nums text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {actionMsg && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMsg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#242428] pb-3">
          {[
            { id: 'reports', label: 'Reports Queue', icon: Flag, count: data?.stats.pendingReports },
            { id: 'dmca', label: 'DMCA Notices', icon: Scale, count: data?.stats.pendingDmca },
            { id: 'users', label: 'Users & Sanctions', icon: Users, count: data?.users.length },
            { id: 'content', label: 'Content Moderation', icon: FileWarning, count: data?.content.length },
            { id: 'tickets', label: 'Support Tickets', icon: MessageSquare, count: data?.stats.openTickets },
            { id: 'audit', label: 'Audit Log', icon: ScrollText, count: data?.auditLogs.length }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#ff6a39] bg-[#ff6a39]/15 text-white'
                    : 'border-[#26262a] bg-[#141416] text-[#a1a1aa] hover:text-white hover:border-[#36363c]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#ff6a39]" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="rounded-md bg-[#222227] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-gray-300">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading && !data ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin text-[#ff6a39]" />
            <span>Loading moderation data...</span>
          </div>
        ) : (
          <>
            {/* 1. REPORTS QUEUE */}
            {activeTab === 'reports' && (
              <section className="rounded-2xl border border-[#26262a] bg-[#141416] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold">Safety Reports</h2>
                  <div className="flex gap-1.5 text-xs">
                    {(['pending', 'resolved', 'all'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setReportFilter(f)}
                        className={`px-3 py-1.5 rounded-lg border capitalize cursor-pointer ${
                          reportFilter === f
                            ? 'border-[#ff6a39] bg-[#ff6a39]/15 text-white font-semibold'
                            : 'border-[#2c2c32] bg-[#1a1a1e] text-gray-400'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {reports.length === 0 ? (
                  <p className="text-xs text-gray-400 py-8 text-center">No reports match this filter.</p>
                ) : (
                  <div className="space-y-3">
                    {reports.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-xl border border-[#26262b] bg-[#18181b] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono text-[#ff6a39] tabular-nums">#{rep.id.slice(0, 8)}</span>
                              <span className="rounded-md border border-[#2e2e36] bg-[#212126] px-2 py-0.5 uppercase text-[10px] font-semibold">
                                {rep.target_type}
                              </span>
                              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300 capitalize">
                                {String(rep.reason).replace('_', ' ')}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-gray-400">
                                {new Date(rep.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-xs text-gray-300">
                              Target ID: <span className="font-mono text-white">{rep.target_id}</span>
                              {rep.targetOwner?.handle && (
                                <span className="ml-2 text-gray-400">
                                  Owner: <span className="text-white">@{rep.targetOwner.handle}</span>
                                </span>
                              )}
                              {rep.reporter?.handle && (
                                <span className="ml-2 text-gray-400">
                                  Reporter: @{rep.reporter.handle}
                                </span>
                              )}
                            </p>
                            {rep.details && (
                              <p className="text-xs text-gray-300 bg-[#121214] border border-[#242429] rounded-lg p-2.5">
                                {rep.details}
                              </p>
                            )}
                          </div>

                          <span
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize ${
                              rep.status === 'pending' || rep.status === 'reviewing'
                                ? 'bg-amber-500/15 text-amber-300'
                                : rep.status.startsWith('resolved')
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-zinc-700/40 text-gray-300'
                            }`}
                          >
                            {String(rep.status).replace('_', ' ')}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={noteById[rep.id] || ''}
                            onChange={(e) => setNoteById((p) => ({ ...p, [rep.id]: e.target.value }))}
                            placeholder="Optional moderation note / reason..."
                            className="flex-1 min-w-[200px] rounded-lg border border-[#2d2d34] bg-[#121215] px-3 py-1.5 text-xs text-white focus:border-[#ff6a39] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() =>
                              void callAdminPost(
                                `/api/admin/reports/${rep.id}/resolve`,
                                { action: 'dismiss', note: noteById[rep.id] || '' },
                                rep.id,
                                'Report dismissed.'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#303038] bg-[#202026] hover:bg-[#2a2a32] text-xs font-medium cursor-pointer"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() =>
                              void callAdminPost(
                                `/api/admin/reports/${rep.id}/resolve`,
                                { action: 'warn', note: noteById[rep.id] || '' },
                                rep.id,
                                'Warning logged.'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-medium text-amber-200 cursor-pointer"
                          >
                            Warn
                          </button>
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() =>
                              void callAdminPost(
                                `/api/admin/reports/${rep.id}/resolve`,
                                { action: 'remove_content', note: noteById[rep.id] || '' },
                                rep.id,
                                'Content removed and report resolved.'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-red-500/35 bg-red-500/15 hover:bg-red-500/25 text-xs font-semibold text-red-200 cursor-pointer"
                          >
                            Remove Content
                          </button>
                          {rep.target_owner_id && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === rep.id}
                                onClick={() =>
                                  void callAdminPost(
                                    `/api/admin/reports/${rep.id}/resolve`,
                                    { action: 'suspend_owner_7d', note: noteById[rep.id] || '' },
                                    rep.id,
                                    'Account suspended for 7 days.'
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg border border-orange-500/35 bg-orange-500/15 hover:bg-orange-500/25 text-xs font-semibold text-orange-200 cursor-pointer"
                              >
                                Suspend 7d
                              </button>
                              <button
                                type="button"
                                disabled={busyId === rep.id}
                                onClick={() =>
                                  void callAdminPost(
                                    `/api/admin/reports/${rep.id}/resolve`,
                                    { action: 'ban_owner', note: noteById[rep.id] || '' },
                                    rep.id,
                                    'Account permanently banned.'
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer"
                              >
                                Ban Owner
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 2. DMCA NOTICES */}
            {activeTab === 'dmca' && (
              <section className="rounded-2xl border border-[#26262a] bg-[#141416] p-5 space-y-4">
                <h2 className="text-base font-bold">DMCA Copyright Notices &amp; Counter-Notices</h2>
                {(data?.dmcaNotices || []).length === 0 ? (
                  <p className="text-xs text-gray-400 py-8 text-center">No DMCA notices received.</p>
                ) : (
                  <div className="space-y-3">
                    {(data?.dmcaNotices || []).map((notice) => (
                      <div
                        key={notice.id}
                        className="rounded-xl border border-[#26262b] bg-[#18181b] p-4 space-y-3 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <p className="font-semibold text-white">
                              Claimant: {notice.claimant_name}{' '}
                              {notice.claimant_company ? `(${notice.claimant_company})` : ''} ·{' '}
                              <span className="text-gray-400 font-normal">{notice.claimant_email}</span>
                            </p>
                            <p className="text-gray-400">
                              Target ({notice.target_type}):{' '}
                              <span className="text-[#ff6a39] break-all">{notice.target_url}</span>
                              {notice.target_id && <span className="ml-2 font-mono">ID: {notice.target_id}</span>}
                            </p>
                          </div>
                          <span className="rounded-md bg-[#24242b] px-2.5 py-1 font-semibold capitalize text-amber-300">
                            {String(notice.status).replace(/_/g, ' ')}
                          </span>
                        </div>

                        <p className="text-gray-300 bg-[#121214] border border-[#242429] rounded-lg p-3">
                          {notice.copyrighted_work_description}
                        </p>

                        {notice.counter_notice_text && (
                          <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 space-y-1 text-blue-100">
                            <p className="font-semibold">
                              Counter-Notice Received from {notice.counter_claimant_name}
                            </p>
                            <p>{notice.counter_notice_text}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={noteById[notice.id] || ''}
                            onChange={(e) => setNoteById((p) => ({ ...p, [notice.id]: e.target.value }))}
                            placeholder="Resolution note..."
                            className="flex-1 min-w-[200px] rounded-lg border border-[#2d2d34] bg-[#121215] px-3 py-1.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            disabled={busyId === notice.id}
                            onClick={() =>
                              void callAdminPost(
                                `/api/admin/dmca/${notice.id}/resolve`,
                                { action: 'execute_takedown', note: noteById[notice.id] || '' },
                                notice.id,
                                'DMCA takedown executed.'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold cursor-pointer"
                          >
                            Execute Takedown
                          </button>
                          <button
                            type="button"
                            disabled={busyId === notice.id}
                            onClick={() =>
                              void callAdminPost(
                                `/api/admin/dmca/${notice.id}/resolve`,
                                { action: 'restore', note: noteById[notice.id] || '' },
                                notice.id,
                                'Content restored under DMCA workflow.'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-semibold cursor-pointer"
                          >
                            Restore Content
                          </button>
                          <button
                            type="button"
                            disabled={busyId === notice.id}
                            onClick={() =>
                              void callAdminPost(
                                `/api/admin/dmca/${notice.id}/resolve`,
                                { action: 'reject', note: noteById[notice.id] || '' },
                                notice.id,
                                'DMCA notice rejected.'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#303038] bg-[#202026] hover:bg-[#2a2a32] text-gray-200 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 3. USERS & SANCTIONS */}
            {activeTab === 'users' && (
              <section className="rounded-2xl border border-[#26262a] bg-[#141416] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold">Users &amp; Account Sanctions</h2>
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Filter by @handle, name, or UUID..."
                    className="w-64 rounded-lg border border-[#2d2d34] bg-[#18181b] px-3 py-1.5 text-xs text-white focus:border-[#ff6a39] focus:outline-none"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#26262c] text-gray-400">
                        <th className="py-2.5 pr-4">Account</th>
                        <th className="py-2.5 pr-4">Role</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 pr-4">Reason / Days</th>
                        <th className="py-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#222228]">
                      {filteredUsers.map((u) => {
                        const isSelf = u.id === user.id;
                        return (
                          <tr key={u.id}>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-white">{u.display_name || u.handle}</p>
                              <p className="font-mono text-[11px] text-gray-400">@{u.handle}</p>
                            </td>
                            <td className="py-3 pr-4 font-mono uppercase text-[11px] text-gray-300">
                              {u.role}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                  u.account_status === 'active'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : u.account_status === 'suspended'
                                    ? 'bg-amber-500/15 text-amber-300'
                                    : 'bg-red-500/15 text-red-300'
                                }`}
                              >
                                {u.account_status}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  max={365}
                                  value={suspendDaysById[u.id] ?? 7}
                                  onChange={(e) =>
                                    setSuspendDaysById((p) => ({
                                      ...p,
                                      [u.id]: Number(e.target.value) || 7
                                    }))
                                  }
                                  className="w-14 rounded-md border border-[#2d2d34] bg-[#18181b] px-2 py-1 text-xs tabular-nums"
                                  title="Suspension days"
                                />
                                <input
                                  type="text"
                                  value={noteById[u.id] ?? ''}
                                  onChange={(e) => setNoteById((p) => ({ ...p, [u.id]: e.target.value }))}
                                  placeholder={u.suspension_reason || 'Sanction reason...'}
                                  className="w-44 rounded-md border border-[#2d2d34] bg-[#18181b] px-2.5 py-1 text-xs"
                                />
                              </div>
                            </td>
                            <td className="py-3">
                              {isSelf ? (
                                <span className="text-[11px] text-gray-500">Current session</span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busyId === u.id}
                                    onClick={() =>
                                      void callAdminPost(
                                        `/api/admin/users/${u.id}/sanction`,
                                        {
                                          action: 'suspend',
                                          days: suspendDaysById[u.id] ?? 7,
                                          reason: noteById[u.id] || ''
                                        },
                                        u.id,
                                        `Suspended @${u.handle}.`
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-md border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 cursor-pointer"
                                  >
                                    Suspend
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === u.id}
                                    onClick={() =>
                                      void callAdminPost(
                                        `/api/admin/users/${u.id}/sanction`,
                                        { action: 'ban', reason: noteById[u.id] || '' },
                                        u.id,
                                        `Banned @${u.handle}.`
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-md border border-red-500/35 bg-red-500/15 hover:bg-red-500/25 text-red-200 cursor-pointer"
                                  >
                                    <Ban className="w-3 h-3 inline mr-1" />
                                    Ban
                                  </button>
                                  {u.account_status !== 'active' && (
                                    <button
                                      type="button"
                                      disabled={busyId === u.id}
                                      onClick={() =>
                                        void callAdminPost(
                                          `/api/admin/users/${u.id}/sanction`,
                                          { action: 'reinstate', reason: noteById[u.id] || '' },
                                          u.id,
                                          `Reinstated @${u.handle}.`
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 cursor-pointer"
                                    >
                                      Reinstate
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 4. CONTENT MODERATION */}
            {activeTab === 'content' && (
              <section className="rounded-2xl border border-[#26262a] bg-[#141416] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold">Content Moderation</h2>
                  <div className="flex gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setContentFilter('all')}
                      className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                        contentFilter === 'all'
                          ? 'border-[#ff6a39] bg-[#ff6a39]/15 text-white font-semibold'
                          : 'border-[#2c2c32] bg-[#1a1a1e] text-gray-400'
                      }`}
                    >
                      All Recent
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentFilter('removed')}
                      className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                        contentFilter === 'removed'
                          ? 'border-[#ff6a39] bg-[#ff6a39]/15 text-white font-semibold'
                          : 'border-[#2c2c32] bg-[#1a1a1e] text-gray-400'
                      }`}
                    >
                      Removed Only
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#26262c] text-gray-400">
                        <th className="py-2.5 pr-4">Type</th>
                        <th className="py-2.5 pr-4">Title / Body</th>
                        <th className="py-2.5 pr-4">Creator</th>
                        <th className="py-2.5 pr-4">State</th>
                        <th className="py-2.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#222228]">
                      {filteredContent.map((item) => (
                        <tr key={`${item.type}-${item.id}`}>
                          <td className="py-3 pr-4 uppercase font-mono text-[11px] text-[#ff6a39]">
                            {item.type}
                          </td>
                          <td className="py-3 pr-4 max-w-md">
                            <p className="truncate font-medium text-white">{item.title}</p>
                            <p className="font-mono text-[10px] text-gray-500">{item.id}</p>
                          </td>
                          <td className="py-3 pr-4 text-gray-300">@{item.authorHandle}</td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-1.5">
                              {item.isMature && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                  18+
                                </span>
                              )}
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                  item.isRemoved
                                    ? 'bg-red-500/15 text-red-300'
                                    : 'bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                {item.isRemoved ? 'Removed' : 'Visible'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3">
                            {item.isRemoved ? (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() =>
                                  void callAdminPost(
                                    '/api/admin/content/moderation',
                                    { targetType: item.type, targetId: item.id, action: 'restore' },
                                    item.id,
                                    'Content restored.'
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 text-emerald-200 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() =>
                                  void callAdminPost(
                                    '/api/admin/content/moderation',
                                    {
                                      targetType: item.type,
                                      targetId: item.id,
                                      action: 'remove',
                                      reason: 'Removed via moderation console'
                                    },
                                    item.id,
                                    'Content removed.'
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-red-500/35 bg-red-500/15 text-red-200 cursor-pointer"
                              >
                                <EyeOff className="w-3 h-3" />
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 5. SUPPORT TICKETS */}
            {activeTab === 'tickets' && (
              <section className="rounded-2xl border border-[#26262a] bg-[#141416] p-5 space-y-4">
                <h2 className="text-base font-bold">Support &amp; Escalation Tickets</h2>
                {(data?.supportTickets || []).length === 0 ? (
                  <p className="text-xs text-gray-400 py-8 text-center">No support tickets yet.</p>
                ) : (
                  <div className="space-y-3">
                    {(data?.supportTickets || []).map((ticket) => (
                      <div
                        key={ticket.id}
                        className="rounded-xl border border-[#26262b] bg-[#18181b] p-4 space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[#ff6a39] tabular-nums">
                              #{String(ticket.id).slice(0, 8)}
                            </span>
                            <span className="rounded bg-[#24242b] px-2 py-0.5 uppercase text-[10px]">
                              {ticket.category}
                            </span>
                            <span className="font-semibold text-white">{ticket.subject}</span>
                          </div>
                          <span className="text-gray-400 font-mono tabular-nums">
                            {new Date(ticket.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-gray-400">From: {ticket.email}</p>
                        <p className="text-gray-200 bg-[#121214] border border-[#242429] rounded-lg p-3">
                          {ticket.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 6. AUDIT LOG */}
            {activeTab === 'audit' && (
              <section className="rounded-2xl border border-[#26262a] bg-[#141416] p-5 space-y-4">
                <h2 className="text-base font-bold">Immutable Moderation Audit Log</h2>
                {(data?.auditLogs || []).length === 0 ? (
                  <p className="text-xs text-gray-400 py-8 text-center">No administrative actions logged yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#26262c] text-gray-400">
                          <th className="py-2.5 pr-4">Timestamp</th>
                          <th className="py-2.5 pr-4">Moderator</th>
                          <th className="py-2.5 pr-4">Action</th>
                          <th className="py-2.5 pr-4">Target</th>
                          <th className="py-2.5">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#222228]">
                        {(data?.auditLogs || []).map((log) => (
                          <tr key={log.id}>
                            <td className="py-2.5 pr-4 font-mono tabular-nums text-gray-400">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="py-2.5 pr-4 font-medium">
                              @{log.admin?.handle || String(log.admin_id).slice(0, 8)}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-[#ff6a39]">{log.action}</td>
                            <td className="py-2.5 pr-4 font-mono text-gray-300">
                              {log.target_type}:{String(log.target_id).slice(0, 8)}
                            </td>
                            <td className="py-2.5 font-mono text-[11px] text-gray-400">
                              {JSON.stringify(log.details || {})}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};
