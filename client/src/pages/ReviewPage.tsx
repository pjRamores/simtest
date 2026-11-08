import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient from '@/lib/api';
import Spinner from '@/components/Spinner';
import FlagQuestionModal from '@/components/FlagQuestionModal';
import { API_ROUTES, isAnswerProvided, type SubjectArea } from '@simtest/shared';
import { useExam } from '@/contexts/ExamContext';
import { useResolvedExamTemplateId } from '@/stores/publicSettingsStore';
import { type ReviewQ, type StatusFilter } from './review/ReviewLayout';
import { getReviewLayout } from './review/registry';

export default function ReviewPage() {
    const { sessionId } = useParams<{ sessionId: string }>();
    const exam = useExam();
    const templateId = useResolvedExamTemplateId(exam.slug, exam.category);
    const isCertification = templateId.startsWith('certification');
    const [questions, setQuestions] = useState<ReviewQ[]>();

    const [loading, setLoading] = useState(true);
    const [error, setErr] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [activeIndex, setActiveIndex] = useState(0);
    // Global toggles: apply show/hide of explanation and passage to all questions.
    const [showExplanation, setShowExplanation] = useState(true);
    const [showPassage, setShowPassage] = useState(false);
    const [jumpSubject, setJumpSubject] = useState<SubjectArea | null>(null);
    const [flaggedQuestionIds, setFlaggedQuestionIds] = useState<Set<string>>(new Set());
    const [reportedQuestionIds, setReportedQuestionIds] = useState<Set<string>>(() => {
        if (!sessionId) return new Set();
        try {
            const stored = localStorage.getItem(`upcat.reported_questions.${sessionId}`);
            return stored ? new Set(JSON.parse(stored)) : new Set();
        } catch {
            return new Set();
        }
    });

    const [reportingId, setReportingId] = useState<string | null>(null);
    // Persist reported question IDs to localStorage
    useEffect(() => {
        if (!sessionId || reportedQuestionIds.size === 0) return;
        try {
            localStorage.setItem(`upcat.reported_questions.${sessionId}`, JSON.stringify(Array.from(reportedQuestionIds)));
        } catch {
            // Silently fail if storage is unavailable
        }
    }, [reportedQuestionIds, sessionId]);

    useEffect(() => {
        if (!sessionId) return;
        let cancelled = false;
        
        const fetchQuestions = async () => {
            try {
                const { data } = await apiClient.get(API_ROUTES.EXAM.REVIEW(sessionId));
                if (cancelled) return;
                const loadedQuestions = (data.data.questions ?? []) as ReviewQ[];

                // Merge locally reported questions with API data
                const mergedQuestions = loadedQuestions.map((q) => (reportedQuestionIds.has(q._id) ? {...q, isReported: true} : q));

                setQuestions(mergedQuestions);
                setFlaggedQuestionIds(new Set(mergedQuestions.filter((q) => q.isFlagged).map((q) => q._id)));
                // Keep reportedQuestionIds as is (already set from localStorage)
            } catch (e) {
                const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error || 'Could not load review';
                setErr(msg);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        
        fetchQuestions();
        
        return () => {
            cancelled = true;
        };
    }, [sessionId, reportedQuestionIds]);

    // Subjects available given the current status filter (for the subject selector).
    const availableSubjects = useMemo(() => {
        const subjectSet = new Set(
            questions?.filter((q) => {
                if (statusFilter === 'correct' && !q.isCorrect) return false;
                if (statusFilter === 'incorrect' && (q.isCorrect || !isAnswerProvided(q.userAnswer))) return false;
                if (statusFilter === 'unanswered' && isAnswerProvided(q.userAnswer)) return false;
                return true;
            })
            .map((q) => q.subjectArea) ?? []
        );
        return exam.subjects.map((s) => s.key).filter((s) => subjectSet.has(s));
    }, [questions, statusFilter, exam]);

    const filtered = useMemo(() => {
        return questions?.filter((q) => {
            if (jumpSubject && q.subjectArea !== jumpSubject) return false;
            if (statusFilter === 'correct' && !q.isCorrect) return false;
            if (statusFilter === 'incorrect' && (q.isCorrect || !isAnswerProvided(q.userAnswer))) return false;
            if (statusFilter === 'unanswered' && isAnswerProvided(q.userAnswer)) return false;
            return true;
        }) ?? [];
    }, [questions, jumpSubject, statusFilter]);

    // Per-subject 1-based numbering: each subject restarts at 1 (ordered by orderIndex).
    const subjectNumberById = useMemo(() => {
        const counters = new Map<SubjectArea, number>();
        const map = new Map<string, number>();
        for (const q of [...(questions ?? [])].sort((a, b) => a.orderIndex - b.orderIndex)) {
            const next = (counters.get(q.subjectArea) ?? 0) + 1;
            counters.set(q.subjectArea, next);
            map.set(q._id, next);
        }
        return map;
    }, [questions]);

    // Reset to first question when subject or status filter changes.
    useEffect(() => {
        setActiveIndex(0);
    }, [jumpSubject, statusFilter]);
    
    // Sync jumpSubject to first available subject when availableSubjects changes.
    useEffect(() => {
      // Certification review shows all questions (no per-subject filtering).
      if (isCertification) {
        setJumpSubject(null);
        return;
      }
      setJumpSubject((prev) => {
        if (prev && availableSubjects.includes(prev)) return prev;
        return availableSubjects[0] ?? null;
      });
    }, [availableSubjects, isCertification]);

    const activeQuestion = filtered[activeIndex] ?? null;

    if (loading)
      return (
        <div className="py-20 flex justify-center">
          <Spinner />
        </div>
      );
    if (error) {
      return (
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <p className="text-amber-600">{error}</p>
          <Link to="/dashboard" className="btn-secondary mt-4 inline-block">
            Back to Dashboard
          </Link>
        </div>
      );
    }

    const summary = {
      correct: questions?.filter((q) => q.isCorrect).length ?? 0,
      incorrect: questions?.filter((q) => !q.isCorrect && isAnswerProvided(q.userAnswer)).length ?? 0,
      unanswered: questions?.filter((q) => !isAnswerProvided(q.userAnswer)).length ?? 0,
    };

    const Layout = getReviewLayout(templateId);

    return (
      <>
        <Layout
          sessionId={sessionId}
          summary={summary}
          filtered={filtered}
          activeQuestion={activeQuestion}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          availableSubjects={availableSubjects}
          jumpSubject={jumpSubject}
          setJumpSubject={setJumpSubject}
          subjectNumberById={subjectNumberById}
          flaggedQuestionIds={flaggedQuestionIds}
          reportedQuestionIds={reportedQuestionIds}
          onReport={setReportingId}
          showExplanation={showExplanation}
          setShowExplanation={setShowExplanation}
          showPassage={showPassage}
          setShowPassage={setShowPassage}
        />

        <FlagQuestionModal
          isOpen={reportingId !== null}
          questionId={reportingId}
          onSubmitted={(questionId) => {
            setReportedQuestionIds((prev) => {
              const next = new Set(prev);
              next.add(questionId);
              return next;
            });
            // Update the questions array to persist the reported status
            setQuestions((prev) => prev?.map((q) => (q._id === questionId ? { ...q, isReported: true } : q)) ?? []);
          }}
          onClose={() => setReportingId(null)}
        />
      </>
    );
}
