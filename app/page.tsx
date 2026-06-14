'use client';

import { useEffect, useState, useCallback } from 'react';
import { JobCard } from '@/components/JobCard';
import { FollowUpBanner } from '@/components/FollowUpBanner';
import { Briefcase, Send, Clock, MessageSquare, ChevronDown } from 'lucide-react';

interface Job {
  id: number;
  role: string | null;
  company: string | null;
  recruiter_contact: string | null;
  match_score: number;
  matched_skills: string;
  missing_skills: string;
  status: 'pending_review' | 'applied' | 'waiting' | 'replied' | 'rejected';
  created_at: string;
}

interface Stats {
  total: number;
  applied: number;
  waiting: number;
  replied: number;
  followUps: number;
}

interface FollowUp {
  jobId: number;
  role: string | null;
  company: string | null;
  subject: string;
  body: string;
}

const ROLE_FILTERS = ['all', 'UI/UX Designer', 'Web Developer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Graphic Designer'];
const STATUS_FILTERS = ['all', 'pending_review', 'applied', 'waiting', 'replied', 'rejected'];

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, applied: 0, waiting: 0, replied: 0, followUps: 0 });
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [checkingFollowUps, setCheckingFollowUps] = useState(false);
  const [clipboard, setClipboard] = useState('');

  // Clipboard auto-read on window focus
  useEffect(() => {
    const handleFocus = async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.length > 20 && text !== clipboard) {
          setClipboard(text);
        }
      } catch {
        // Clipboard permission not granted — silent fail
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [clipboard]);

  const fetchJobs = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (roleFilter !== 'all') params.set('role', roleFilter);
    const res = await fetch(`/api/jobs?${params}`);
    if (res.ok) setJobs(await res.json());
  }, [statusFilter, roleFilter]);

  const fetchStats = async () => {
    const res = await fetch('/api/jobs?stats=true');
    if (res.ok) setStats(await res.json());
  };

  const checkFollowUps = async () => {
    setCheckingFollowUps(true);
    try {
      const res = await fetch('/api/followups');
      if (res.ok) {
        const data = await res.json();
        if (data.followUps?.length > 0) {
          setFollowUps(data.followUps);
        }
      }
    } finally {
      setCheckingFollowUps(false);
    }
  };

  useEffect(() => {
    Promise.all([fetchJobs(), fetchStats(), checkFollowUps()]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const statCards = [
    { label: 'Total Found', value: stats.total, icon: Briefcase, color: 'text-violet-400', bg: 'bg-violet-900/20 border-violet-800/40' },
    { label: 'Applied', value: stats.applied, icon: Send, color: 'text-blue-400', bg: 'bg-blue-900/20 border-blue-800/40' },
    { label: 'Waiting', value: stats.waiting, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-900/20 border-amber-800/40' },
    { label: 'Replied', value: stats.replied, icon: MessageSquare, color: 'text-emerald-400', bg: 'bg-emerald-900/20 border-emerald-800/40' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Dashboard</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Track your job applications and leads</p>
      </div>

      {/* Clipboard banner */}
      {clipboard && (
        <div className="flex items-center justify-between rounded-xl bg-violet-950/40 border border-violet-800/40 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
            <span className="text-sm text-violet-300 font-medium">Clipboard content detected</span>
            <span className="text-xs text-zinc-500 truncate max-w-xs">{clipboard.slice(0, 60)}…</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sessionStorage.setItem('clipboard_paste', clipboard);
                window.location.href = '/detect';
              }}
              className="text-xs bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
            >
              Detect Job →
            </button>
            <button onClick={() => setClipboard('')} className="text-xs text-zinc-500 hover:text-zinc-300">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className={`rounded-xl border p-4 ${bg}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-zinc-500 font-medium">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className={`text-3xl font-bold tabular-nums ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Follow-up banner */}
      {followUps.length > 0 && (
        <FollowUpBanner
          followUps={followUps}
          onDismiss={() => setFollowUps([])}
          onSent={(id) => setFollowUps((prev) => prev.filter((f) => f.jobId !== id))}
        />
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="appearance-none bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 pr-8 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500 cursor-pointer"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>{s === 'all' ? 'All statuses' : s.replace('_', ' ')}</option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="appearance-none bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 pr-8 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500 cursor-pointer"
          >
            {ROLE_FILTERS.map((r) => (
              <option key={r} value={r}>{r === 'all' ? 'All roles' : r}</option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <span className="text-xs text-zinc-500 ml-auto">
          {jobs.length} job{jobs.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Job list */}
      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-900/40 border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-20 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-violet-900/20 border border-violet-800/30 flex items-center justify-center mx-auto">
            <Briefcase className="w-7 h-7 text-violet-500" />
          </div>
          <p className="text-zinc-400 font-medium">No jobs yet</p>
          <p className="text-sm text-zinc-600">Go to <a href="/detect" className="text-violet-400 hover:underline">Detect</a> to paste your first WhatsApp lead</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
