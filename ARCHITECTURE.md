# SimTest Platform – Architecture

> A multi-exam practice platform. **UPCAT** is the reference exam; the same engine powers additional exams (college admission, licensure, civil service, professional certification,
> and more) via a shared **exam registry**. Each exam has its own theme and its own database; a generic hub at `/` lists all exams and each exam has a themed home at `/:examSlug`.

## High-Level Architecture Diagram

```
USERS / BROWSERS
HTTPS

STATIC HOSTING (S3 / Vercel / Netlify)
React SPA (Vite Build Output)
• React Router v6 (client-side routing)
• Zustand (auth + exam state management)
• Tailwind CSS (styling)
• Axios (HTTP client → API layer)

HTTPS (Bearer JWT in headers)

SERVERLESS API LAYER (Vercel/Netlify/AWS Lambda)
/auth/*
register
login
verify
me

/exam/*
start
submit
answer
finish

/results/*
get
review

/stats/*
get
summary

MongoDB Driver / Data API Client

MongoDB Wire Protocol / HTTPS

HTTPS

MONGODB ATLAS
Core DB
(simtest_core):
• users
• subscriptions
• payments
• platform_settings
Per-exam DBs
(simtest_<slug>):
• questions
• exam_sessions
• practice_*
• gamification

EMAIL SERVICE
(Resend / SendGrid /
AWS SES)
• Verification emails
• Password reset emails

## Auth Flow
```
Client
POST /auth/register
{ message: "Check
your email" }
GET /auth/verify?token=
{ message: "Verified" }
POST /auth/login
{ token: "jwt...",
user: {...} }
MongoDB
Insert user
(emailVerified=false)
Send verification
email with token
Update user
(emailVerified=true)
Find user, verify pwd
```
## Exam Flow

```json
```

1. User clicks "Start Exam" on Dashboard
2. Client → POST /exam/start → creates ExamSession in DB, returns sessionId + questions
3. User answers questions one at a time
4. Client → POST /exam/answer → stores answer per question
5. User clicks "Submit" → POST /exam/finish → calculates score, marks session complete
6. Client redirects to /results/:sessionId
7. User can review answers at /review/:sessionId

> Exam, practice, and results routes are scoped to the active exam (`/:examSlug/...`). The exam slug determines which per-exam database (``simtest_<slug>``) the API reads and writes, and which subject set is used for sampling and scoring.

## Key Design Decisions

- **JWT Auth****: Stateless tokens stored in Zustand (memory) + localStorage for persistence. Tokens are sent as `'Authorization: Bearer <token>'` headers.
- **Email Verification**: Required before login is allowed. Verification tokens are time-limited (24h) and single-use.
- **Serverless**: Each API endpoint is a standalone function. No persistent server.
- **MongoDB Atlas**: Managed cloud database. Connection pooling handled by serverless function warm instances.
- **Static SPA**: React app is pre-built and served as static files. All routing is client-side via React Router.
- **Multi-exam by design**: a single typed **exam registry** (``shared/src/exams``) is the source of truth for every exam's identity, subjects, scoring config, theme, branding, and home content. Both the client and the API import it.
- **Per-exam databases**: exam content and attempts are physically isolated in a database per exam (``simtest_<slug>``); cross-exam data lives in a shared core database (``simtest_core``). A single MongoClient serves all of them.
- **Runtime theming**: each exam's palette is written to CSS custom properties on the document root, so Tailwind utilities re-theme instantly per exam.

## Multi-Exam Platform

### Exam registry (``shared/src/exams``)

Every exam is described by one `ExamDefinition` (``types.ts``): `slug`, `dbName`, `category`, subjects, `examConfig` (distribution, difficulty mix, time limit, passing %), `theme` (color palette), `branding`, `home` (hero/FAQ), and `seo`. The registry (`index.ts`) exposes `getExam(slug)`, `listExams()`, `listExamsByCategory()`, `getExamSubjects(slug)`, `getExamDbName(slug)`, and `DEFAULT_EXAM_SLUG` (`"upcat"`).

UPCAT (``upcat.ts``) is the fully-implemented reference exam. Eight themed stubs ship one per remaining category: PSHS-NCE, NMAT, LET, CSC, NAPOLCOM, AWS Cloud Practitioner, TESDA Bookkeeping NC III, and JLPT.

### Categories

Nine Philippine-focused `ExamCategory` values: college admission, secondary & scholarship admission, graduate & postgraduate admission, licensure, civil service, government & uniformed services entrance, professional certification, TESDA skills certification, and language proficiency. The hub at `/` groups exams by category.

### Databases (core vs per-exam)

- **`simtest_core`** holds: users & auth, subscriptions & payments, platform settings, SEO, announcements, support, data requests, audit/security.
- **`simtest_<slug>`** holds: questions & versions/media/flags, passages, question sets & assignments, exam sessions, practice cards/sessions, study-plan data, gamification & leaderboards, blog & help content.

`api/src/db.ts` exposes `getCoreDb()` and `getExamDb(slug)`, both backed by one cached `MongoClient` with per-database-name caching.

### Theming & routing

- `client/src/contexts/ExamContext.tsx` → `'ExamProvider'` applies the active exam's palette to `--color-primary-*` / `--color-secondary-*` CSS variables.
- `/` → `HubLandingPage` (all exams, grouped by category).
- `/:examSlug` → `ExamLayout` (validates slug, applies theme) → `'ExamLandingPage'`. Unknown slugs render the 404 page.