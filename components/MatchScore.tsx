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
  if (score >= 75) return 'text-emerald-400';
  if (score >= 50) return 'text-amber-400';
  return 'text-red-400';
}

function getProgressColor(score: number) {
  if (score >= 75) return '[&>div]:bg-emerald-500';
  if (score >= 50) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-red-500';
}

export function MatchScore({ score, matchedSkills, missingSkills, compact = false }: MatchScoreProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className={`text-3xl font-bold tabular-nums ${getScoreColor(score)}`}>
          {score}
        </span>
        <div className="flex-1 space-y-1">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>Match Score</span>
            <span>/100</span>
          </div>
          <Progress value={score} className={`h-2 bg-zinc-800 ${getProgressColor(score)}`} />
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-emerald-950/40 border border-emerald-900/50 p-3 space-y-2">
            <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> You have ({matchedSkills.length})
            </p>
            {matchedSkills.length === 0 ? (
              <p className="text-xs text-zinc-500">None matched yet</p>
            ) : (
              <ul className="space-y-1">
                {matchedSkills.map((s) => (
                  <li key={s} className="text-xs text-emerald-300 leading-tight">• {s}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg bg-red-950/40 border border-red-900/50 p-3 space-y-2">
            <p className="text-xs font-semibold text-red-400 flex items-center gap-1">
              <XCircle className="w-3 h-3" /> Missing ({missingSkills.length})
            </p>
            {missingSkills.length === 0 ? (
              <p className="text-xs text-zinc-500">None missing!</p>
            ) : (
              <ul className="space-y-1">
                {missingSkills.map((s) => (
                  <li key={s} className="text-xs text-red-300 leading-tight">• {s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
