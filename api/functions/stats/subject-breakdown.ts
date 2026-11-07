import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { extractToken } from '../../src/auth.js';
import { getExamDbForRequest, getExamSlug } from '../../src/examRequest.js';
import { loadCompletedSessions, loadQuestionMeta } from '../../src/statsHelpers.js';
import { getExamSubjectKeys } from '@simtest/shared';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const payload = extractToken(req);
  if (!payload) return res.status(401).json({ success: false, error: 'Unauthorized' });

  const db = await getExamDbForRequest(req);
  const subjectKeys = getExamSubjectKeys(getExamSlug(req));
  const sessions = await loadCompletedSessions(db, new ObjectId(payload.userId));

  const allIds: ObjectId[] = [];
  for (const s of sessions) for (const q of s.questions) allIds.push(q.questionId);
  const meta = await loadQuestionMeta(db, allIds);

  const empty = () => ({
    totalQuestions: 0,
    correct: 0,
    accuracy: 0,
    totalTimeSec: 0,
    timedAnswered: 0,
    averageTimePerQuestion: 0,
    /** Last-5-exams accuracy timeline (oldest → newest). */
    trend: [] as { sessionId: string; date: string; accuracy: number }[],
  });

  const stats: Record<string, ReturnType<typeof empty>> = {};
  for (const key of subjectKeys) stats[key] = empty();

  // Per-session per-subject for the trend
  const sessionSubject: Map<string, Record<string, { correct: number; total: number }>> = new Map();

  for (const s of sessions) {
    const perSubject: Record<string, { correct: number; total: number }> = {};
    for (const key of subjectKeys) perSubject[key] = { correct: 0, total: 0 };
    for (const q of s.questions) {
      const m = meta.get(q.questionId.toString());
      if (!m) continue;
      const subj = m.subjectArea;
      let agg = stats[subj];
      if (!agg) {
        // Subject not in the exam's declared list (e.g. legacy data) -
        // track it dynamically so nothing is dropped or crashes.
        agg = empty();
        stats[subj] = agg;
      }
      let ps = perSubject[subj];
      if (!ps) {
        ps = { correct: 0, total: 0 };
        perSubject[subj] = ps;
      }
      agg.totalQuestions++;
      ps.total++;
      if (q.isCorrect) {
        agg.correct++;
        ps.correct++;
      }
      if (typeof q.timeSpent === 'number') {
        agg.totalTimeSec += q.timeSpent;
        agg.timedAnswered++;
      }
    }
    sessionSubject.set(s._id.toString(), perSubject);
  }

  // Build last-5-exams trend per subject (chronological)
  const orderedSessions = [...sessions].reverse(); // oldest first
  for (const subject of Object.keys(stats)) {
    const points: { sessionId: string; date: string; accuracy: number }[] = [];
    for (const s of orderedSessions) {
      const ps = sessionSubject.get(s._id.toString());
      if (!ps || ps[subject].total === 0) continue;
      points.push({
        sessionId: s._id.toString(),
        date: (s.completedAt as Date).toISOString(),
        accuracy: Math.round((ps[subject].correct / ps[subject].total) * 100),
      });
    }
    stats[subject].trend = points.slice(-5);
  }

  // Finalise + sort weakest first
  const result = Object.keys(stats)
    .map((subject) => {
      const s = stats[subject];
      return {
        subjectArea: subject,
        totalQuestions: s.totalQuestions,
        correct: s.correct,
        accuracy: s.totalQuestions === 0 ? 0 : Math.round((s.correct / s.totalQuestions) * 100),
        averageTimePerQuestion: s.timedAnswered === 0 ? 0 : Math.round(s.totalTimeSec / s.timedAnswered),
        trend: s.trend,
      };
    })
    .sort((a, b) => {
      // Subjects with 0 attempts go to bottom; otherwise weakest accuracy first
      if (a.totalQuestions === 0 && b.totalQuestions > 0) return 1;
      if (b.totalQuestions === 0 && a.totalQuestions > 0) return -1;
      return a.accuracy - b.accuracy;
    });

  return res.status(200).json({ success: true, data: result });
}
