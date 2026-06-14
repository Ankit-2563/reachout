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
        <label className="text-xs text-zinc-400 font-medium uppercase tracking-wider">
          Subject Line
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => onSubjectChange?.(e.target.value)}
          readOnly={readOnly}
          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-zinc-600 read-only:opacity-70"
          placeholder="Email subject…"
        />
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-xs text-zinc-400 font-medium uppercase tracking-wider">
            Email Body
          </label>
          <div className="flex items-center gap-3">
            {/* Tab Toggles */}
            <div className="flex bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={() => setTab('edit')}
                className={`px-2 py-0.5 text-[11px] rounded-md font-medium transition-all ${
                  tab === 'edit'
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`px-2 py-0.5 text-[11px] rounded-md font-medium transition-all ${
                  tab === 'preview'
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Preview
              </button>
            </div>

            <span className={`text-xs tabular-nums shrink-0 ${wordCount > 130 ? 'text-red-400' : 'text-zinc-500'}`}>
              {wordCount} / 130 words
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-6 px-2 text-xs text-zinc-400 hover:text-zinc-100 shrink-0"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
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
            className="bg-zinc-900 border-zinc-700 text-zinc-100 text-sm resize-none focus:ring-violet-500 read-only:opacity-70 font-mono leading-relaxed"
            placeholder="Email body…"
          />
        ) : (
          <div
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-100 min-h-[224px] font-sans leading-relaxed overflow-y-auto whitespace-pre-wrap [&_a]:text-violet-400 [&_a]:underline [&_a]:hover:text-violet-300 [&_a]:font-medium"
            dangerouslySetInnerHTML={{
              __html: body
            }}
          />
        )}
      </div>
    </div>
  );
}
