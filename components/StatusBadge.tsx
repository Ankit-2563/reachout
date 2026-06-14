'use client';

import { Badge } from '@/components/ui/badge';

type Status = 'pending_review' | 'applied' | 'waiting' | 'replied' | 'rejected';

const STATUS_CONFIG: Record<Status, { label: string; className: string }> = {
  pending_review: { label: 'Draft', className: 'bg-zinc-700 text-zinc-200 border-zinc-600' },
  applied: { label: 'Applied', className: 'bg-blue-900/60 text-blue-300 border-blue-700' },
  waiting: { label: 'Waiting', className: 'bg-amber-900/60 text-amber-300 border-amber-700' },
  replied: { label: 'Replied ✓', className: 'bg-emerald-900/60 text-emerald-300 border-emerald-700' },
  rejected: { label: 'Rejected', className: 'bg-red-900/60 text-red-400 border-red-800' },
};

export function StatusBadge({ status }: { status: Status }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending_review;
  return (
    <Badge variant="outline" className={`text-xs font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}
