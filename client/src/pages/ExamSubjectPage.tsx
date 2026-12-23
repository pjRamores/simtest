import { Link, useParams } from 'react-router-dom';
import SEOHead from '@/components/Seo';
import AdSlot from '@/components/AdSlot';
import SubjectIcon from '@/components/SubjectIcon';
import { useAuthStore } from '@/stores/authStore';
import { useExam, useExamPath } from '@/contexts/ExamContext';
import { useExamVisibilityFilter } from '@/stores/publicSettingsStore';
import { resolveSubjectContent } from '@/lib/subjectContent';
import { breadcrumbSchema, courseSchema, DEFAULT_SITE_URL, type ExamSampleQuestion, isExamComingSoon, resolveSampleQuestions } from '@simtest/shared';

const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? DEFAULT_SITE_URL;

/**
 * Generic, exam-scoped subject landing page.
 *
 * Backs `/:examSlug/subjects/:subjectSlug` for every exam by deriving its
 * content from the active exam definition and the matched subject. Gives each
 * subject a dedicated, SEO-friendly URL without per-exam pages.
 */
export default function ExamSubjectPage() {
  const exam = useExam();
  const xp = useExamPath();
  const comingSoon = isExamComingSoon(exam, useExamVisibilityFilter());
  const { subjectSlug = '' } = useParams<{ subjectSlug: string }>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const subject = exam.subjects.find((s) => s.slug === subjectSlug);
  const homePath = `/${exam.slug}`;

  if (!subject) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <SEOHead title={`Subject not found - ${exam.shortName}`} noIndex />
        <p className="text-4xl" aria-hidden>
          </p>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">Subject not found</h1>
          <p className="mt-2 text-gray-600">We couldn't find that subject for the {exam.shortName}.</p>
          <Link to={homePath} className="btn-primary mt-6 inline-block">
            Back to {exam.shortName} home
          </Link>
        </div>
      );
    }

  const path = `/${exam.slug}/subjects/${subject.slug}`;
  // Domain-based exams (certifications) use self-descriptive domain names, so
  // the exam short name is not prefixed to avoid awkward titles like
  // "AWS AI Fundamentals of AI and ML".
  const useDomains = exam.subjectNoun !== null;
  const pageHeading = useDomains ? subject.label : `${exam.shortName} ${subject.label}`;
  const title = `${pageHeading} Review & Practice`;
  const description = subject.description ?? `Practice ${subject.label} for the ${exam.fullExamName} with realistic, timed questions and instant scoring.`;
  const intro =
    subject.description ?? `
    Sharpen your ${subject.label} skills for the ${exam.fullExamName}. Work through realistic, ` +
    `exam-style questions, get instant scoring, and review detailed explanations for every item.`;

  const otherSubjects = exam.subjects.filter((s) => s.slug !== subject.slug);

  const nounSingular = exam.subjectNoun?.singular ?? 'Subject';
  const nounPlural = exam.subjectNoun?.plural ?? 'Subjects';
  // Certification domains follow the official guide's Task Statements +
  // Objectives structure rather than the academic Objectives + Scope shape.
  const domainDetail = useDomains && (subject.tasks?.length ?? 0) > 0;

  const content = resolveSubjectContent(exam, subject);
  const sampleQuestions = resolveSampleQuestions(exam.slug, subject);
  const examLevel = content.level === 'exam';
  const objectivesHeading = examLevel ? `${exam.shortName} exam objectives` : `${subject.label} objectives`;
  return (
    <>
      <SEOHead
        title={title}
        description={description}
        keywords={[`${exam.shortName} ${subject.label}`, `${exam.shortName} reviewer`, `${subject.label} practice test`, `${exam.shortName} ${subject.label} questions`]}
        bareTitle
        structuredData={[
          breadcrumbSchema(
            [
              { name: 'Home', path: homePath },
              { name: exam.shortName, path: homePath },
              { name: subject.label, path },
            ],
            SITE_URL,
          ),
          courseSchema({
            name: title,
            description,
            url: SITE_URL.replace(/\/+$/, '') + path,
          }),
        ]}
      />
      <article className="bg-white">
        <header className="bg-gradient-to-b from-primary-50 via-white to-white">
          <div className="mx-auto max-w-4xl px-4 py-16 sm:py-20">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-gray-500">
              <Link to={homePath} className="hover:text-primary-700">
                Home
              </Link>
              <span aria-hidden></span>
              <span className="text-gray-700">{subject.label}</span>
            </nav>

            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-primary-700">
              <span className="text-primary-600"><SubjectIcon name={subject.label} className="h-7 w-7" /></span>
              <span>
                {exam.shortName} {nounSingular}
              </span>
            </div>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">{pageHeading} Review &amp; Practice</h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-gray-600">{intro}</p>

            <dl className="mt-8 grid max-w-md grid-cols-2 gap-6 text-sm">
              {subject.weightPercentage != null ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-gray-500">Exam weighing</dt>
                  <dd className="mt-1 text-2xl font-bold text-gray-900">{subject.weightPercentage}%</dd>
                </div>
              ) : (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-gray-500">Questions per exam</dt>
                  <dd className="mt-1 text-2xl font-bold text-gray-900">{subject.questions}</dd>
                </div>
              )}
              {subject.timeLimit ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-gray-500">Time limit</dt>
                  <dd className="mt-1 text-2xl font-bold text-gray-900">{subject.timeLimit} min</dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              {comingSoon ? (
                <span className="rounded-lg border border-primary-200 bg-primary-50 px-5 py-3 text-sm font-medium text-primary-700">
                  Practice content for this exam is coming soon.
                </span>
              ) : (
                <>
                  <Link to={xp('/practice')} className="btn-primary text-base !px-6 !py-3">
                    Start Practicing {subject.label} →
                  </Link>
                  {!isAuthenticated && (
                    <Link to="/register" className="btn-secondary text-base !px-6 !py-3">
                      Create free account
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-4xl px-4 py-12">
          <AdSlot slotId="subject_in_content" />

          {domainDetail ? (
            <>
              {subject.tasks && subject.tasks.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-2xl font-bold text-gray-900">Task statements</h2>
                  <p className="mt-2 text-sm text-gray-500">What you should be able to do in this domain, per the official exam guide.</p>
                  <ol className="mt-4 space-y-3">
                    {subject.tasks.map((t, i) => (
                      <li key={t} className="flex gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{i + 1}</span>
                        <span className="text-gray-700">{t}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          ) : (
            <>
              {examLevel && (
                <p className="mt-8 rounded-lg border border-primary-100 bg-primary-50 px-4 py-3 text-sm text-primary-800">
                  These objectives and scope apply to the whole {exam.fullExamName}.
                </p>
              )}

              {content.objectives.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-2xl font-bold text-gray-900">{objectivesHeading}</h2>
                  <ol className="mt-4 space-y-3">
                    {content.objectives.map((o, i) => (
                      <li key={o} className="flex gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{i + 1}</span>
                        <span className="text-gray-700">{o}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}

          {sampleQuestions.length > 0 && <SampleQuestionSection questions={sampleQuestions} subjectLabel={subject.label} />}

          {otherSubjects.length > 0 &&
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-gray-900">
                Other {exam.shortName} {nounPlural.toLowerCase()}
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {otherSubjects.map((s) => (
                  <Link
                    key={s.slug}
                    to={`${homePath}/subjects/${s.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:border-primary-300 hover:text-primary-700"
                  >
                    <span aria-hidden className="text-primary-600"><SubjectIcon name={s.label} className="h-4 w-4" /></span>
                    {s.label}
                  </Link>
                ))}
              </div>
            </section>
          }
        </div>
      </article>
    </>
  );
}

/**
 * "Sample question" preview section for a subject page. Renders one or more
 * representative multiple-choice items; visitors pick an option to reveal the
 * correct answer and explanation.
 */
function SampleQuestionSection({ questions, subjectLabel }: { questions: ExamSampleQuestion[]; subjectLabel: string }) {
  return (
    <section className="mt-8">
      <h2 className="text-2xl font-bold text-gray-900">Sample question{questions.length > 1 ? 's' : ''}</h2>
      <p className="mt-2 text-sm text-gray-500">Get a feel for {subjectLabel} items. The correct answer is highlighted, with a short rationale for each.</p>

      <div className="mt-6 space-y-6">
        {questions.map((q, i) => (
          <SampleQuestionCard key={i} q={q} index={i} total={questions.length} />
        ))}
      </div>
    </section>
  );
}

/** A single sample multiple-choice question with the answer highlighted. */
function SampleQuestionCard({ q, index, total }: { q: ExamSampleQuestion; index: number; total: number }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      {total > 1 && (
        <p className="text-xs font-semibold uppercase tracking-widest text-primary-700">
          Question {index + 1} of {total}
        </p>
      )}
      <p className="mt-1 text-base font-medium text-gray-900">{q.question}</p>

      <ul className="mt-4 space-y-2" role="list">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correctIndex;
          const stateClass = isCorrect ? 'border-green-400 bg-green-50' : 'border-gray-200 bg-white';
          return (
            <li key={i} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${stateClass}`}>
              <span
                aria-hidden
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  isCorrect ? 'border-green-500 text-green-700' : 'border-gray-300 text-gray-500'
                }`}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className={isCorrect ? 'font-medium text-green-900' : 'text-gray-800'}>{opt}</span>
              {isCorrect && (
                <span className="ml-auto flex items-center gap-1 text-xs font-semibold text-green-700">
                  <span aria-hidden>√</span> Correct answer
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 rounded-xl border border-primary-100 bg-primary-50 px-4 py-3 text-sm text-primary-900">
        <p className="font-semibold">Rationale</p>
        <p className="mt-1 text-primary-800">{q.explanation}</p>
      </div>
    </div>
  );
}
