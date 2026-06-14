'use client';

import { useState } from 'react';
import { Bell, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface FollowUp {
  jobId: number;
  role: string | null;
  company: string | null;
  subject: string;
  body: string;
}

interface FollowUpBannerProps {
  followUps: FollowUp[];
  onDismiss?: () => void;
  onSent?: (jobId: number) => void;
}

export function FollowUpBanner({ followUps, onDismiss, onSent }: FollowUpBannerProps) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [sending, setSending] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || followUps.length === 0) return null;

  const handleSend = async (fu: FollowUp, recruiterContact: string) => {
    setSending(fu.jobId);
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recruiterContact,
          subject: fu.subject,
          body: fu.body,
          jobId: fu.jobId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Send failed');

      await fetch('/api/followups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: fu.jobId }),
      });

      toast.success(`Follow-up sent to ${fu.company ?? 'recruiter'}!`);
      onSent?.(fu.jobId);
    } catch (err: unknown) {
      const e = err as Error;
      toast.error(e.message);
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/50 overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
          <Bell className="w-4 h-4 text-amber-600" />
          <span className="text-sm font-bold text-amber-800">
            {followUps.length} follow-up{followUps.length > 1 ? 's' : ''} ready to send
          </span>
          <span className="text-xs text-amber-600 font-medium">— no reply in 5+ days</span>
        </div>
        <button
          onClick={() => { setDismissed(true); onDismiss?.(); }}
          className="text-amber-500 hover:text-amber-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="border-t border-amber-200/60 divide-y divide-amber-200/40">
        {followUps.map((fu) => (
          <div key={fu.jobId} className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-zinc-800">{fu.company ?? 'Company'}</span>
                <span className="text-xs text-zinc-400 font-semibold ml-2">· {fu.role}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-amber-800 hover:text-amber-900 hover:bg-amber-100/50 rounded-lg font-bold"
                  onClick={() => setExpanded(expanded === fu.jobId ? null : fu.jobId)}
                >
                  {expanded === fu.jobId ? 'Hide' : 'Preview'}
                </Button>
                <Button
                  size="sm"
                  className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-xs font-semibold"
                  disabled={sending === fu.jobId}
                  onClick={() => handleSend(fu, '')}
                >
                  <Send className="w-3 h-3 mr-1" />
                  {sending === fu.jobId ? 'Sending…' : 'Send'}
                </Button>
              </div>
            </div>

            {expanded === fu.jobId && (
              <div className="bg-amber-50 border border-amber-200/60 rounded-xl p-3 text-xs text-zinc-700 font-mono leading-relaxed whitespace-pre-wrap">
                <div className="text-amber-800 mb-1 font-sans font-bold">Subject: {fu.subject}</div>
                {fu.body}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
