# NVS HR System — Project Context & Full Architecture

> **This is the single source of truth for the NVS HR System.**
> Read this entire document before writing any code, making any architectural decision, or generating any prompt.
> Keep this file updated as the project evolves.

---

## 1. What Is This Project

NVS HR System is an internal AI-powered hiring and onboarding platform built exclusively for **NVS** — a tech product company based in Astana, Kazakhstan.

The system automates the complete hiring lifecycle:

```
Generate job → Publish everywhere → Screen CVs → Interview → Test → Offer → Onboard
```

This is **not a SaaS product**. It is a custom internal tool used by NVS heads and HR only. Candidates interact only with the public job post page and the apply form — they have no login or dashboard.

**UI language:** Russian everywhere. All copy, labels, error messages, AI-generated content — Russian. English only in code (variable names, comments, API field names).

**Reference product for job post UI:** [Homerun](https://app.homerun.co) — clean, minimal job post pages with strong branding. Use it as the visual and UX benchmark for all public-facing pages.

---

## 2. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | Next.js 15 (App Router) | TypeScript, server components by default |
| Database | Supabase (PostgreSQL) | RLS enabled on all tables |
| Auth | Supabase Auth | Email/password for admins only |
| File storage | Supabase Storage | CVs, offer PDFs, company assets |
| Realtime | Supabase Realtime | Kanban board live updates |
| Styling | Tailwind CSS + shadcn/ui | No other component libraries |
| AI | Anthropic Claude API | Model: `claude-sonnet-4-6` always |
| Email | Resend | Transactional emails from hr@nvs.team |
| Telegram | Telegraf | Bot for candidate comms + channel posting |
| Calendar | Calendly API + webhooks | Interview scheduling |
| Social publishing | LinkedIn Jobs API | OAuth 2.0 |
| Social templates | Next.js ImageResponse | OG images for Stories/Threads |
| Google Workspace | Google Admin SDK | Auto-create @nvs.team accounts |
| Hosting | Vercel | Edge functions for webhooks |

---

## 3. Repository Structure

```
nvs-hr/
├── src/
│   ├── app/
│   │   ├── (public)/                    # Public layout (no auth required)
│   │   │   └── jobs/
│   │   │       ├── page.tsx             # Active job listings
│   │   │       └── [id]/page.tsx        # Single job post + apply form
│   │   ├── (admin)/                     # Admin layout (auth required)
│   │   │   ├── dashboard/page.tsx       # Stats overview
│   │   │   ├── jobs/
│   │   │   │   ├── page.tsx             # All jobs list (draft/active/closed)
│   │   │   │   ├── new/page.tsx         # AI job generator (2-step form)
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx         # Job detail + publish controls
│   │   │   │       └── edit/page.tsx    # Edit job content
│   │   │   ├── candidates/
│   │   │   │   ├── page.tsx             # Kanban pipeline board
│   │   │   │   └── [id]/page.tsx        # Candidate detail + actions
│   │   │   ├── interviews/
│   │   │   │   └── page.tsx             # Scheduled interviews list
│   │   │   └── onboarding/
│   │   │       └── [candidateId]/page.tsx
│   │   └── api/
│   │       ├── jobs/
│   │       │   ├── generate/route.ts    # POST: AI generate job content
│   │       │   ├── save/route.ts        # POST: save job to DB
│   │       │   └── publish/route.ts     # POST: publish to all platforms
│   │       ├── candidates/
│   │       │   ├── apply/route.ts       # POST: public apply form handler
│   │       │   └── screen/route.ts      # POST: trigger AI CV screening
│   │       ├── interviews/
│   │       │   ├── calendly/route.ts    # POST: Calendly webhook receiver
│   │       │   └── summary/route.ts     # POST: generate AI call summary
│   │       ├── offers/
│   │       │   └── send/route.ts        # POST: generate + send offer PDF
│   │       ├── onboarding/
│   │       │   └── create/route.ts      # POST: create onboarding checklist
│   │       └── og/
│   │           └── [jobId]/route.tsx    # GET: OG image for social templates
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                          # shadcn/ui primitives
│   │   ├── jobs/
│   │   │   ├── JobForm.tsx              # Step 1: generation form
│   │   │   ├── JobPreview.tsx           # Step 2: editable preview
│   │   │   ├── JobCard.tsx              # Admin list card
│   │   │   ├── PublishButton.tsx        # Publish to all channels
│   │   │   └── TagInput.tsx             # Tech stack tag input (no library)
│   │   ├── candidates/
│   │   │   ├── KanbanBoard.tsx          # Drag-drop pipeline board
│   │   │   ├── KanbanColumn.tsx
│   │   │   ├── CandidateCard.tsx
│   │   │   ├── CVViewer.tsx             # PDF inline viewer
│   │   │   └── ScoreBreakdown.tsx       # Match % + strengths/weaknesses
│   │   ├── interviews/
│   │   │   ├── ScheduleCard.tsx
│   │   │   └── CallSummary.tsx
│   │   └── onboarding/
│   │       ├── ChecklistItem.tsx
│   │       ├── ProgressBar.tsx
│   │       └── OrgChart.tsx             # Who is who at NVS
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                # Browser Supabase client
│   │   │   └── server.ts                # Server client (RSC + Route handlers)
│   │   ├── anthropic.ts                 # Anthropic client + shared system prompt
│   │   ├── telegram.ts                  # Telegraf bot instance + helpers
│   │   ├── resend.ts                    # Resend client + email templates
│   │   ├── calendly.ts                  # Calendly API helpers + webhook verifier
│   │   └── google-admin.ts             # Google Admin SDK for @nvs.team accounts
│   └── types/
│       ├── job.ts
│       ├── candidate.ts
│       ├── interview.ts
│       ├── offer.ts
│       └── onboarding.ts
└── supabase/
    └── migrations/
        ├── 001_jobs.sql
        ├── 002_candidates.sql
        ├── 003_interviews.sql
        ├── 004_offers.sql
        └── 005_onboarding.sql
```

---

## 4. Database Schema

All tables have RLS enabled. Admin routes use `SUPABASE_SERVICE_ROLE_KEY` (server-side only). Public apply form uses a server route with service role — anon users never touch the DB directly.

---

### `job_templates`
Historical NVS job postings. Used as few-shot examples when Claude generates new vacancies. Populated manually or imported from past hiring.

```sql
id              uuid          primary key default gen_random_uuid()
title           text          not null
content         text          not null    -- full text of the old posting
stack           text[]        default '{}'
grade           text                      -- junior | middle | senior | lead
department      text
created_at      timestamptz   default now()
```

---

### `jobs`
Central table. Every hiring process starts here.

```sql
id                uuid          primary key default gen_random_uuid()
title             text          not null
grade             text          not null    -- junior | middle | senior | lead
stack             text[]        default '{}'
experience_years  int
department        text
employment_type   text          not null    -- full-time | part-time | contract
status            text          default 'draft'   -- draft | active | closed
generated_content jsonb                    -- { description, requirements[], responsibilities[], nice_to_have[] }
raw_prompt_used   text                     -- exact prompt sent to Claude (debugging)
created_at        timestamptz   default now()
updated_at        timestamptz   default now()
```

---

### `job_publications`
Per-channel publish status. One row per job per channel. Replaces a simple array — gives timestamps, external IDs, and error tracking.

```sql
id              uuid          primary key default gen_random_uuid()
job_id          uuid          references jobs(id) on delete cascade
channel         text          not null    -- nvs_site | linkedin | telegram | slack | instagram
status          text          default 'pending'   -- pending | published | failed
external_id     text                     -- LinkedIn post ID, Telegram message ID, etc.
published_at    timestamptz
error_message   text                     -- populated if status = failed

unique(job_id, channel)
```

---

### `candidates`
One record per person per job application.

```sql
id              uuid          primary key default gen_random_uuid()
job_id          uuid          references jobs(id) on delete cascade
full_name       text          not null
email           text          not null
telegram        text                     -- @handle
linkedin_url    text
cv_url          text                     -- Supabase Storage: cvs/{job_id}/{candidate_id}.pdf
cv_text         text                     -- plain text extracted from PDF (used by AI)
match_score     int                      -- 0-100, set by AI screener
match_summary   jsonb                    -- { strengths[], weaknesses[], recommendation, hire }
status          text          default 'new'
                                         -- new | screening | interview | test | offer | hired | rejected
rejection_reason text                    -- low_score | manual | withdrawn
applied_at      timestamptz   default now()
updated_at      timestamptz   default now()
```

---

### `interviews`
All scheduled calls — welcome call, tech interview, test defence.

```sql
id                  uuid          primary key default gen_random_uuid()
candidate_id        uuid          references candidates(id) on delete cascade
job_id              uuid          references jobs(id)
type                text          not null    -- welcome_call | tech_interview | test_defence
scheduled_at        timestamptz
calendly_event_uri  text                     -- for webhook deduplication
meeting_url         text                     -- Daily.co or Whereby embed link
interviewer         text                     -- head name conducting the call
transcript          text                     -- pasted manually by admin after call (v1)
summary             jsonb                    -- { key_points[], red_flags[], candidate_impression, recommendation, next_step }
status              text          default 'scheduled'  -- scheduled | completed | cancelled | no_show
created_at          timestamptz   default now()
```

---

### `test_assignments`
Test tasks sent to candidates after the welcome call.

```sql
id              uuid          primary key default gen_random_uuid()
candidate_id    uuid          references candidates(id) on delete cascade
job_id          uuid          references jobs(id)
title           text          not null
description     text          not null
deadline        timestamptz   not null
sent_via        text                     -- telegram | email
submitted_at    timestamptz
submission_url  text                     -- link or file submitted by candidate
evaluator_notes text                     -- admin notes after evaluation
status          text          default 'sent'   -- sent | submitted | evaluated | expired
created_at      timestamptz   default now()
```

---

### `offers`
Formal job offers.

```sql
id              uuid          primary key default gen_random_uuid()
candidate_id    uuid          references candidates(id) on delete cascade
job_id          uuid          references jobs(id)
salary          text                     -- "150 000 ₸/мес" or "3 000 $/мес"
start_date      date
employment_type text                     -- full-time | contract
ip_required     boolean       default false   -- candidate needs to register as ИП
document_url    text                     -- Supabase Storage path to offer PDF
status          text          default 'draft'   -- draft | sent | accepted | rejected
sent_at         timestamptz
responded_at    timestamptz
created_at      timestamptz   default now()
```

---

### `onboarding_checklists`
One checklist per hired employee. Auto-created on offer acceptance.

```sql
id              uuid          primary key default gen_random_uuid()
candidate_id    uuid          references candidates(id) on delete cascade
employee_name   text          not null
nvs_email       text                     -- generated @nvs.team address
start_date      date
buddy           text          default 'Gani'   -- office tour guide
items           jsonb         not null    -- array of ChecklistItem
welcome_calls   jsonb                    -- array of { head_name, role, calendly_link, scheduled_at, done }
first_one_on_one jsonb                   -- { with: 'Maurus', scheduled_at, done }
status          text          default 'in_progress'   -- in_progress | completed
created_at      timestamptz   default now()
updated_at      timestamptz   default now()
```

**ChecklistItem shape (in `items` jsonb array):**
```typescript
{
  id: string
  title: string
  category: 'access' | 'meeting' | 'document' | 'office' | 'other'
  done: boolean
  due_date?: string       // ISO date
  assignee?: string       // "IT" | "HR" | "self"
  notes?: string
}
```

**Default items generated for every new hire:**
- [access] Figma — assignee: IT
- [access] Jira — assignee: IT
- [access] Slack — assignee: IT
- [access] Notion — assignee: IT
- [access] GitHub (tech roles only) — assignee: IT
- [access] @nvs.team Google account — auto-created on onboarding creation
- [document] Подписать трудовой договор — assignee: HR
- [document] Оформить ИП _(only if ip_required = true)_ — assignee: self
- [meeting] 1-1 с Маурсом — first_one_on_one field
- [meeting] Welcome call с каждым рудом — welcome_calls array
- [office] Тур по офису с Гани — buddy field

---

### `team_members`
NVS team directory. Used for org chart, welcome call links, and "who is who" in onboarding. Maintained manually.

```sql
id              uuid          primary key default gen_random_uuid()
name            text          not null
role            text          not null
department      text
bio             text                     -- short bio shown in onboarding
avatar_url      text                     -- Supabase Storage
calendly_link   text                     -- personal Calendly for welcome calls
is_head         boolean       default false
email           text
telegram        text
created_at      timestamptz   default now()
```

---

## 5. Full Feature List by Sprint

### Sprint 1 — AI Job Generator — START HERE

**Goal:** Generate a job posting using AI. This is the foundation — nothing else in the system works without a job.

**User flow:**
1. Admin opens `/jobs/new`
2. Fills form: title, grade (select), stack (tag input), experience years, department, employment type
3. Clicks "Сгенерировать" — loading state shown ("Claude генерирует вакансию...")
4. System fetches 3–5 similar templates from `job_templates` (matched by grade or stack overlap)
5. Claude generates content using templates as few-shot examples
6. Preview screen shows editable textareas: description, requirements, responsibilities, nice-to-have
7. Admin edits inline — "Сохранить как черновик"
8. Saved — redirect to `/jobs/[id]`

**Tag input for stack:** Built without external library. Enter key adds a tag, Backspace removes last tag. Tags stored as `text[]` in DB.

**Public job page** `/jobs/[id]` (Homerun-style):
- NVS logo top, large job title, grade badge, employment type, department meta
- Sections: О роли, Требования, Обязанности, Будет плюсом
- Sticky "Откликнуться" button — inline apply form (no page navigation)
- Apply form fields: full name, email, Telegram handle, LinkedIn URL, CV upload (PDF, max 5MB)

**Key API routes:**
- `POST /api/jobs/generate` — receives form data — fetches templates — calls Claude — returns JSON (does NOT save to DB)
- `POST /api/jobs/save` — saves job with `status = 'draft'` — returns `{ id }`

---

### Sprint 2 — Multi-platform Publishing

**Goal:** One button publishes the job to all channels simultaneously.

| Channel | Mechanism | Detail |
|---|---|---|
| NVS site | Status flip | `jobs.status → 'active'`, appears on public `/jobs` |
| LinkedIn | LinkedIn Jobs API | OAuth 2.0, post listing, save external_id in `job_publications` |
| Telegram | Telegraf bot | Formatted card to `TELEGRAM_JOBS_CHANNEL_ID` |
| Slack | Incoming Webhook | Post to #offtop with job title + link |
| Instagram/Threads | Template image | Admin downloads PNG from job page, posts manually |

**Per-channel status** tracked in `job_publications` table — one row per channel, with timestamp, external_id, error message. Never use a plain text array for this.

**Social image** generated at `/api/og/[jobId]` via Next.js `ImageResponse`:
- Contains: NVS logo, job title, stack tags, grade badge, `hr.nvs.team/jobs/[id]`
- Admin clicks "Скачать для Stories" on job detail page

---

### Sprint 3 — Candidate Screening

**Goal:** Receive applications, auto-score CVs with AI, notify candidates.

**Flow:**
1. Candidate submits apply form
2. CV (PDF) → Supabase Storage at `cvs/{job_id}/{candidate_id}.pdf`
3. Server extracts text with `pdf-parse`
4. Claude scores CV against job posting — `match_score` (0–100) + summary
5. Score ≥ `SCREENING_PASS_THRESHOLD` (default 70):
   - `candidates.status → 'interview'`
   - Auto-message: Telegram DM + Resend email with Calendly link
6. Score < threshold:
   - `candidates.status → 'rejected'` (reason: `low_score`)
   - Polite rejection email in Russian via Resend (does not show score)

**Admin Kanban board** at `/candidates`:
- Columns: Новый → Скрининг → Интервью → Тестовое → Оффер → Принят
- Realtime updates via Supabase Realtime (live across admin sessions)
- Cards: name, job title, match score badge (green/yellow/red), applied date
- Drag-and-drop updates `candidates.status` in DB

**Candidate detail page** `/candidates/[id]`:
- PDF CV inline viewer
- Score circle + strengths/weaknesses breakdown
- Status history timeline
- Action buttons: Перевести на этап, Отправить тестовое, Запланировать интервью, Отклонить, Нанять

---

### Sprint 4 — Interview Flow

**Goal:** Schedule calls, capture outcomes with AI summaries, send test tasks.

**Welcome call flow:**
1. Candidate clicks Calendly link (sent in Sprint 3)
2. Calendly fires webhook → `POST /api/interviews/calendly`
3. `interviews` record created: `type = 'welcome_call'`, `status = 'scheduled'`
4. Call happens (video link embedded on NVS site or external)
5. Admin pastes transcript on candidate detail page (v1: manual)
6. "Сгенерировать саммари" — Claude returns structured summary
7. Summary saved to `interviews.summary`

**Test assignment flow:**
1. Admin creates test on candidate page: title + description + deadline
2. `test_assignments` record created, sent via Telegram bot DM + Resend email
3. Candidate submits via link or file
4. `test_assignments.status → 'submitted'`
5. Admin evaluates, writes notes — schedules tech interview or test defence via Calendly

---

### Sprint 5 — Offer & Onboarding

**Goal:** Send formal offer, automate all day-one setup.

**Offer flow:**
1. Admin clicks "Создать оффер" on candidate page
2. Fills: salary, start date, employment type, ИП required (checkbox)
3. PDF generated from template → saved to Supabase Storage
4. Sent to candidate via Resend
5. Candidate accepts → `offers.status → 'accepted'` → triggers onboarding

**ИП note:** If `ip_required = true`, checklist includes ИП registration steps. NVS does not automate ИП registration — only tracks it and reminds.

**Onboarding (auto-triggered on offer acceptance):**
1. `POST /api/onboarding/create` fires:
   - Creates `onboarding_checklists` with default items
   - Generates `@nvs.team` email via Google Admin SDK (format: `firstname.lastname@nvs.team`)
   - Sends welcome email to personal address: credentials + onboarding page link + start date
2. Onboarding page `/onboarding/[candidateId]`:
   - Interactive checklist with progress bar
   - "Кто есть кто" org chart section (from `team_members`)
   - Welcome call cards per head with their Calendly links
   - First 1-1 with Maurus — prominently highlighted
   - Office tour with Gani — pending until checked

---

## 6. Notification & Email Templates

All emails sent from `hr@nvs.team` via Resend. All content in Russian.

| Trigger | Recipient | Subject | Content |
|---|---|---|---|
| Application received | Candidate | Мы получили своё резюме | Confirmation + timeline |
| Screening passed | Candidate | Следующий шаг — велком кол | Result + Calendly link |
| Screening failed | Candidate | Спасибо за отклик | Polite rejection (no score shown) |
| Test task sent | Candidate | Тестовое задание от NVS | Description + deadline + submission instructions |
| Offer sent | Candidate | Оффер от NVS | Offer summary + PDF + acceptance instructions |
| Offer accepted | Admin (hr@nvs.team) | [Имя] принял оффер | Alert + link to onboarding |
| Onboarding created | New hire (personal email) | Добро пожаловать в NVS! | @nvs.team credentials + onboarding page link + start date |

---

## 7. AI Prompting Reference

### Shared system prompt (used in ALL Claude calls)
```
You are an expert HR specialist working at NVS — a tech product company based in Astana, Kazakhstan.
NVS builds digital products for businesses. The team is young, international, and fast-moving.
The working language is Russian. Always write in Russian unless explicitly instructed otherwise.
Be specific, direct, and honest. Avoid generic corporate language and buzzwords.
NVS values: ownership, speed, direct communication, technical excellence, no bullshit.
Return only valid JSON when asked for structured output. No markdown, no preamble, no explanation outside the JSON.
```

### Job generation prompt
```
Here are {N} examples of past NVS job postings for reference:

[EXAMPLE 1]
{template.content}

[EXAMPLE 2]
{template.content}

---

Generate a new job posting for:
- Title: {title}
- Grade: {grade}
- Stack: {stack.join(', ')}
- Experience: {experience_years} years minimum
- Department: {department}
- Employment: {employment_type}

Return JSON only:
{
  "description": "2-3 paragraphs about the role and NVS",
  "requirements": ["string", ...],
  "responsibilities": ["string", ...],
  "nice_to_have": ["string", ...]
}
```

### CV screening prompt
```
Job posting:
{title} — {grade}
{description}
Requirements: {requirements.join('\n')}

Candidate CV:
{cv_text}

Evaluate candidate fit. Return JSON only:
{
  "match_score": 0-100,
  "strengths": ["string", ...],
  "weaknesses": ["string", ...],
  "recommendation": "1-2 sentence summary in Russian",
  "hire": true | false
}
```

### Call summary prompt
```
Interview type: {type}
Role: {job.title} ({job.grade})

Transcript:
{transcript}

Summarise this interview. Return JSON only:
{
  "key_points": ["string", ...],
  "red_flags": ["string", ...],
  "candidate_impression": "2-3 sentences in Russian",
  "recommendation": "proceed | reject | on_hold",
  "next_step": "specific next action in Russian"
}
```

---

## 8. Data Flow Between Stages

```
[Admin] fills /jobs/new form
    → POST /api/jobs/generate  →  Claude generates content
    → Admin edits preview
    → POST /api/jobs/save  →  jobs(status: draft)
    → Admin clicks Publish
    → POST /api/jobs/publish  →  job_publications rows created
        → LinkedIn API  →  job_publications(linkedin, published)
        → Telegraf bot  →  job_publications(telegram, published)
        → Slack webhook →  job_publications(slack, published)
        → status flip   →  jobs(status: active)  →  public /jobs/[id] visible

[Candidate] opens /jobs/[id], fills apply form
    → POST /api/candidates/apply
        → CV → Supabase Storage
        → pdf-parse extracts cv_text
        → candidates row created (status: new)
    → POST /api/candidates/screen  →  Claude scores
        → match_score ≥ 70?
            YES → candidates(status: interview)
                → Telegram DM + email with Calendly link
            NO  → candidates(status: rejected, reason: low_score)
                → rejection email

[Candidate] books via Calendly link
    → Calendly fires webhook
    → POST /api/interviews/calendly
        → interviews row created (type: welcome_call, status: scheduled)
    → Call happens
    → Admin pastes transcript
    → POST /api/interviews/summary  →  Claude generates summary
    → interviews(status: completed, summary: {...})

[Admin] sends test
    → test_assignments row created (status: sent)
    → Telegram DM + email to candidate
    → Candidate submits
    → test_assignments(status: submitted)
    → Tech interview scheduled (Calendly again)

[Admin] creates offer
    → POST /api/offers/send
        → PDF generated  →  Supabase Storage
        → offers row created (status: sent)
        → Resend email to candidate
    → Candidate accepts
        → offers(status: accepted)
        → POST /api/onboarding/create fires:
            → onboarding_checklists row created with default items
            → Google Admin SDK  →  @nvs.team email created
            → Welcome email sent (personal address)
```

---

## 9. Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=           # server-side ONLY — never expose to client

# Anthropic
ANTHROPIC_API_KEY=

# Resend
RESEND_API_KEY=
RESEND_FROM_EMAIL=hr@nvs.team

# Telegram
TELEGRAM_BOT_TOKEN=
TELEGRAM_JOBS_CHANNEL_ID=            # verified NVS public jobs channel
TELEGRAM_OFFTOP_CHANNEL_ID=          # internal offtop channel for staff notifications

# Slack
SLACK_WEBHOOK_URL=                   # incoming webhook URL for #offtop

# LinkedIn
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
LINKEDIN_ACCESS_TOKEN=               # stored after admin OAuth flow
LINKEDIN_ORGANIZATION_ID=            # NVS LinkedIn company page ID

# Calendly
CALENDLY_API_KEY=
CALENDLY_WEBHOOK_SIGNING_KEY=        # to verify webhook authenticity on /api/interviews/calendly

# Google Workspace (for @nvs.team account creation)
GOOGLE_ADMIN_EMAIL=admin@nvs.team
GOOGLE_SERVICE_ACCOUNT_KEY=          # base64-encoded service account JSON

# App config
NEXT_PUBLIC_APP_URL=https://hr.nvs.team
SCREENING_PASS_THRESHOLD=70          # 0-100 integer, default 70
NVS_EMAIL_DOMAIN=nvs.team
```

---

## 10. Key Business Rules

1. **Language:** All UI, emails, AI output — Russian. Code — English.
2. **Draft before publish:** A job cannot be published without being saved first (must have a DB id).
3. **Screening threshold:** Default 70, configured via `SCREENING_PASS_THRESHOLD`. Below — auto-reject. Never show the score to the rejected candidate in the email.
4. **One active offer per candidate:** Creating a new offer for a candidate automatically closes any previous `sent` offer for that same candidate.
5. **Onboarding triggers on acceptance only:** Checklist and @nvs.team email are created only when `offers.status` becomes `'accepted'`.
6. **ИП tracking:** If `ip_required = true` on offer, checklist includes ИП setup items. NVS does not automate ИП registration — only tracks status and sends reminders.
7. **RLS is enforced:** Candidates and all hiring data are private. Only authenticated admins can access them. The public apply form goes through a server route using `service_role` — anon users never touch candidate data directly.
8. **Public vs private routes:** Only `/jobs` and `/jobs/[id]` are public. All other routes are behind auth. Enforced at layout level via `(public)` and `(admin)` route groups.
9. **CV storage path format:** `cvs/{job_id}/{candidate_id}.pdf` — consistent, queryable.
10. **@nvs.team email format:** `firstname.lastname@nvs.team`. On collision: `firstname.lastname2@nvs.team`. Generated only after offer acceptance.

---

## 11. Pages & Routes Reference

| Route | Group | Access | Description |
|---|---|---|---|
| `/jobs` | public | Anyone | Active job listings |
| `/jobs/[id]` | public | Anyone | Job post + apply form |
| `/dashboard` | admin | Auth | Counts: open jobs, pipeline stages, upcoming interviews |
| `/jobs` | admin | Auth | All jobs (draft + active + closed) with filters |
| `/jobs/new` | admin | Auth | AI job generator (2-step) |
| `/jobs/[id]` | admin | Auth | Job detail + publish controls + applicants count |
| `/jobs/[id]/edit` | admin | Auth | Edit job content |
| `/candidates` | admin | Auth | Kanban pipeline board (realtime) |
| `/candidates/[id]` | admin | Auth | Candidate detail + CV + score + history + actions |
| `/interviews` | admin | Auth | All scheduled interviews, upcoming first |
| `/onboarding/[id]` | admin | Auth (+ new hire magic link) | Interactive onboarding checklist |

---

## 12. Coding Conventions

- **TypeScript strict mode** everywhere — no `any`, no implicit types.
- **Server components by default.** Use `'use client'` only for browser APIs, event handlers, or hooks.
- **No ORM.** Use Supabase client directly for all DB queries.
- **Consistent API response shape:** `{ data: T | null, error: string | null }` — always both fields present.
- **Model:** Always `claude-sonnet-4-6`. Never hardcode another model without updating this doc.
- **Claude JSON responses:** Strip markdown fences before parsing (`text.replace(/```json|```/g, '').trim()`). Always wrap `JSON.parse` in try/catch.
- **shadcn/ui only** for UI components. No other component libraries.
- **TagInput** (tech stack): built without libraries. Enter adds tag, Backspace removes last.
- **Tailwind only** for all styling — no CSS modules, no styled-components.
- **Error boundaries** on all page-level components.
- **Loading states** on all async user actions — never let a button do nothing while waiting.

---

## 13. Local Development Setup

```bash
# 1. Clone and install
git clone https://github.com/nvs/nvs-hr
cd nvs-hr
npm install

# 2. Set up environment
cp .env.example .env.local
# Fill in all values — minimum needed for Sprint 1:
# NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

# 3. Start Supabase locally
npx supabase start
npx supabase db reset    # runs all migrations from supabase/migrations/

# 4. Start dev server
npm run dev
# → http://localhost:3000

# 5. For Telegram webhooks (Sprint 2+)
# Use ngrok to expose localhost
ngrok http 3000
# Then register webhook:
# curl "https://api.telegram.org/bot{TOKEN}/setWebhook?url=https://YOUR_NGROK_URL/api/telegram"

# 6. For Calendly webhooks (Sprint 4+)
# Set webhook URL in Calendly dashboard → https://YOUR_NGROK_URL/api/interviews/calendly
```

---

## 14. What Is NOT in Scope (v1)

- Multi-company / multi-tenant support
- Candidate login or self-service status tracking portal
- Automated video transcription — transcript is **pasted manually** by admin
- Payroll, contract management, or accounting integrations
- Performance reviews or post-hire employee management
- Mobile app
- Analytics charts (v1 dashboard shows simple counts only)
- Automated ИП registration (tracked only, not automated)

---

## 15. Team & Ownership

| Person | Role in the system |
|---|---|
| Maurus | Product owner. Conducts first 1-1 with every new hire. |
| Gani | Office tour for all new hires. |
| HR admin | Day-to-day operator of the platform. |

- **Production domain:** `hr.nvs.team`
- **Company email domain:** `nvs.team`
- **HR inbox:** `hr@nvs.team`
- **UI reference:** [Homerun](https://app.homerun.co) — benchmark for public job post pages

---

## 16. Onboarding Flow — Полный слой после принятия оффера

После того как кандидат принимает оффер (`offers.status → 'accepted'`), автоматически запускается полный онбординг слой.

### 16.1 Корпоративный email

Формат: `firstname.lastname@nvs.team`

- Пример: `akniet.baybolat@nvs.team`
- При коллизии: `firstname.lastname2@nvs.team`
- Создаются через **Google Admin SDK** (`/api/onboarding/create`)
- Welcome email с кредами отправляется на **личный адрес** сотрудника

---

### 16.2 Чеклист онбординга — все задачи

Ниже полный список задач, которые создаются автоматически в `onboarding_checklists.items` при найме.

#### 🔑 Доступы (category: `access`)

| Инструмент | Assignee | Как получить | Ответственный |
|---|---|---|---|
| Корп. почта `@nvs.team` | IT (авто) | Авто-создаётся через Google Admin SDK | — |
| Slack | IT | Написать в Slack | Gani Kazbek |
| Jira | IT | Написать в Slack | Gani Kazbek |
| Figma | IT | Написать в Slack | Акниет Байболат |
| Notion | IT | Через Slack `#creds` | — |
| Hotjar | IT | Написать в Slack | Акниет Байболат |
| Amplitude | IT | Написать в Slack | Мирас Мусин |
| Tableau | self | Вход через Google-корп. почту | — |
| Midjourney | self | Вход через общий Google (корп. почта) | — |
| GitHub | IT | Только tech-роли | Gani Kazbek |

> Пароли от общих сервисов хранятся в Slack канале [#creds](https://nomadventurestudio.slack.com/archives/C085ZLLPNCE)

#### 🏢 Офис (category: `office`)

| Задача | Assignee | Детали |
|---|---|---|
| Тур по офису с Гани | buddy: Gani | Организует Gani Kazbek |
| Добавить пропуск по Face ID (турникет) | self | См. инструкцию ниже |
| Забронировать переговорку (обучение) | self | Через Google Calendar → Add Rooms → Browse all rooms |

**Инструкция — пропуск через турникет (Face ID):**
- Сфотографируйтесь как на паспортное фото (однотонный фон, только лицо, формат 3×4)
- Назовите файл своим именем на латинице. Пример: `Akniet.jpeg`
- Отправьте фото на WhatsApp **Ерну — 8 771 464 0042**
- В сообщении напишите: «Я сотрудник Nomad Ventures, 6 этаж»

#### 📄 Документы (category: `document`)

| Задача | Assignee | Детали |
|---|---|---|
| Подписать трудовой договор | HR | Организует Aruzhan Kadylbekova |
| Оформить ИП _(если `ip_required = true`)_ | self | См. раздел 16.3 |
| Добавить контракт в OnlineBank _(если ИП)_ | self | См. раздел 16.4 |

#### 📅 Встречи (category: `meeting`)

| Встреча | С кем | Детали |
|---|---|---|
| 1-1 с Маурсом | Maurus (Product Owner) | Первый 1-1 с каждым новым сотрудником |
| Welcome call с каждым рудом | Все heads | Отдельные Calendly-ссылки из `team_members` |
| Тур по офису | Gani | Знакомство с командой и пространством |

#### 📋 Политики (category: `document`)

| Документ | Ссылка |
|---|---|
| Политика отпусков (PDF) | [Vacation Policy](https://drive.google.com/file/d/1QA4PAuKSq30n2qh9N9kyctWVxJFV5vlt/view?usp=sharing) |
| Гайд по оформлению отпуска/больничного/day off | Внутренний документ (Teamployees в Jira) |
| Гайд по подпискам и инструментам | Внутренний документ |
| Гайд по офису | Внутренний документ |
| Общий онбординг чеклист (Drive) | [Google Drive](https://drive.google.com/drive/u/0/folders/1m8eId6Kjkol8gkwUoNelOfXYX5z5m_jl) |

---

### 16.3 Как открыть ИП (если `ip_required = true`)

> Весь процесс занимает ~10 минут через приложение **OnlineBank (Halyk Bank)**

1. **Скачайте** приложение OnlineBank (Halyk Bank)
2. **Нажмите** «Зарегистрировать ИП» → введите телефон → код из SMS
3. **Подтвердите личность** → Face recognition + ИИН + код
4. **Заполните данные ИП:**
   - Название: обычно ФИО (пример: ИП Ivan Ivanov)
   - Адрес деятельности: можно указать Астану даже если прописаны в другом городе
5. **Выберите налоговый режим:** Упрощённая декларация
6. **Укажите ОКЭД:** `62011` (разработка ПО) или `62099` (IT услуги)
7. **Подтвердите** → ожидайте 10–20 минут
8. **Откройте банковский счёт** → раздел «Открыть счёт» → Текущий счёт → USD → город Астана
9. **Скачайте реквизиты** → вкладка «ИП» → «Реквизиты по счетам»
10. **Скачайте уведомление о регистрации** на [eLicense.kz](https://elicense.kz) через ЭЦП → История полученных услуг → «Принято в НБ»
11. **Отправьте в Slack ARUZHAN KADYLBEKOVA:** ФИО, справку с реквизитами, уведомление о регистрации ИП, адрес регистрации

> ⚠️ Выплаты идут на счёт ИП. Налог платится самостоятельно (упрощённая декларация).

---

### 16.4 Как добавить контракт в OnlineBank

> Нужно чтобы банк разрешил принимать платежи от NVS на счёт ИП

1. Войдите в **OnlineBank (Halyk Bank)** → аккаунт ИП
2. Перейдите в **Валютные операции / Контракты** → **Добавить контракт**
3. Заполните:
   - Тип контракта: **До 50 000$**
   - Валюта: **USD**
   - Номер и дата контракта — из документа от **Aruzhan Kadylbekova**
   - Загрузите скан контракта
4. Нажмите **Подписать** → **Отправить**
5. Перейдите во вкладку **Валютный контроль** → **Операции** → **Входящие**
6. Найдите перевод от **NOMAD VENTURE STUDIO** → прикрепите контракт
7. При запросе кодов укажите: **КНП: 27**, **КВО: 859** (Профессиональные услуги)
8. Банк проверит контракт: от 1 часа до 1 рабочего дня

> Вопросы — **Aruzhan Kadylbekova** или **Gani Kazbek** в Slack

---

### 16.5 Политика отпусков (краткая выжимка)

| Тип | Дней | Условия |
|---|---|---|
| Ежегодный отпуск | 24 к.д. + 6 за remote | Доступен после 3 месяцев работы |
| Удалённая работа | до 15 к.д. в год | При наличии уважительной причины |
| Day Off | до 1 дня | По согласованию с рудом |
| Больничный | По необходимости | Уведомить менеджера сразу |

**Процесс оформления (Teamployees в Jira):**
1. Получи согласие с **тимлида** в Slack
2. Найди в **Jira → Apps → Teamployees** → создай заявку
   - Type: `VACATION` / `SICK LEAVE` (не `EVENT`)
   - Approver: **ISLAM** (продукт) или **GANI KAZBEK** (dev/аналитика)
3. Уведоми **Gani Kazbek** в Slack
4. Напиши в канал **#offtop**

> 📅 Уведомлять за 1 неделю (отпуск ≤15 дней) или за 2 недели (>15 дней). Дни не переносятся и не компенсируются.

---

### 16.6 Подписки и инструменты

- Все рабочие подписки оформляются на: **tools@nvs.team**
- Перед покупкой — апрув от своего **Head**
- После покупки: добавить кред в Slack [#creds](https://nomadventurestudio.slack.com/archives/C085ZLLPNCE), заполнить [Excel учёт подписок](https://docs.google.com/spreadsheets/d/1G5Yk4oL7wsQ_nH8audSg3WBl8gL0Wcfx/edit?usp=sharing)
- Данные корпоративных карт выдают только **Head**

---

### 16.7 Контакты офиса (БЦ)

| Человек | Роль | WhatsApp |
|---|---|---|
| Ерн | Ресепшен — пропуск гостей, оформление доступа | 8 771 464 0042 |
| Нарлыгаш | Клининг 6 этажа | 8 747 470 7051 |
| Станислав | Инженер БЦ — отопление, кондиционер, освещение, розетки | 8 708 108 3650 |
| Элдас | Интернет — проблемы с Wi-Fi и связью | 8 702 109 6360 |

---

### 16.8 Переговорные комнаты

Переговорки называются **по вершинам** и бронируются через **Google Calendar**.

**Как забронировать:**
1. Создайте встречу в Google Calendar (через почту `nvs.team`)
2. Нажмите **Add Rooms → Browse all rooms**
3. Выберите свободную переговорку

**Как видеть свободные слоты:**
- Google Calendar → Other calendars → **+** → Browse resources → отметьте все переговорки

**Правила:**
- Не занимайте комнату без брони
- Освобождайте вовремя

---

### 16.9 API endpoint — `/api/onboarding/create`

Запускается автоматически когда `offers.status → 'accepted'`.

**Что делает:**
1. Генерирует `@nvs.team` email (формат `firstname.lastname@nvs.team`) через Google Admin SDK
2. Создаёт запись `onboarding_checklists` с полным набором `items` (см. раздел 16.2)
3. Устанавливает `buddy = 'Gani'`, `first_one_on_one = { with: 'Maurus' }`
4. Если `offers.ip_required = true` — добавляет в чеклист задачи: «Открыть ИП» и «Добавить контракт в OnlineBank»
5. Отправляет welcome email на личный адрес сотрудника через Resend

**ChecklistItem defaults для этого слоя:**

```typescript
const defaultItems: ChecklistItem[] = [
  // Доступы
  { id: 'acc-email',     title: 'Корп. почта @nvs.team',        category: 'access',   assignee: 'IT',   done: false },
  { id: 'acc-slack',     title: 'Slack — рабочие каналы',        category: 'access',   assignee: 'IT',   done: false },
  { id: 'acc-jira',      title: 'Jira',                          category: 'access',   assignee: 'IT',   done: false },
  { id: 'acc-figma',     title: 'Figma',                         category: 'access',   assignee: 'IT',   done: false },
  { id: 'acc-notion',    title: 'Notion',                        category: 'access',   assignee: 'IT',   done: false },
  // Офис
  { id: 'off-tour',      title: 'Тур по офису с Гани',           category: 'office',   assignee: 'HR',   done: false },
  { id: 'off-faceid',    title: 'Добавить фото для турникета',   category: 'office',   assignee: 'self', done: false,
    notes: 'Фото на WhatsApp Ерну (8 771 464 0042). Файл: Имя.jpeg. Написать: «Я сотрудник Nomad Ventures, 6 этаж»' },
  { id: 'off-rooms',     title: 'Добавить переговорки в Google Calendar', category: 'office', assignee: 'self', done: false },
  // Документы
  { id: 'doc-contract',  title: 'Подписать трудовой договор',    category: 'document', assignee: 'HR',   done: false },
  { id: 'doc-vacation',  title: 'Ознакомиться с политикой отпусков', category: 'document', assignee: 'self', done: false,
    notes: 'https://drive.google.com/file/d/1QA4PAuKSq30n2qh9N9kyctWVxJFV5vlt/view' },
  { id: 'doc-tools',     title: 'Прочитать гайд по подпискам и инструментам', category: 'document', assignee: 'self', done: false },
  // Встречи
  { id: 'meet-maurus',   title: '1-1 с Маурсом',                category: 'meeting',  assignee: 'self', done: false },
  { id: 'meet-gani',     title: 'Welcome call с Гани',           category: 'meeting',  assignee: 'self', done: false },
  // ИП (добавляется только если ip_required = true)
  // { id: 'ip-open',    title: 'Открыть ИП (OnlineBank Halyk)', category: 'document', assignee: 'self', done: false }
  // { id: 'ip-contract',title: 'Добавить контракт в OnlineBank', category: 'document', assignee: 'self', done: false }
]
```
