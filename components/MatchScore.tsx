'use client';

import { Progress } from '@/components/ui/progress';
import { CheckCircle2, XCircle } from 'lucide-react';

interface MatchScoreProps {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  compact?: boolean;
}

function getScoreColor(score: number) {
  if (score >= 75) return 'text-emerald-600';
  if (score >= 50) return 'text-amber-600';
  return 'text-rose-600';
}

function getProgressColor(score: number) {
  if (score >= 75) return '[&>div]:bg-emerald-500';
  if (score >= 50) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-rose-500';
}

export function MatchScore({ score, matchedSkills, missingSkills, compact = false }: MatchScoreProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className={`text-3xl font-bold tabular-nums ${getScoreColor(score)}`}>
          {score}%
        </span>
        <div className="flex-1 space-y-1">
          <div className="flex justify-between text-xs text-zinc-400 font-semibold uppercase tracking-wider">
            <span>Match Score</span>
            <span>/100</span>
          </div>
          <Progress value={score} className={`h-2 bg-zinc-100 ${getProgressColor(score)}`} />
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/60 p-3.5 space-y-2">
            <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> You have ({matchedSkills.length})
            </p>
            {matchedSkills.length === 0 ? (
              <p className="text-xs text-zinc-400">None matched yet</p>
            ) : (
              <ul className="space-y-1">
                {matchedSkills.map((s) => (
                  <li key={s} className="text-xs text-emerald-800 font-semibold leading-tight">• {s}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl bg-rose-50/50 border border-rose-200/60 p-3.5 space-y-2">
            <p className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5 text-rose-600" /> Missing ({missingSkills.length})
            </p>
            {missingSkills.length === 0 ? (
              <p className="text-xs text-zinc-400">None missing!</p>
            ) : (
              <ul className="space-y-1">
                {missingSkills.map((s) => (
                  <li key={s} className="text-xs text-rose-800 font-semibold leading-tight">• {s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
