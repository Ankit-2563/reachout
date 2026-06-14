'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { EmailEditor } from '@/components/EmailEditor';
import { MatchScore } from '@/components/MatchScore';
import { StatusBadge } from '@/components/StatusBadge';
import { toast } from 'sonner';
import {
  Building2, Mail, Calendar, ChevronDown, Loader2, Send, Save,
  FileText, RotateCcw, ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Job {
  id: number;
  raw_message: string;
  role: string | null;
  company: string | null;
  recruiter_contact: string | null;
  skills_required: string;
  match_score: number;
  matched_skills: string;
  missing_skills: string;
  generated_email: string | null;
  email_subject: string | null;
  status: 'pending_review' | 'applied' | 'waiting' | 'replied' | 'rejected';
  applied_at: string | null;
  follow_up_sent: number;
  follow_up_email: string | null;
  notes: string | null;
  created_at: string;
}

const STATUS_OPTIONS: Job['status'][] = ['pending_review', 'applied', 'waiting', 'replied', 'rejected'];
const STATUS_LABELS: Record<Job['status'], string> = {
  pending_review: 'Draft',
  applied: 'Applied',
  waiting: 'Waiting for Reply',
  replied: 'Replied',
  rejected: 'Rejected',
};

export default function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<Job['status']>('pending_review');
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [generatingFollowUp, setGeneratingFollowUp] = useState(false);
  const [followUpSubject, setFollowUpSubject] = useState('');
  const [followUpBody, setFollowUpBody] = useState('');
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    fetch(`/api/jobs/${id}`)
      .then((r) => r.json())
      .then((data: Job) => {
        setJob(data);
        setSubject(data.email_subject ?? '');
        setBody(data.generated_email ?? '');
        setNotes(data.notes ?? '');
        setStatus(data.status);

        if (data.follow_up_email) {
          const lines = data.follow_up_email.split('\n\n');
          setFollowUpSubject(lines[0]?.replace('SUBJECT: ', '') ?? '');
          setFollowUpBody(lines.slice(1).join('\n\n'));
        }
      })
      .catch(() => toast.error('Could not load job.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          generated_email: body,
          email_subject: subject,
          notes,
          status,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setJob(await res.json());
      toast.success('Saved!');
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    if (!job?.recruiter_contact) {
      toast.error('No recruiter contact found.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: job.recruiter_contact,
          subject,
          body,
          jobId: id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Update local status
      setStatus('waiting');
      toast.success(`Application sent to ${job.recruiter_contact}!`);
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const handleGenerateFollowUp = async () => {
    if (!job) return;
    setGeneratingFollowUp(true);
    try {
      const res = await fetch('/api/followups');
      const data = await res.json();
      const fu = data.followUps?.find((f: { jobId: number }) => f.jobId === Number(id));
      if (fu) {
        setFollowUpSubject(fu.subject);
        setFollowUpBody(fu.body);
        toast.success('Follow-up email generated!');
      } else {
        toast.info('No follow-up needed yet (less than 5 days since applying).');
      }
    } catch {
      toast.error('Could not generate follow-up.');
    } finally {
      setGeneratingFollowUp(false);
    }
  };

  const handleSendFollowUp = async () => {
    if (!job?.recruiter_contact || !followUpBody) return;
    setSending(true);
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: job.recruiter_contact,
          subject: followUpSubject,
          body: followUpBody,
          jobId: id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await fetch('/api/followups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: id }),
      });

      toast.success('Follow-up sent!');
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const appliedDaysAgo = job?.applied_at
    ? Math.floor((Date.now() - new Date(job.applied_at).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const showFollowUpSection = status === 'waiting' && appliedDaysAgo !== null && appliedDaysAgo >= 5;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-[#7393b3]" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-20">
        <p className="text-zinc-500 font-medium">Job not found.</p>
        <button onClick={() => router.push('/')} className="text-[#7393b3] font-semibold text-sm mt-2 hover:underline">
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  const skillsRequired: string[] = JSON.parse(job.skills_required || '[]');
  const matchedSkills: string[] = JSON.parse(job.matched_skills || '[]');
  const missingSkills: string[] = JSON.parse(job.missing_skills || '[]');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-600 mb-2 transition-colors font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 text-sm font-semibold">
              {job.role ?? 'Unknown Role'}
            </span>
            <StatusBadge status={job.status} />
          </div>
          <div className="flex items-center gap-1.5 mt-2.5">
            <Building2 className="w-4 h-4 text-zinc-400" />
            <span className="text-lg font-bold text-zinc-900">{job.company ?? 'Unknown Company'}</span>
          </div>
        </div>
      </div>

      {/* Job info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Contact + dates */}
        <div className="md:col-span-1 space-y-4">
          <div className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-3 shadow-xs">
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Details</h3>
            <div className="space-y-2.5">
              <div className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-400">Contact</p>
                  <p className="text-sm text-zinc-800 font-medium break-all">{job.recruiter_contact ?? '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-400">Detected</p>
                  <p className="text-sm text-zinc-800 font-medium">
                    {new Date(job.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
              {job.applied_at && (
                <div className="flex items-start gap-2">
                  <Send className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-zinc-400">Applied</p>
                    <p className="text-sm text-zinc-800 font-medium">
                      {new Date(job.applied_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      {appliedDaysAgo !== null && (
                        <span className="text-zinc-400 ml-1">({appliedDaysAgo}d ago)</span>
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Skills */}
            {skillsRequired.length > 0 && (
              <div>
                <p className="text-xs text-zinc-400 font-medium mb-1.5">Required Skills</p>
                <div className="flex flex-wrap gap-1">
                  {skillsRequired.map((s) => (
                    <span key={s} className="px-2 py-0.5 bg-zinc-100 border border-zinc-200 rounded-lg text-xs text-zinc-700 font-semibold">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Match score */}
          <div className="rounded-2xl bg-white border border-zinc-200 p-4 shadow-xs">
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-3">Match Score</h3>
            <MatchScore score={job.match_score} matchedSkills={matchedSkills} missingSkills={missingSkills} />
          </div>

          {/* Status updater */}
          <div className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-3 shadow-xs">
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Status</h3>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Job['status'])}
                className="w-full appearance-none bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 pr-8 text-sm text-zinc-700 font-semibold focus:outline-none focus:ring-2 focus:ring-[#7393b3]/30 focus:border-[#7393b3] shadow-xs cursor-pointer"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Email editor */}
        <div className="md:col-span-2 space-y-4">
          <div className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-800">Application Email</h3>
            <EmailEditor
              subject={subject}
              body={body}
              onSubjectChange={setSubject}
              onBodyChange={setBody}
            />
            <div className="flex items-center gap-3">
              <Button
                onClick={handleSave}
                disabled={saving}
                variant="outline"
                className="border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 rounded-xl"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save
              </Button>
              <Button
                onClick={handleSend}
                disabled={sending}
                className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl shadow-xs font-semibold gap-2"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send Email
              </Button>
            </div>
          </div>

          {/* Notes */}
          <div className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-3 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-800">Notes</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Add notes about this application…"
              className="w-full bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-850 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#7393b3]/30 focus:border-[#7393b3] shadow-xs resize-none"
            />
          </div>

          {/* Follow-up section */}
          {showFollowUpSection && (
            <div className="rounded-2xl border border-amber-250 bg-amber-50 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-amber-800">Follow-up Email</h3>
                  <p className="text-xs text-amber-600 font-medium mt-0.5">Applied {appliedDaysAgo} days ago with no reply</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleGenerateFollowUp}
                  disabled={generatingFollowUp}
                  className="text-amber-800 hover:text-amber-900 hover:bg-amber-100 rounded-xl font-bold gap-1.5"
                >
                  {generatingFollowUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  Generate
                </Button>
              </div>

              {followUpBody && (
                <>
                  <EmailEditor
                    subject={followUpSubject}
                    body={followUpBody}
                    onSubjectChange={setFollowUpSubject}
                    onBodyChange={setFollowUpBody}
                  />
                  <Button
                    onClick={handleSendFollowUp}
                    disabled={sending}
                    className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-xs font-semibold gap-2"
                  >
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Send Follow-up
                  </Button>
                </>
              )}
            </div>
          )}

          {/* Raw message */}
          <div className="rounded-2xl bg-white border border-zinc-200 shadow-xs overflow-hidden">
            <button
              onClick={() => setShowRaw(!showRaw)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-sm text-zinc-500 hover:text-zinc-800 transition-colors font-semibold bg-zinc-50/50"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-zinc-400" />
                Original WhatsApp Message
              </div>
              <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${showRaw ? 'rotate-180' : ''}`} />
            </button>
            {showRaw && (
              <div className="px-4 pb-4 pt-2">
                <pre className="text-xs text-zinc-600 whitespace-pre-wrap font-mono leading-relaxed bg-zinc-50/50 rounded-xl p-3 border border-zinc-200">
                  {job.raw_message}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
