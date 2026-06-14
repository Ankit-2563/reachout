'use client';

import { useEffect, useRef, useState } from 'react';
import { EmailEditor } from '@/components/EmailEditor';
import { MatchScore } from '@/components/MatchScore';
import { toast } from 'sonner';
import { Loader2, Save, Send, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group';
import {
  IconBrandWhatsapp,
  IconClipboard,
  IconCornerDownLeft,
  IconRefresh,
  IconTrash,
} from '@tabler/icons-react';

interface DetectResult {
  isJob: boolean;
  role?: string;
  company?: string;
  recruiterContact?: string;
  skillsRequired?: string[];
  matchScore?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
  resumeIndexed?: boolean;
  error?: string;
  rateLimited?: boolean;
  noKey?: boolean;
}

interface EmailDraft {
  subject: string;
  body: string;
}

export default function DetectPage() {
  const [message, setMessage] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [generatingEmail, setGeneratingEmail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  const [result, setResult] = useState<DetectResult | null>(null);
  const [email, setEmail] = useState<EmailDraft | null>(null);
  const [savedJobId, setSavedJobId] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Read clipboard content passed from dashboard
  useEffect(() => {
    const stored = sessionStorage.getItem('clipboard_paste');
    if (stored) {
      setMessage(stored);
      sessionStorage.removeItem('clipboard_paste');
    }
  }, []);

  // Clipboard paste on focus
  useEffect(() => {
    const handleFocus = async () => {
      if (message) return; // don't overwrite if already has content
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.length > 20) {
          setMessage(text);
          toast.info('Clipboard auto-read. Review and click Detect.');
        }
      } catch {
        // silent
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [message]);

  const handleDetect = async () => {
    if (!message.trim()) {
      toast.error('Paste a WhatsApp message first.');
      return;
    }
    setDetecting(true);
    setResult(null);
    setEmail(null);
    setSavedJobId(null);

    try {
      const res = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      const data: DetectResult = await res.json();

      if (!res.ok) {
        if (data.rateLimited) {
          toast.error('API rate limited — wait 60 seconds and try again.', { duration: 8000 });
        } else if (data.noKey) {
          toast.error('NVIDIA API key not set. Please set the NVIDIA_API_KEY environment variable.');
        } else {
          toast.error(data.error ?? 'Detection failed.');
        }
        setResult({ isJob: false, error: data.error });
        return;
      }

      setResult(data);

      if (data.isJob) {
        toast.success('Job detected! Generating email…');
        await handleGenerateEmail(data);
      } else {
        toast.info('Not a target job post. No action needed.');
      }
    } catch (err: unknown) {
      const e = err as Error;
      toast.error(e.message);
    } finally {
      setDetecting(false);
    }
  };

  const handleGenerateEmail = async (detected?: DetectResult) => {
    const d = detected ?? result;
    if (!d?.isJob) return;
    setGeneratingEmail(true);

    try {
      const res = await fetch('/api/generate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: d.role,
          company: d.company,
          skillsRequired: d.skillsRequired ?? [],
          recruiterContact: d.recruiterContact,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.rateLimited) {
          toast.error('API rate limited — wait 60 seconds and try again.');
        } else if (data.notIndexed) {
          toast.warning('Resume not indexed. Email generated without resume context. Run bun run db:index locally and redeploy.');
        } else {
          toast.error(data.error ?? 'Email generation failed.');
        }
        return;
      }

      setEmail({ subject: data.subject, body: data.body });
      toast.success('Email ready! Review and send.');
    } finally {
      setGeneratingEmail(false);
    }
  };

  const buildJobPayload = () => ({
    raw_message: message,
    role: result?.role,
    company: result?.company,
    recruiter_contact: result?.recruiterContact,
    skills_required: result?.skillsRequired ?? [],
    match_score: result?.matchScore ?? 0,
    matched_skills: result?.matchedSkills ?? [],
    missing_skills: result?.missingSkills ?? [],
    generated_email: email?.body,
    email_subject: email?.subject,
  });

  const handleSaveOnly = async () => {
    if (!result?.isJob) return;
    setSaving(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildJobPayload()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSavedJobId(data.id);
      toast.success('Job saved! View it on the Dashboard.');
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndSend = async () => {
    if (!result?.isJob || !email || !result.recruiterContact) {
      toast.error('Need a recruiter email to send. Check the extracted contact.');
      return;
    }
    setSending(true);
    try {
      // Save first
      let jobId = savedJobId;
      if (!jobId) {
        const saveRes = await fetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildJobPayload()),
        });
        const saveData = await saveRes.json();
        if (!saveRes.ok) throw new Error(saveData.error);
        jobId = saveData.id;
        setSavedJobId(jobId);
      }

      // Send
      const sendRes = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: result.recruiterContact,
          subject: email.subject,
          body: email.body,
          jobId,
        }),
      });
      const sendData = await sendRes.json();
      if (!sendRes.ok) throw new Error(sendData.error);

      toast.success(`Application sent to ${result.recruiterContact}!`);
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setMessage(text);
        toast.success('Pasted from clipboard');
      }
    } catch {
      toast.error('Could not read clipboard. Paste manually.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Detect Job</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Copy a WhatsApp message and the app auto-reads it — or paste manually below</p>
      </div>

      {/* ── Terminal-style Input ────────────────────────────────── */}
      <InputGroup className="w-full">
        {/* Header bar */}
        <InputGroupAddon align="block-start" className="border-zinc-200">
          <InputGroupText className="font-mono font-semibold text-zinc-600">
            <IconBrandWhatsapp size={15} className="text-emerald-600" />
            whatsapp_message.txt
          </InputGroupText>
          <div className="ml-auto flex items-center gap-0.5">
            <InputGroupButton
              size="icon-xs"
              variant="ghost"
              title="Paste from clipboard"
              onClick={handlePasteFromClipboard}
            >
              <IconClipboard size={14} />
            </InputGroupButton>
            <InputGroupButton
              size="icon-xs"
              variant="ghost"
              title="Clear"
              onClick={() => { setMessage(''); setResult(null); setEmail(null); }}
              disabled={!message}
            >
              <IconTrash size={14} />
            </InputGroupButton>
            <InputGroupButton
              size="icon-xs"
              variant="ghost"
              title="Re-read clipboard"
              onClick={handlePasteFromClipboard}
            >
              <IconRefresh size={14} />
            </InputGroupButton>
          </div>
        </InputGroupAddon>

        {/* Textarea */}
        <InputGroupTextarea
          ref={textareaRef}
          id="whatsapp-message-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              handleDetect();
            }
          }}
          placeholder={`Paste a WhatsApp job post here…\n\nTip: Copy a message on your phone, switch to this app — it auto-reads your clipboard.`}
          className="min-h-55 font-mono text-sm"
        />

        {/* Footer bar */}
        <InputGroupAddon align="block-end" className="border-zinc-200">
          <InputGroupText>
            {message.length > 0
              ? `${message.length} chars · ${message.trim().split(/\s+/).filter(Boolean).length} words`
              : 'Ready for input'}
          </InputGroupText>
          <InputGroupButton
            size="sm"
            variant="default"
            className="ml-auto bg-[#7393b3] hover:bg-[#5f7b97] text-white border-0 shadow-xs px-4 py-2 rounded-xl"
            onClick={handleDetect}
            disabled={detecting || !message.trim()}
            title="Detect Job (⌘↵)"
          >
            {detecting ? (
              <Loader2 size={13} className="animate-spin" />
            ) : null}
            {detecting ? 'Detecting…' : 'Detect Job'}
            {!detecting && <IconCornerDownLeft size={13} />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      {/* Result */}
      {result && (
        <div className="space-y-4">
          {/* Not a job */}
          {!result.isJob && !result.error && (
            <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-6 flex items-center gap-3 shadow-xs">
              <AlertTriangle className="w-5 h-5 text-zinc-400 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-zinc-800">Not a target job post</p>
                <p className="text-xs text-zinc-500 mt-0.5">This message is not for UI/UX, Frontend, Backend, Full Stack, or Graphic Design roles.</p>
              </div>
            </div>
          )}

          {/* Error */}
          {result.error && (
            <div className="rounded-2xl border border-red-250 bg-red-50 px-5 py-4 shadow-xs">
              <p className="text-sm text-red-700 font-semibold">{result.error}</p>
            </div>
          )}

          {/* Detected job */}
          {result.isJob && (
            <div className="space-y-4">
              {/* Extracted info */}
              <div className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-bold text-emerald-600">Job Detected</span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Role</span>
                    <p className="text-zinc-850 font-bold mt-1">{result.role ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Company</span>
                    <p className="text-zinc-850 font-bold mt-1">{result.company ?? '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Recruiter Contact</span>
                    <p className="text-zinc-850 font-bold mt-1">{result.recruiterContact ?? '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Skills Required</span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {(result.skillsRequired ?? []).map((s) => (
                        <span key={s} className="px-2.5 py-0.5 bg-zinc-100 border border-zinc-200/60 rounded-lg text-xs text-zinc-700 font-semibold">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Match score */}
              {result.resumeIndexed ? (
                <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-zinc-800 mb-3">Resume Match</h3>
                  <MatchScore
                    score={result.matchScore ?? 0}
                    matchedSkills={result.matchedSkills ?? []}
                    missingSkills={result.missingSkills ?? []}
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-250 bg-amber-50 px-4 py-3.5 text-sm text-amber-800 font-medium">
                  ⚠ Resume not indexed yet — match score unavailable. Run <code className="bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300 font-mono text-xs text-amber-900">bun run db:index</code> to index your resume.
                </div>
              )}

              {/* Email section */}
              <div className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-zinc-800">Generated Email</h3>
                  <button
                    onClick={() => handleGenerateEmail()}
                    disabled={generatingEmail}
                    className="text-xs text-[#7393b3] hover:text-[#5f7b97] font-semibold flex items-center gap-1 disabled:opacity-50"
                  >
                    {generatingEmail ? <Loader2 className="w-3 h-3 animate-spin" /> : '↺'} Regenerate
                  </button>
                </div>

                {generatingEmail ? (
                  <div className="flex items-center justify-center py-10 gap-3 text-zinc-400 font-medium">
                    <Loader2 className="w-5 h-5 animate-spin text-[#7393b3]" />
                    <span className="text-sm">Generating RAG-grounded email…</span>
                  </div>
                ) : email ? (
                  <>
                    <EmailEditor
                      subject={email.subject}
                      body={email.body}
                      onSubjectChange={(v) => setEmail((e) => e ? { ...e, subject: v } : e)}
                      onBodyChange={(v) => setEmail((e) => e ? { ...e, body: v } : e)}
                    />
                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        onClick={handleSaveOnly}
                        disabled={saving}
                        variant="outline"
                        className="border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 rounded-xl"
                      >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Only
                      </Button>
                      <Button
                        onClick={handleSaveAndSend}
                        disabled={sending}
                        className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl gap-2"
                      >
                        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        Save & Send
                      </Button>
                      {savedJobId && (
                        <a href={`/jobs/${savedJobId}`} className="text-xs text-[#7393b3] hover:underline ml-auto font-semibold">
                          View saved job →
                        </a>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
