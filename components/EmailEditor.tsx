'use client';

import { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';

interface EmailEditorProps {
  subject: string;
  body: string;
  onSubjectChange?: (val: string) => void;
  onBodyChange?: (val: string) => void;
  readOnly?: boolean;
}

export function EmailEditor({
  subject,
  body,
  onSubjectChange,
  onBodyChange,
  readOnly = false,
}: EmailEditorProps) {
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

  const handleCopy = async () => {
    // Strip HTML tags for clipboard copy
    const plainText = body.replace(/<[^>]*>/g, '');
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${plainText}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
          Subject Line
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => onSubjectChange?.(e.target.value)}
          readOnly={readOnly}
          className="w-full bg-white border border-zinc-200 rounded-xl px-3.5 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#7393b3]/30 focus:border-[#7393b3] placeholder-zinc-400 read-only:opacity-75 font-medium shadow-xs"
          placeholder="Email subject…"
        />
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
            Email Body
          </label>
          <div className="flex items-center gap-3">
            {/* Tab Toggles */}
            <div className="flex bg-zinc-100 p-0.5 rounded-xl border border-zinc-200/80 shrink-0">
              <button
                type="button"
                onClick={() => setTab('edit')}
                className={`px-2.5 py-0.5 text-[11px] rounded-lg font-bold transition-all ${
                  tab === 'edit'
                    ? 'bg-white text-zinc-800 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`px-2.5 py-0.5 text-[11px] rounded-lg font-bold transition-all ${
                  tab === 'preview'
                    ? 'bg-white text-zinc-800 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                Preview
              </button>
            </div>

            <span className={`text-xs tabular-nums shrink-0 ${wordCount > 130 ? 'text-red-500 font-semibold' : 'text-zinc-400 font-medium'}`}>
              {wordCount} / 130 words
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-6 px-2 text-xs text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 shrink-0 font-semibold"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        </div>

        {tab === 'edit' ? (
          <Textarea
            value={body}
            onChange={(e) => onBodyChange?.(e.target.value)}
            readOnly={readOnly}
            rows={10}
            className="bg-white border-zinc-200 text-zinc-850 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#7393b3]/30 focus:border-[#7393b3] read-only:opacity-75 font-mono leading-relaxed rounded-xl shadow-xs"
            placeholder="Email body…"
          />
        ) : (
          <div
            className="w-full bg-zinc-50/50 border border-zinc-200 rounded-xl px-3.5 py-3 text-sm text-zinc-800 min-h-[224px] font-sans leading-relaxed overflow-y-auto whitespace-pre-wrap [&_a]:text-[#7393b3] [&_a]:underline [&_a]:hover:text-[#5f7b97] [&_a]:font-bold shadow-xs"
            dangerouslySetInnerHTML={{
              __html: body
            }}
          />
        )}
      </div>
    </div>
  );
}
