/* eslint-disable */
/**
 * k6 end-to-end load test for the exam flow.
 *
 * Flow per iteration (unique volume user):
 *   login → start mock exam → fetch all questions → answer all (bulk) → submit
 *   → review → navigate (client-side) → view stats → logout (drop token)
 *
 * Prereqs:
 *   1) Seed content + activate sets, then: node ../loadtest/gen-exam-slugs.mjs
 *   2) Seed users: node scripts/seed-volume-users.mjs --count 50000 --premium
 *
 * Run (smoke):
 *   k6 run -e BASE_URL=http://localhost:3001/api -e EXAM_SLUG=aws-ai-practitioner \
 *           -e VUS=5 -e DURATION=30s loadtest/k6/exam-flow.js
 * Run (random exam, full):
 *   k6 run -e BASE_URL=http://localhost:3001/api -e EXAM_SLUG=random \
 *           -e COUNT=50000 -e VUS=200 -e DURATION=10m loadtest/k6/exam-flow.js
 *
 * Env:
 *   BASE_URL   API base incl. /api (default http://localhost:3001/api)
 *   EXAM_SLUG  specific slug, or "random" (default) to pick per iteration
 *   EXAM_SLUGS optional comma list overriding data/exam-slugs.json for random mode
 *   PREFIX/DOMAIN/PAD/COUNT/PW  volume-user parameters (must match the seeder)
 *   VUS/DURATION  load shape; THINK optional per-step sleep seconds (default 0)
 */
import http from 'k6/http';
import { check, group, sleep, fail } from 'k6';
import { Trend, Rate } from 'k6/metrics';
import exec from 'k6/execution';

// --- Config ----------------------------------------------------------
const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3001/api').replace(/\/$/, '');
const EXAM_SLUG = __ENV.EXAM_SLUG || 'random';
const PREFIX = __ENV.PREFIX || 'test_';
const DOMAIN = __ENV.DOMAIN || 'simtest.uk';
const PAD = Number(__ENV.PAD || 5);
const COUNT = Number(__ENV.COUNT || 50000);
const PW = __ENV.PW || 'VolumeTest#1';
const THINK = Number(__ENV.THINK || 0);
const PAGE_LIMIT = Number(__ENV.PAGE_LIMIT || 50);

const VUS = Number(__ENV.VUS || 10);
const DURATION = __ENV.DURATION || 'lm';

// Slug pool for random mode: env override, else the generated file.
let SLUG_POOL = [];
if (EXAM_SLUG === 'random') {
  SLUG_POOL = __ENV.EXAM_SLUGS
    ? __ENV.EXAM_SLUGS.split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    : JSON.parse(open('../data/exam-slugs.json'));
  if (!SLUG_POOL.length) fail('No exam slugs available. Run gen-exam-slugs.mjs or pass -e EXAM_SLUGS.');
}

// --- Metrics ----------------------------------------------------------
const tLogin = new Trend('step_login', true);
const tStart = new Trend('step_start', true);
const tQuestions = new Trend('step_questions', true);
const tAnswer = new Trend('step_answer', true);
const tSubmit = new Trend('step_submit', true);
const tReview = new Trend('step_review', true);
const tStats = new Trend('step_stats', true);
const flowOk = new Rate('flow_completed');

export const options = {
  scenarios: {
    exam_flow: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: VUS },
        { duration: DURATION, target: VUS },
        { duration: '30s', target: 0 },
      ],
    },
    thresholds: {
      http_req_failed: ['rate<0.01]'],
      http_req_duration: ['p(95)<2000]'],
      checks: ['rate>0.99]'],
      flow_completed: ['rate>0.99]'],
    },
  };
}

// --- Helpers ----------------------------------------------------------
function pickSlug() {
  return EXAM_SLUG === 'random' ? SLUG_POOL[Math.floor(Math.random() * SLUG_POOL.length)] : EXAM_SLUG;
}

function userFor(iter) {
  const idx = (iter % COUNT) + 1;
  return {
    email: `${PREFIX}${String(idx).padStart(PAD, '0')}@${DOMAIN}`.toLowerCase(),
    password: PW,
  };
}

function headers(slug, token) {
  const h = { 'Content-Type': 'application/json', 'X-Exam-Slug': slug };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}
/**
 * Build a type-valid answer for a question. */
function buildAnswer(q) {
  const labels = (q.choices || []).map((c) => c.label).filter(Boolean);
  switch (q.type) {
    case 'multiple_response':
      return labels.length ? [labels[0]] : [];

    case 'ordering':
      return labels;

    case 'matching': {
      const m = [];
      for (const p of q.matchPrompts || []) m[p.key] = labels[0] || '';
      return m;
    }
    default: // multiple_choice, passage_based
      return labels.length ? labels[Math.floor(Math.random() * labels.length)] : 'A';
  }
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
// --- Scenario -------------------------------------------
export default function () {
  const slug = pickSlug();
  const { email, password } = userFor(exec.scenario.iterationInTest);
  let ok = true;
  const think = () => THINK > 0 && sleep(THINK);

  // 1) Login
  let token = null;
  group('login', () => {
    const res = http.post(`${BASE_URL}/auth/login`, JSON.stringify({ email, password }), {
      headers: headers(slug),
    });
    tLogin.add(res.timings.duration);
    ok = check(res, { 'login 200': (r) => r.status === 200 }) && ok;
    token = res.json('data.token');
    if (!token) ok = false;
  });
  if (!token) return flowOk.add(false);
  think();

  // 2) Start mock exam
  let sessionId = null;
  let totalQuestions = 0;
  group('start', () => {
    const res = http.post(`${BASE_URL}/exam/start`, JSON.stringify({}), { headers: headers(slug, token) });
    tStart.add(res.timings.duration);
    // 409 = user already has an in-progress session (shouldn't happen with unique users).
    ok = check(res, { 'start 201': (r) => r.status === 201 }) && ok;
    sessionId = res.json('data.sessionId');
    totalQuestions = Number(res.json('data.totalQuestions') || 0);
  });
  if (!sessionId) return flowOk.add(false);
  think();

  // 3) Fetch all questions (paginated)
  const questions = [];
  group('questions', () => {
    let page = 1;
    let totalPages = 1;
    do {
      const res = http.get(`${BASE_URL}/exam/${sessionId}/questions?page=${page}&limit=${PAGE_LIMIT}`, { headers: headers(slug, token) });
      tQuestions.add(res.timings.duration);
      const pageOk = check(res, { 'questions 200': (r) => r.status === 200 });
      ok = pageOk && ok;
      if (!pageOk) break;
      const data = res.json('data') || {};
      for (const q of data.questions || []) questions.push(q);
      totalPages = Number(data.totalPages || 1);
      page += 1;
    } while (page <= totalPages);
    check(null, { 'got questions': () => questions.length > 0 }) || (ok = false);
  });
  if (questions.length === 0) return flowOk.add(false);
  think();

  // 4) Answer all questions (bulk, <=500 per request)
  group('answer', () => {
    const answers = questions.map((q) => ({
      questionId: q._id,
      answer: buildAnswer(q),
      timeSpent: 5,
    }));
    for (const batch of chunk(answers, 500)) {
      const res = http.post(`${BASE_URL}/exam/${sessionId}/answer-bulk`, JSON.stringify({ answers: batch }), { headers: headers(slug, token) });
      tAnswer.add(res.timings.duration);
      ok = check(res, { 'answer 200': (r) => r.status === 200 }) && ok;
    }
  });
  think();

  // 5) Submit
  group('submit', () => {
    const res = http.post(`${BASE_URL}/exam/${sessionId}/submit`, JSON.stringify({}), { headers: headers(slug, token) });
    tSubmit.add(res.timings.duration);
    ok = check(res, { 'submit 200': (r) => r.status === 200 }) && ok;
  });
  think();

  // 6) Review + client-side navigation over the returned questions
  group('review', () => {
    const res = http.get(`${BASE_URL}/exam/${sessionId}/review`, { headers: headers(slug, token) });
    tReview.add(res.timings.duration);
    ok = check(res, { 'review 200': (r) => r.status === 200 }) && ok;
    const reviewQuestions = res.json('data.questions') || [];
    // "Navigate all questions" is client-side; touch each with optional think-time.
    for (let i = 0; i < reviewQuestions.length; i++) {
      if (THINK > 0) sleep(THINK / Math.max(1, reviewQuestions.length));
    }
  });
  think();

  // 7) View stats
  group('stats', () => {
    const res = http.get(`${BASE_URL}/stats/overview`, { headers: headers(slug, token) });
    tStats.add(res.timings.duration);
    ok = check(res, { 'stats 200': (r) => r.status === 200 }) && ok;
  });

  // 8) Logout - no server endpoint; drop the token client-side.
  token = null;

  flowOk.add(ok);
}
