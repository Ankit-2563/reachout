import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'jobs.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');
  initSchema(_db);
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      raw_message TEXT NOT NULL,
      role TEXT,
      company TEXT,
      recruiter_contact TEXT,
      skills_required TEXT DEFAULT '[]',
      match_score INTEGER DEFAULT 0,
      matched_skills TEXT DEFAULT '[]',
      missing_skills TEXT DEFAULT '[]',
      generated_email TEXT,
      email_subject TEXT,
      status TEXT DEFAULT 'pending_review',
      applied_at DATETIME,
      follow_up_sent INTEGER DEFAULT 0,
      follow_up_email TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT (datetime('now'))
    );
  `);
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Job {
  id: number;
  raw_message: string;
  role: string | null;
  company: string | null;
  recruiter_contact: string | null;
  skills_required: string;      // JSON string
  match_score: number;
  matched_skills: string;       // JSON string
  missing_skills: string;       // JSON string
  generated_email: string | null;
  email_subject: string | null;
  status: 'pending_review' | 'applied' | 'waiting' | 'replied' | 'rejected';
  applied_at: string | null;
  follow_up_sent: number;       // 0 | 1
  follow_up_email: string | null;
  notes: string | null;
  created_at: string;
}

export interface CreateJobInput {
  raw_message: string;
  role?: string;
  company?: string;
  recruiter_contact?: string;
  skills_required?: string[];
  match_score?: number;
  matched_skills?: string[];
  missing_skills?: string[];
  generated_email?: string;
  email_subject?: string;
}

export interface UpdateJobInput {
  role?: string;
  company?: string;
  recruiter_contact?: string;
  skills_required?: string[];
  match_score?: number;
  matched_skills?: string[];
  missing_skills?: string[];
  generated_email?: string;
  email_subject?: string;
  status?: Job['status'];
  applied_at?: string;
  follow_up_sent?: boolean;
  follow_up_email?: string;
  notes?: string;
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export function createJob(input: CreateJobInput): Job {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO jobs (
      raw_message, role, company, recruiter_contact,
      skills_required, match_score, matched_skills, missing_skills,
      generated_email, email_subject
    ) VALUES (
      @raw_message, @role, @company, @recruiter_contact,
      @skills_required, @match_score, @matched_skills, @missing_skills,
      @generated_email, @email_subject
    )
  `);

  const result = stmt.run({
    raw_message: input.raw_message,
    role: input.role ?? null,
    company: input.company ?? null,
    recruiter_contact: input.recruiter_contact ?? null,
    skills_required: JSON.stringify(input.skills_required ?? []),
    match_score: input.match_score ?? 0,
    matched_skills: JSON.stringify(input.matched_skills ?? []),
    missing_skills: JSON.stringify(input.missing_skills ?? []),
    generated_email: input.generated_email ?? null,
    email_subject: input.email_subject ?? null,
  });

  return getJob(result.lastInsertRowid as number)!;
}

export function getJob(id: number): Job | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as Job | undefined;
  return row ?? null;
}

export function getAllJobs(filters?: { status?: string; role?: string }): Job[] {
  const db = getDb();
  let query = 'SELECT * FROM jobs WHERE 1=1';
  const params: Record<string, string> = {};

  if (filters?.status && filters.status !== 'all') {
    query += ' AND status = @status';
    params.status = filters.status;
  }
  if (filters?.role && filters.role !== 'all') {
    query += ' AND role LIKE @role';
    params.role = `%${filters.role}%`;
  }

  query += ' ORDER BY created_at DESC';
  return db.prepare(query).all(params) as Job[];
}

export function updateJob(id: number, input: UpdateJobInput): Job | null {
  const db = getDb();
  const setClauses: string[] = [];
  const params: Record<string, unknown> = { id };

  if (input.role !== undefined) { setClauses.push('role = @role'); params.role = input.role; }
  if (input.company !== undefined) { setClauses.push('company = @company'); params.company = input.company; }
  if (input.recruiter_contact !== undefined) { setClauses.push('recruiter_contact = @recruiter_contact'); params.recruiter_contact = input.recruiter_contact; }
  if (input.skills_required !== undefined) { setClauses.push('skills_required = @skills_required'); params.skills_required = JSON.stringify(input.skills_required); }
  if (input.match_score !== undefined) { setClauses.push('match_score = @match_score'); params.match_score = input.match_score; }
  if (input.matched_skills !== undefined) { setClauses.push('matched_skills = @matched_skills'); params.matched_skills = JSON.stringify(input.matched_skills); }
  if (input.missing_skills !== undefined) { setClauses.push('missing_skills = @missing_skills'); params.missing_skills = JSON.stringify(input.missing_skills); }
  if (input.generated_email !== undefined) { setClauses.push('generated_email = @generated_email'); params.generated_email = input.generated_email; }
  if (input.email_subject !== undefined) { setClauses.push('email_subject = @email_subject'); params.email_subject = input.email_subject; }
  if (input.status !== undefined) { setClauses.push('status = @status'); params.status = input.status; }
  if (input.applied_at !== undefined) { setClauses.push('applied_at = @applied_at'); params.applied_at = input.applied_at; }
  if (input.follow_up_sent !== undefined) { setClauses.push('follow_up_sent = @follow_up_sent'); params.follow_up_sent = input.follow_up_sent ? 1 : 0; }
  if (input.follow_up_email !== undefined) { setClauses.push('follow_up_email = @follow_up_email'); params.follow_up_email = input.follow_up_email; }
  if (input.notes !== undefined) { setClauses.push('notes = @notes'); params.notes = input.notes; }

  if (setClauses.length === 0) return getJob(id);

  db.prepare(`UPDATE jobs SET ${setClauses.join(', ')} WHERE id = @id`).run(params);
  return getJob(id);
}

export function getFollowUpCandidates(): Job[] {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM jobs
    WHERE status = 'waiting'
      AND follow_up_sent = 0
      AND applied_at IS NOT NULL
      AND datetime(applied_at) <= datetime('now', '-5 days')
  `).all() as Job[];
}

export function getDashboardStats() {
  const db = getDb();
  const total = (db.prepare('SELECT COUNT(*) as c FROM jobs').get() as { c: number }).c;
  const applied = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status IN ('applied','waiting','replied','rejected')").get() as { c: number }).c;
  const waiting = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'waiting'").get() as { c: number }).c;
  const replied = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'replied'").get() as { c: number }).c;
  const followUps = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'waiting' AND follow_up_sent = 0 AND applied_at IS NOT NULL AND datetime(applied_at) <= datetime('now', '-5 days')").get() as { c: number }).c;
  return { total, applied, waiting, replied, followUps };
}
