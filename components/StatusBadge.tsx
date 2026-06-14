'use client';

import { Badge } from '@/components/ui/badge';

type Status = 'pending_review' | 'applied' | 'waiting' | 'replied' | 'rejected';

const STATUS_CONFIG: Record<Status, { label: string; className: string }> = {
  pending_review: { label: 'Draft', className: 'bg-zinc-100 text-zinc-600 border-zinc-200/80' },
  applied: { label: 'Applied', className: 'bg-blue-50 text-blue-700 border-blue-200/60 font-semibold' },
  waiting: { label: 'Waiting', className: 'bg-amber-50 text-amber-800 border-amber-200/60 font-semibold' },
  replied: { label: 'Replied ✓', className: 'bg-emerald-50 text-emerald-700 border-emerald-200/60 font-semibold' },
  rejected: { label: 'Rejected', className: 'bg-rose-50 text-rose-700 border-rose-200/60 font-semibold' },
};

export function StatusBadge({ status }: { status: Status }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending_review;
  return (
    <Badge variant="outline" className={`text-xs font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}
