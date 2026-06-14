'use client';

import { useEffect, useState, useCallback } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import { FollowUpBanner } from '@/components/FollowUpBanner';
import {
  Briefcase, Send, Clock, MessageSquare, ChevronDown,
  Search, SlidersHorizontal, Share2, Download, MoreHorizontal, Mail
} from 'lucide-react';
import Link from 'next/link';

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

const STATUS_LABELS: Record<Job['status'], string> = {
  pending_review: 'Draft',
  applied: 'Applied',
  waiting: 'Waiting',
  replied: 'Replied',
  rejected: 'Rejected',
};

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, applied: 0, waiting: 0, replied: 0, followUps: 0 });
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [checkingFollowUps, setCheckingFollowUps] = useState(false);
  const [clipboard, setClipboard] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');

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

  // Compute average match score from all jobs
  const averageMatchScore = jobs.length > 0
    ? Math.round(jobs.reduce((acc, j) => acc + j.match_score, 0) / jobs.length)
    : 71; // fallback mockup score if no jobs yet

  // Generate dynamic stats of last 8 months ending in current month
  const monthsData = (() => {
    interface MonthStat {
      name: string;
      fullName: string;
      monthNum: number;
      year: number;
      count: number;
      avgMatch: number;
      isHighlighted: boolean;
    }
    const months: MonthStat[] = [];
    const date = new Date();
    // Start 7 months ago
    date.setMonth(date.getMonth() - 7);
    for (let i = 0; i < 8; i++) {
      months.push({
        name: date.toLocaleString('default', { month: 'short' }),
        fullName: date.toLocaleString('default', { month: 'long', year: 'numeric' }),
        monthNum: date.getMonth(),
        year: date.getFullYear(),
        count: 0,
        avgMatch: 0,
        isHighlighted: i === 7, // Highlight current month (the last item in sliding window)
      });
      date.setMonth(date.getMonth() + 1);
    }

    // Populate counts and total matches
    jobs.forEach((job) => {
      const jobDate = new Date(job.created_at);
      const jobMonth = jobDate.getMonth();
      const jobYear = jobDate.getFullYear();
      const slot = months.find((m) => m.monthNum === jobMonth && m.year === jobYear);
      if (slot) {
        slot.count += 1;
        slot.avgMatch += job.match_score;
      }
    });

    // Compute average matches
    months.forEach((slot) => {
      if (slot.count > 0) {
        slot.avgMatch = Math.round(slot.avgMatch / slot.count);
      } else {
        slot.avgMatch = 0;
      }
    });

    return months;
  })();

  const maxCount = Math.max(...monthsData.map((m) => m.count), 0);
  const topVal = maxCount > 0 ? Math.ceil(maxCount / 5) * 5 : 5; // round to nearest multiple of 5 (min 5)
  const yAxisLabels = [
    `${topVal}`,
    `${Math.round(topVal * 0.8)}`,
    `${Math.round(topVal * 0.6)}`,
    `${Math.round(topVal * 0.4)}`,
    `${Math.round(topVal * 0.2)}`,
    '0'
  ];

  const getBarHeight = (count: number) => {
    if (count === 0) return 0;
    return (count / topVal) * 100;
  };

  // Filter and sort jobs locally
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      (job.role?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
      (job.company?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
      (job.recruiter_contact?.toLowerCase() ?? '').includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortBy === 'match_desc') return b.match_score - a.match_score;
    if (sortBy === 'match_asc') return a.match_score - b.match_score;
    if (sortBy === 'date_desc') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sortBy === 'date_asc') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return 0;
  });

  return (
    <div className="space-y-7">
      {/* Clipboard banner */}
      {clipboard && (
        <div className="flex items-center justify-between rounded-2xl bg-[#7393b3]/10 border border-[#7393b3]/25 px-4 py-3 animate-fade-in">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#7393b3] rounded-full animate-pulse" />
            <span className="text-xs text-[#7393b3] font-bold uppercase tracking-wider">Clipboard Lead Detected</span>
            <span className="text-xs text-zinc-500 truncate max-w-md">{clipboard.slice(0, 80)}…</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                sessionStorage.setItem('clipboard_paste', clipboard);
                window.location.href = '/detect';
              }}
              className="text-xs bg-[#7393b3] hover:bg-[#5f7b97] text-white px-3 py-1.5 rounded-full font-semibold transition-all shadow-xs"
            >
              Analyze Lead →
            </button>
            <button onClick={() => setClipboard('')} className="text-xs text-zinc-400 hover:text-zinc-600 font-medium">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Top Header Row (Boltshift Style) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Job Hunt Overview</h1>
          <p className="text-xs text-zinc-500 mt-1 font-medium">Your current application summary and activity</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Month selector dropdown */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-white border border-zinc-200/80 rounded-xl px-4 py-2 pr-9 text-xs text-zinc-700 font-bold hover:bg-zinc-50/50 cursor-pointer shadow-xs focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending_review">Drafts</option>
              <option value="applied">Applied</option>
              <option value="waiting">Waiting</option>
              <option value="replied">Replied</option>
              <option value="rejected">Rejected</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Export Button */}
          <button className="flex items-center gap-1.5 bg-white border border-zinc-200/80 hover:bg-zinc-50/50 text-xs font-bold text-zinc-700 px-4 py-2 rounded-xl shadow-xs transition-all">
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          {/* Filter Button (Styled in Primary steel-blue) */}
          <button className="flex items-center gap-1.5 bg-[#7393b3] hover:bg-[#5f7b97] text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition-all">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      {/* Stats Cards Row (Boltshift Mockup Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Total Leads (Gradient Bg) */}
        <div className="rounded-3xl bg-gradient-to-br from-[#7393b3] to-[#557290] p-5.5 text-white flex flex-col justify-between h-[120px] shadow-sm relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/80">Total Leads</span>
            <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-white/10 shadow-xs">
              <Briefcase className="w-4.5 h-4.5 text-[#7393b3]" />
            </div>
          </div>
          <div className="flex items-end justify-between mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight tabular-nums">{stats.total}</span>
              <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">+4.9%</span>
            </div>
            <span className="text-[10px] font-semibold text-white/70">Last month: {Math.max(0, stats.total - 2)}</span>
          </div>
        </div>

        {/* Card 2: Applied (White Bg, Black Icon Circle) */}
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-5.5 flex flex-col justify-between h-[120px] shadow-xs relative">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Applied</span>
            <div className="w-9 h-9 rounded-full bg-zinc-950 flex items-center justify-center shadow-xs">
              <Send className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="flex items-end justify-between mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-zinc-900 tabular-nums">{stats.applied}</span>
              <span className="text-[10px] font-bold bg-indigo-50 text-[#7393b3] px-2 py-0.5 rounded-full">+7.5%</span>
            </div>
            <span className="text-[10px] font-bold text-zinc-400">Last month: {Math.max(0, stats.applied - 1)}</span>
          </div>
        </div>

        {/* Card 3: Waiting (White Bg, Steel-blue Icon Circle) */}
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-5.5 flex flex-col justify-between h-[120px] shadow-xs relative">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Waiting for Reply</span>
            <div className="w-9 h-9 rounded-full bg-slate-50 border border-zinc-150 flex items-center justify-center shadow-xs">
              <Clock className="w-4 h-4 text-[#7393b3]" />
            </div>
          </div>
          <div className="flex items-end justify-between mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-zinc-900 tabular-nums">{stats.waiting}</span>
              <span className="text-[10px] font-bold bg-rose-50 text-rose-500 px-2 py-0.5 rounded-full">-6.0%</span>
            </div>
            <span className="text-[10px] font-bold text-zinc-400">Last month: {Math.max(0, stats.waiting - 2)}</span>
          </div>
        </div>

        {/* Card 4: Replies Received (White Bg, Dynamic Icon Circle) */}
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-5.5 flex flex-col justify-between h-[120px] shadow-xs relative">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Replies Received</span>
            <div className="w-9 h-9 rounded-full bg-[#7393b3]/10 border border-[#7393b3]/25 flex items-center justify-center shadow-xs">
              <MessageSquare className="w-4 h-4 text-[#7393b3]" />
            </div>
          </div>
          <div className="flex items-end justify-between mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-zinc-900 tabular-nums">{stats.replied}</span>
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full">+12.4%</span>
            </div>
            <span className="text-[10px] font-bold text-zinc-400">Last month: {Math.max(0, stats.replied - 1)}</span>
          </div>
        </div>
      </div>

      {/* Follow-up Banner */}
      {followUps.length > 0 && (
        <FollowUpBanner
          followUps={followUps}
          onDismiss={() => setFollowUps([])}
          onSent={(id) => setFollowUps((prev) => prev.filter((f) => f.jobId !== id))}
        />
      )}

      {/* Analytics Charts Section (Boltshift Style) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Performance Overview Bar Chart (2/3 width) */}
        <div className="lg:col-span-2 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-xs relative">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-sm font-bold text-zinc-900">Performance Overview</h2>
            </div>
            <div className="relative">
              <button className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/60 text-[10px] font-bold text-zinc-600 px-3 py-1.5 rounded-lg hover:bg-zinc-100 transition-colors">
                <span>This Week</span>
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              </button>
            </div>
          </div>

          {/* HTML/CSS Custom High-Fidelity Bar Chart (Double-layered tracks matching mockup) */}
          <div className="flex gap-4 h-48 items-start pt-4 relative">
            {/* Y Axis Labels */}
            <div className="flex flex-col justify-between text-[9px] font-bold text-zinc-400 h-36 pr-1 select-none text-right w-7">
              {yAxisLabels.map((label, idx) => (
                <span key={idx}>{label}</span>
              ))}
            </div>

            {/* Grid & Bars Container */}
            <div className="flex-1 h-36 relative">
              {/* Y-axis grid lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-1">
                {[1, 2, 3, 4, 5, 6].map((_, idx) => (
                  <div key={idx} className="border-b border-zinc-100/80 w-full h-0" />
                ))}
              </div>

              {/* Month Columns */}
              <div className="absolute inset-0 flex justify-between items-end px-4">
                {monthsData.map((item) => {
                  const barHeight = getBarHeight(item.count);
                  return (
                    <div key={item.name} className="flex flex-col items-center gap-2 h-full justify-end relative group/bar">
                      {/* Rounded vertical track (mockup capsule) */}
                      <div className="w-8.5 h-30 bg-[#f4f6f8] rounded-full overflow-hidden flex flex-col justify-end relative border border-zinc-100/50">
                        {/* Active value fill */}
                        <div
                          className={`w-full rounded-b-full transition-all duration-500`}
                          style={{
                            height: `${barHeight}%`,
                            background: item.isHighlighted
                              ? 'repeating-linear-gradient(45deg, #7393b3, #7393b3 6px, #557290 6px, #557290 12px)'
                              : '#eef1f4',
                          }}
                        />

                        {/* Highlight indicator dot (matches mockup blue dot at the top of active fill) */}
                        {item.isHighlighted && barHeight > 0 && (
                          <div
                            className="absolute w-2.5 h-2.5 bg-[#7393b3] border-2 border-white rounded-full -translate-x-1/2 shadow-xs"
                            style={{
                              left: '50%',
                              bottom: `calc(${barHeight}% - 5px)`,
                            }}
                          />
                        )}
                      </div>
                      
                      {/* X-axis label */}
                      <span className={`text-[10px] font-bold ${item.isHighlighted ? 'text-zinc-900' : 'text-zinc-400'}`}>
                        {item.name}
                      </span>

                      {/* Tooltip Float Hover August (Matches Mockup) */}
                      {item.isHighlighted && (
                        <div className="absolute bottom-[112%] left-1/2 -translate-x-1/2 bg-white border border-zinc-200/80 shadow-lg rounded-xl p-3.5 text-xs w-[145px] z-10 animate-fade-in pointer-events-none border-t-[#7393b3] border-t-2">
                          <p className="font-extrabold text-zinc-900 mb-1.5">{item.fullName}</p>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 py-0.5">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-zinc-200 inline-block"></span>
                              Total Leads
                            </span>
                            <span className="font-bold text-zinc-800">{item.count}</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 py-0.5">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#7393b3] inline-block"></span>
                              Avg Match
                            </span>
                            <span className="font-bold text-[#7393b3]">{item.avgMatch}%</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sales Overview Gauge (1/3 width) */}
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold text-zinc-900">Match Overview</h2>
            <button className="text-zinc-400 hover:text-zinc-650 rounded-full p-1 hover:bg-zinc-50 transition-colors">
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>

          {/* Speedometer Gauge Visual */}
          <div className="relative flex flex-col items-center justify-center py-2 flex-1">
            <svg viewBox="0 0 200 120" className="w-[180px] h-[110px]">
              {/* Background Grey Arch with segments */}
              <path
                d="M 30,100 A 70,70 0 0,1 170,100"
                fill="none"
                stroke="#eef1f4"
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray="5 3.5"
              />
              {/* Colored Segment Arc representing average match score */}
              <path
                d="M 30,100 A 70,70 0 0,1 170,100"
                fill="none"
                stroke="#7393b3"
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray="5 3.5"
                strokeDashoffset={(220 * (100 - averageMatchScore)) / 100}
                style={{
                  strokeDasharray: '5 3.5',
                  transition: 'stroke-dashoffset 0.8s ease',
                }}
              />
            </svg>

            {/* Inner text metric */}
            <div className="absolute bottom-[20px] text-center">
              <span className="text-3xl font-extrabold text-zinc-900 tracking-tight">{averageMatchScore}%</span>
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">Average Match</p>
            </div>
          </div>

          {/* Bottom Speedometer Metric Tiles */}
          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-zinc-100">
            <div className="bg-zinc-50/50 rounded-2xl border border-zinc-200/50 p-3 flex flex-col">
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Number of Leads</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-base font-extrabold text-zinc-850">{stats.total}</span>
                <span className="text-[9px] font-bold bg-[#7393b3]/10 text-[#7393b3] px-1.5 py-0.5 rounded-full">4.5%</span>
              </div>
            </div>
            <div className="bg-zinc-50/50 rounded-2xl border border-zinc-200/50 p-3 flex flex-col">
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Best Match</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-base font-extrabold text-zinc-850">
                  {jobs.length > 0 ? Math.max(...jobs.map(j => j.match_score)) : 94}%
                </span>
                <span className="text-[9px] font-bold bg-[#7393b3]/10 text-[#7393b3] px-1.5 py-0.5 rounded-full">4.5%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Leads Section (Recent orders) */}
      <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-xs">
        {/* Table Filters header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wide">Recent Leads</h2>

          {/* Action search and sorting */}
          <div className="flex items-center gap-3 self-end sm:self-auto">
            {/* Search Input Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search leads..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-zinc-50 border border-zinc-200/80 rounded-xl pl-8.5 pr-4 py-2 text-xs placeholder-zinc-400 text-zinc-800 font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7393b3]/25 w-[160px] sm:w-[200px] transition-all"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none bg-zinc-50 border border-zinc-200/80 hover:bg-zinc-100/60 rounded-xl px-4 py-2 pr-9 text-xs text-zinc-700 font-bold cursor-pointer shadow-xs focus:outline-none"
              >
                <option value="date_desc">Sort: Latest</option>
                <option value="date_asc">Sort: Oldest</option>
                <option value="match_desc">Sort: Match High</option>
                <option value="match_asc">Sort: Match Low</option>
              </select>
              <ChevronDown className="w-3 h-3 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table representation */}
        {loading ? (
          <div className="space-y-3 py-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-zinc-50 animate-pulse" />
            ))}
          </div>
        ) : sortedJobs.length === 0 ? (
          <div className="text-center py-12 bg-zinc-50/30 rounded-2xl border border-dashed border-zinc-200">
            <p className="text-zinc-500 font-bold text-xs">No leads matching search filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-zinc-200 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  <th className="pb-3 pt-1 px-4">Role & Company</th>
                  <th className="pb-3 pt-1 px-4">Lead ID</th>
                  <th className="pb-3 pt-1 px-4">Date Detected</th>
                  <th className="pb-3 pt-1 px-4">Contact</th>
                  <th className="pb-3 pt-1 px-4">Status</th>
                  <th className="pb-3 pt-1 px-4 text-center">Match</th>
                  <th className="pb-3 pt-1 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-150">
                {sortedJobs.map((job) => {
                  const dateString = new Date(job.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <tr key={job.id} className="hover:bg-zinc-55/40 transition-colors group">
                      {/* Role and Company */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded-md border border-zinc-200 flex items-center justify-center text-zinc-400 group-hover:border-zinc-350 select-none">
                            <span className="text-[9px] font-extrabold text-zinc-300">✓</span>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900">{job.role ?? 'Unknown Role'}</p>
                            <p className="text-[10px] font-semibold text-zinc-400 mt-0.5">{job.company ?? 'Unknown Company'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Lead ID */}
                      <td className="py-3.5 px-4 text-xs font-semibold text-zinc-500 font-mono">
                        #JOB-{job.id}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 text-xs font-semibold text-zinc-500">
                        {dateString}
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-4 text-xs font-semibold text-zinc-500">
                        {job.recruiter_contact ? (
                          <span className="flex items-center gap-1.5 max-w-[150px] truncate" title={job.recruiter_contact}>
                            <Mail className="w-3 h-3 text-zinc-400" />
                            {job.recruiter_contact}
                          </span>
                        ) : (
                          <span className="text-zinc-350">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <StatusBadge status={job.status} />
                      </td>

                      {/* Match Score */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span className={`text-xs font-bold ${
                            job.match_score >= 75 ? 'text-emerald-600' :
                            job.match_score >= 50 ? 'text-[#7393b3]' : 'text-rose-500'
                          }`}>
                            {job.match_score}%
                          </span>
                          <div className={`w-1.5 h-1.5 rounded-full ${
                            job.match_score >= 75 ? 'bg-emerald-500' :
                            job.match_score >= 50 ? 'bg-[#7393b3]' : 'bg-rose-400'
                          }`} />
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 bg-zinc-50 border border-zinc-200/80 hover:bg-zinc-100 text-[10px] font-bold text-zinc-700 px-3 py-1.5 rounded-lg transition-colors shadow-xs"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
