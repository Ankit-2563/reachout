import { chat, ChatMessage } from './nvidia';
import { retrieve, RetrievalError } from './rag';

function isRetrievalError(r: unknown): r is RetrievalError {
  return typeof r === 'object' && r !== null && 'error' in r && typeof (r as RetrievalError).error === 'string';
}


const TARGET_ROLES = [
  'UI/UX Designer',
  'Web Developer',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Graphic Designer',
];

const EMAIL_SYSTEM_PROMPT = `You are an elite, professional job application email writer.
Rules you must follow without exception:
1. Never include any emojis anywhere in the email (subject or body).
2. Only mention skills, projects, and experiences explicitly present in the RESUME CONTEXT. Do not invent or assume anything.
3. Keep the email highly outcome-focused (quantifiable impact, actual projects built, work completed) rather than a list of technologies. Avoid technology listings (e.g. "Next.js, Express, PostgreSQL, AWS"). Focus on outcomes.
4. Keep the body concise and professional, matching the exact paragraph structure and tone of the reference style.
5. First sentence must reference where the job was found (e.g., "I came across the [Role] role at [Company] on the WhatsApp community...").
6. Never use generic fillers like "I was excited to apply" or "I believe I can contribute".
7. Never ask high-friction call questions like "Would you be available for a 15-minute call?".
8. Never write passive CTAs like "I'd love for you to review my GitHub and Portfolio" (which creates work/friction for the recruiter).
9. The closing CTA must be: "I've linked my resume below, happy to jump into [relevant roles, e.g., frontend, backend, full-stack, or UI/UX] roles depending on the team's needs. Would love to contribute to what you're building."
10. Tone: direct, human, outcome-oriented, confident. Not corporate. No buzzwords.
11. Format all links as HTML anchor tags (e.g., <a href="URL">Text</a>) so they are embedded cleanly in the text (e.g., "check out my <a href="github_url">GitHub</a>"). Never print raw URLs like "https://...".
12. At the very bottom of the email, include a footer of links separated by "|" (vertical bar) for all available personal links (e.g., Portfolio | GitHub | Resume), formatted as HTML anchor tags. Ensure they are on their own line at the end.`;

const FOLLOW_UP_SYSTEM_PROMPT = `Write a 3-sentence follow-up email. The candidate applied 5 days ago and has not heard back. Be direct, not apologetic. Restate one specific skill or result from the resume context. Ask if the role is still open. No 'just following up' or 'hope you are well'.`;

export interface GenerateEmailInput {
  role: string;
  company: string;
  skillsRequired: string[];
  recruiterContact: string;
  myName?: string;
  myPortfolio?: string;
  myFigmaUrl?: string;
  myBehanceUrl?: string;
  myGithubUrl?: string;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  error?: never;
}

export interface GenerateEmailError {
  subject?: never;
  body?: never;
  error: string;
}

export type GenerateEmailResult = GeneratedEmail | GenerateEmailError;

// ─── Role → Link Picker ───────────────────────────────────────────────────────

interface RoleLinks {
  figma: string;
  behance: string;
  github: string;
  portfolio: string;
}

interface PickedLink {
  label: string;
  url: string;
}

function getRoleLink(role: string, links: RoleLinks): PickedLink {
  const r = role.toLowerCase();
  if ((r.includes('ui') || r.includes('ux') || r.includes('design')) && links.figma) {
    return { label: 'Figma Portfolio', url: links.figma };
  }
  if (r.includes('graphic') && links.behance) {
    return { label: 'Behance Portfolio', url: links.behance };
  }
  if ((r.includes('frontend') || r.includes('backend') || r.includes('full stack') || r.includes('web developer')) && links.github) {
    return { label: 'GitHub', url: links.github };
  }
  // Fallback: portfolio for anything else
  if (links.portfolio) {
    return { label: 'Portfolio', url: links.portfolio };
  }
  return { label: '', url: '' };
}

export async function generateApplicationEmail(
  input: GenerateEmailInput
): Promise<GenerateEmailResult> {
  const query = `${input.role} ${input.skillsRequired.join(' ')} ${input.company}`;

  const retrieval = await retrieve(query, 3);
  if (isRetrievalError(retrieval)) {
    return { error: retrieval.error };
  }

  const resumeContext = retrieval.chunks.join('\n\n---\n\n');
  const myName = input.myName || process.env.MY_NAME || 'Candidate';
  const myPortfolio = input.myPortfolio || process.env.MY_PORTFOLIO || '';
  const myResumeUrl = process.env.MY_RESUME_URL || '';

  // Pick the right link based on role
  const roleLink = getRoleLink(input.role, {
    figma: input.myFigmaUrl || process.env.MY_FIGMA_URL || '',
    behance: input.myBehanceUrl || process.env.MY_BEHANCE_URL || '',
    github: input.myGithubUrl || process.env.MY_GITHUB_URL || '',
    portfolio: myPortfolio,
  });

  const userPrompt = `RESUME CONTEXT:
${resumeContext}

JOB DETAILS:
- Role: ${input.role}
- Company: ${input.company}
- Required Skills: ${input.skillsRequired.join(', ')}
- Recruiter Contact: ${input.recruiterContact}

MY INFO:
- Name: ${myName}
${myPortfolio ? `- Portfolio URL: ${myPortfolio}` : ''}
${myResumeUrl ? `- Resume URL: ${myResumeUrl}` : ''}
${roleLink.label ? `- ${roleLink.label} URL: ${roleLink.url}` : ''}

STRUCTURE & CONTENT RULES:
1. Subject line format: [Role] Application — [One stand-out skill or project from resume] (No emojis!).
2. Greeting: "Hi ${input.company} team," (or recruiter name if you can find it in recruiter contact details).
3. First Paragraph (Hook): Mention you found the role on the WhatsApp community, and state a brief hook (no generic "I was excited to apply" filler!).
4. Second Paragraph (Experience & Outcomes): Briefly state your background/role. Focus on outcomes/actions (what you built, specific metrics or outcomes from the resume context) rather than a list of technologies. Keep technology listings to a minimum (no large lists).
5. Third Paragraph (Recent Projects): Highlight a concrete project from the resume context and embed a link using an HTML anchor tag (e.g., check out my project (<a href="${roleLink.url}">Project Link</a>) or check out <a href="${roleLink.url}">${roleLink.label}</a>).
6. Fourth Paragraph (Closing CTA): This paragraph MUST be exactly:
   "I've linked my resume below, happy to jump into [relevant roles, e.g. frontend, backend, full-stack, UI/UX, or graphic design] roles depending on the team's needs. Would love to contribute to what you're building."
7. Sign-off:
   "Best,
   ${myName}"
8. Links Footer: Underneath the sign-off, list all available URLs from MY INFO above as HTML anchor tags separated by " | ".
   For example:
   ${myPortfolio ? `<a href="${myPortfolio}">Portfolio</a>` : ''}${roleLink.label && roleLink.url !== myPortfolio ? ` | <a href="${roleLink.url}">${roleLink.label}</a>` : ''}${myResumeUrl ? ` | <a href="${myResumeUrl}">Resume</a>` : ''}

Do NOT write raw URLs like "GitHub: https://...". Embed all links inside HTML anchor tags. No emojis anywhere.

Write the application email now. Output ONLY in this exact format (no extra text):
SUBJECT: [subject line here]
BODY:
[email body here]`;

  const messages: ChatMessage[] = [
    { role: 'system', content: EMAIL_SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ];

  const result = await chat(messages, 0.6);

  if (result.error) {
    return { error: result.message };
  }

  return parseEmailOutput(result.text);
}

export async function generateFollowUpEmail(
  role: string,
  company: string,
  skillsRequired: string[],
  recruiterContact: string,
  myName?: string
): Promise<GenerateEmailResult> {
  const query = `${role} ${skillsRequired.join(' ')}`;
  const retrieval = await retrieve(query, 2);

  const resumeContext = isRetrievalError(retrieval)
    ? 'Resume context unavailable.'
    : retrieval.chunks.join('\n\n---\n\n');

  const name = myName || process.env.MY_NAME || 'Candidate';

  // Pick role-specific link for follow-up too
  const roleLink = getRoleLink(role, {
    figma: process.env.MY_FIGMA_URL || '',
    behance: process.env.MY_BEHANCE_URL || '',
    github: process.env.MY_GITHUB_URL || '',
    portfolio: process.env.MY_PORTFOLIO || '',
  });

  const userPrompt = `RESUME CONTEXT:
${resumeContext}

JOB DETAILS:
- Role: ${role}
- Company: ${company}
- Recruiter Contact: ${recruiterContact}

MY INFO:
- Name: ${name}
${roleLink.label ? `- ${roleLink.label}: ${roleLink.url}` : ''}

Write the follow-up email now. Output ONLY in this exact format:
SUBJECT: [subject line here]
BODY:
[email body here]`;

  const messages: ChatMessage[] = [
    { role: 'system', content: FOLLOW_UP_SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ];

  const result = await chat(messages, 0.6);

  if (result.error) {
    return { error: result.message };
  }

  return parseEmailOutput(result.text);
}

function parseEmailOutput(text: string): GenerateEmailResult {
  const subjectMatch = text.match(/SUBJECT:\s*(.+?)(?:\n|$)/i);
  const bodyMatch = text.match(/BODY:\s*([\s\S]+)/i);

  const subject = subjectMatch?.[1]?.trim() ?? '';
  const body = bodyMatch?.[1]?.trim() ?? text.trim();

  if (!subject && !body) {
    return { error: 'Could not parse the generated email. Try again.' };
  }

  return { subject, body };
}

export async function detectAndExtractJob(message: string): Promise<DetectResult> {
  const roleList = TARGET_ROLES.join(', ');

  const systemPrompt = `You are a job post classifier and extractor.
Target roles (ONLY detect these): ${roleList}.
Ignore all other job types completely — HR, Sales, Marketing, Finance, Operations, etc.

You must output ONLY valid JSON, no other text.`;

  const userPrompt = `Analyze this message and determine if it is a job post for one of the target roles.

MESSAGE:
${message}

Output this exact JSON structure:
{
  "isJob": boolean,
  "role": "exact role name or null",
  "company": "company name or null",
  "recruiterContact": "email or phone or null",
  "skillsRequired": ["skill1", "skill2"],
  "confidence": number between 0 and 1
}

If not a job post for the target roles, set isJob to false and all other fields to null/empty.`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const result = await chat(messages, 0.2);

  if (result.error) {
    return { isJob: false, error: result.message };
  }

  try {
    // Extract JSON from the response (LLM sometimes wraps it in backticks)
    const jsonMatch = result.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      isJob: Boolean(parsed.isJob),
      role: parsed.role ?? null,
      company: parsed.company ?? null,
      recruiterContact: parsed.recruiterContact ?? null,
      skillsRequired: Array.isArray(parsed.skillsRequired) ? parsed.skillsRequired : [],
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0,
    };
  } catch {
    return { isJob: false, error: 'Could not parse job detection response. Try again.' };
  }
}

export interface DetectResult {
  isJob: boolean;
  role?: string | null;
  company?: string | null;
  recruiterContact?: string | null;
  skillsRequired?: string[];
  confidence?: number;
  error?: string;
}

export async function scoreJobMatch(
  skillsRequired: string[]
): Promise<{ matchScore: number; matchedSkills: string[]; missingSkills: string[] }> {
  if (skillsRequired.length === 0) {
    return { matchScore: 0, matchedSkills: [], missingSkills: [] };
  }

  const query = skillsRequired.join(' ');
  const retrieval = await retrieve(query, 5);

  if (isRetrievalError(retrieval)) {
    return { matchScore: 0, matchedSkills: [], missingSkills: skillsRequired };
  }

  const resumeContext = retrieval.chunks.join('\n\n');

  const systemPrompt = `You are a resume-to-job skills matcher. Output ONLY valid JSON.`;
  const userPrompt = `Compare the required skills from the job to the resume context below.

RESUME CONTEXT:
${resumeContext}

REQUIRED SKILLS:
${skillsRequired.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Output this exact JSON:
{
  "matchScore": number 0-100,
  "matchedSkills": ["skills that appear in the resume"],
  "missingSkills": ["skills not found in the resume"]
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const result = await chat(messages, 0.1);

  if (result.error) {
    return { matchScore: 0, matchedSkills: [], missingSkills: skillsRequired };
  }

  try {
    const jsonMatch = result.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON');
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      matchScore: Math.min(100, Math.max(0, Number(parsed.matchScore) || 0)),
      matchedSkills: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [],
      missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : skillsRequired,
    };
  } catch {
    return { matchScore: 0, matchedSkills: [], missingSkills: skillsRequired };
  }
}
