'use client';

import Link from 'next/link';
import { StatusBadge } from './StatusBadge';
import { MatchScore } from './MatchScore';
import { Building2, Mail, Calendar } from 'lucide-react';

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

export function JobCard({ job }: { job: Job }) {
  const matchedSkills: string[] = JSON.parse(job.matched_skills || '[]');
  const missingSkills: string[] = JSON.parse(job.missing_skills || '[]');

  const formattedDate = new Date(job.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Link href={`/jobs/${job.id}`}>
      <div className="group bg-zinc-900/60 border border-zinc-800 hover:border-violet-700/50 rounded-xl p-4 transition-all duration-200 hover:bg-zinc-900 hover:shadow-lg hover:shadow-violet-900/10 cursor-pointer">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-900/40 border border-violet-700/40 text-violet-300 text-xs font-medium">
                {job.role ?? 'Unknown Role'}
              </span>
              <StatusBadge status={job.status} />
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <Building2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span className="text-sm font-medium text-zinc-200 truncate">
                {job.company ?? 'Unknown Company'}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className={`text-2xl font-bold tabular-nums ${
              job.match_score >= 75 ? 'text-emerald-400' :
              job.match_score >= 50 ? 'text-amber-400' : 'text-red-400'
            }`}>
              {job.match_score}
            </div>
            <div className="text-xs text-zinc-500">match</div>
          </div>
        </div>

        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              job.match_score >= 75 ? 'bg-emerald-500' :
              job.match_score >= 50 ? 'bg-amber-500' : 'bg-red-500'
            }`}
            style={{ width: `${job.match_score}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-1">
            {job.recruiter_contact && (
              <>
                <Mail className="w-3 h-3" />
                <span className="truncate max-w-40">{job.recruiter_contact}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>{formattedDate}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
