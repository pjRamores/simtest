# Future Feature Improvements

This backlog records learning-focused opportunities identified during the project review. Psychometric Item Analysis is implemented separately; the features below are intentionally deferred and have no implementation code in the current change.

## Prioritization

| Priority | Feature | Primary outcome | Key dependency |
| :--- | :--- | :--- | :--- |
| 1 | Next Best Action | Faster selection of effective study work | Recommendation rules and event tracking |
| 2 | Personal Question Notebook | Better reflection and retrieval | Practice-card metadata and private notes |
| 3 | Actionable Post-Exam Recovery | Convert assessment into remediation | Recommendations and targeted drills |
| 4 | Topic-Level Custom Drills | More precise deliberate practice | Filterable question/card selection |
| 5 | Confidence and Error Classification | Improve learner calibration | Optional confidence capture |
| 6 | Universal Readiness Brief | Explain preparation gaps | Stable cross-feature evidence model |
| 7 | Learning-Outcome Experimentation | Validate actual learning impact | Consistent intervention events |

## 1. Next Best Action

### Learner problem

The dashboard exposes mock exams, due cards, study-plan work, and statistics independently. Learners must decide which action is most useful without a unified recommendation.

### Proposed behavior

Provide one explainable study recommendation selected in deterministic priority order, such as resuming an exam, completing today's study-plan session, clearing due reviews, drilling a weak topic, or taking a fresh mock exam. Include the reason, estimated duration, and direct destination.

### Systems to reuse

- Exam session status and history
- Practice deck due counts
- Weak-area statistics
- Active study-plan schedule
- Existing feature gates and admin analytics

### Likely modules

- `client/src/pages/DashboardPage.tsx`
- `api/functions/exam/sessions.ts`
- `api/functions/stats/weak-areas.ts`
- `api/functions/study-plan/plans.ts`
- `shared/src/types.ts`

### Dependencies

Define recommendation precedence and event names before building the UI. Keep recommendation logic server-side so every client uses the same decision.

### Success criteria

- Recommendation start rate
- Recommendation completion rate
- Reduction in time from dashboard load to study activity
- Improvement in seven-day study completion and retention

### Risks

A recommendation can become repetitive or optimize engagement rather than learning. Every recommendation should expose its reason and allow access to alternative modes.

## 2. Personal Question Notebook

### Learner problem

Learners cannot intentionally save an important question or attach their own explanation, even though the practice-card model already supports manually sourced cards.

### Proposed behavior

Allow save/unsave from review and graded practice, optional private notes, and notebook filters for subject, subtopic, source, and card status. Saved questions should remain compatible with spaced repetition.

### Systems to reuse

- `practice_cards` and the existing `manual` source
- Practice deck browser and filters
- Review and graded-practice question rendering
- Account data export and deletion flows

### Likely modules

- `client/src/pages/ReviewPage.tsx`
- `client/src/pages/PracticeStatsPage.tsx`
- `api/src/practice.ts`
- `api/functions/practice/cards.ts`
- `api/src/dataRequests.ts`

### Dependencies

Define note ownership, length limits, sanitization, and save/unsave idempotency. Treat notes as private user data.

### Success criteria

- Saved-question rate after review
- Notebook revisit rate
- Percentage of saved questions reviewed again
- Accuracy improvement on saved questions

### Risks

A second question collection would duplicate practice state. Extend practice cards instead, and ensure deleted or revised questions remain understandable.

## 3. Actionable Post-Exam Recovery

### Learner problem

Exam results summarize performance but end with generic review and retake actions. They do not prescribe a focused recovery sequence.
### Proposed behavior

After submission, recommend a short sequence: review the highest-value errors, launch a drill for the weakest subtopic, and schedule reassessment after an appropriate interval.

### Systems to reuse

- Results and review pages
- Weak-area statistics
- Spaced-repetition card creation
- Study-plan scheduling
- Next Best Action recommendations

### Likely modules

- `client/src/pages/ResultsPage.tsx`
- `client/src/pages/ReviewPage.tsx`
- `api/functions/exam/submit.ts`
- `api/functions/stats/weak-areas.ts`

### Dependencies

Next Best Action and topic-level drill links should exist first. Recommendations must handle small samples and exams without populated subtopics.

### Success criteria

- Post-exam review start and completion rates
- Targeted-drill completion after an exam
- Time to reassessment
- Score improvement on reassessment

### Risks

Immediate retesting can measure memory rather than learning. Recommended reassessment timing should respect spaced-repetition intervals.

## 4. Topic-Level Custom Drills

### Learner problem

Weak-area statistics identify subtopics, but weak-area practice currently selects at subject level. The diagnosis is more precise than the intervention.

### Proposed behavior

Support structured filters for subtopic, difficulty, card status, source, and previous mistakes. Show estimated availability before starting and provide one-click launches from weak-area and result views.

### Systems to reuse

- Practice session selection
- Question registry and published pool
- Practice cards
- Weak-area statistics
- Existing subscription limits

### Likely modules

- `client/src/pages/PracticePage.tsx`
- `api/src/practice.ts`
- `api/functions/practice/start.ts`
- `shared/src/types.ts`

### Dependencies

Validate all filters against the active exam and maintain fair new-card pacing. Define behavior when a filter produces too few questions.

### Success criteria

- Targeted-session start and completion rates
- Coverage of identified weak subtopics
- Accuracy change by drilled subtopic
- Reduction in repeated weak-area findings

### Risks

Overly narrow filters can encourage memorization or empty sessions. Availability previews and minimum pool guidance should prevent dead ends.

## 5. Confidence and Error Classification

### Learner problem

Correctness alone cannot distinguish a misconception from a guess. Confidently wrong answers are particularly important but currently indistinguishable.

### Proposed behavior

Optionally capture confidence before answer submission. Combine confidence, correctness, and time to classify confidently wrong, unsure but correct, conceptual error, pacing error, and unanswered outcomes. Prioritize confidently wrong items in recovery work.

### Systems to reuse

- Exam and practice answer payloads
- Offline answer synchronization
- Results and review pages
- Practice-card priorities
- Statistics charts

### Likely modules

- `client/src/stores/examStore.ts`
- `client/src/libsyncQueue.ts`
- `api/functions/exam/answer.ts`
- `api/functions/exam/answer-bulk.ts`
- `api/functions/practice/answer.ts`

### Dependencies

Confidence must remain optional and backward compatible. Define a simple scale and calibration metric before introducing error labels.
### Success criteria

- Confidence response rate
- Reduction in confidently wrong responses over time
- Improvement in calibration error
- Better retention after confidence-prioritized review

### Risks

Extra interaction can slow timed exams or alter authentic simulation. Confidence capture may be better suited to practice and post-answer reflection than strict exam mode.

## 6. Universal Readiness Brief

### Learner problem

Readiness estimates are concentrated in study-plan analytics, leaving learners without an active plan with fragmented evidence and no explanation of preparation gaps.

### Proposed behavior

Provide an explainable readiness brief based on recent mock scores, subtopic coverage, spaced-repetition retention, recency, and eventually confidence calibration. Show sample strength and link every limiting factor to a corrective action.

### Systems to reuse

- Exam statistics
- Practice retention metrics
- Study-plan readiness calculations
- Next Best Action
- Topic-level drills

### Likely modules

- `client/src/pages/DashboardPage.tsx`
- `client/src/pages/StatsPage.tsx`
- `api/src/statsHelpers.ts`
- `api/src/studyPlan.ts`

### Dependencies

Establish transparent weighting, minimum samples, and stale-data behavior. Do not describe the result as a real-exam pass probability without validated outcome data.

### Success criteria

- Readiness-factor action rate
- Coverage growth across tested subtopics
- Correlation with subsequent mock performance
- Reduction in unexplained readiness changes

### Risks

A single score can imply false precision and cause anxiety. Use ranges, evidence labels, and clear factors instead of an opaque percentage alone.

## 7. Learning-Outcome Experimentation

### Learner problem

Feature usage does not prove learning value. The platform needs a consistent way to test whether interventions improve retention and later performance.

### Proposed behavior

Define intervention events and staged experiments for recommendations, notebook use, targeted drills, confidence calibration, and recovery sequences. Compare subsequent retention and mock performance only when cohorts and samples are sufficient.

### Systems to reuse

- Admin analytics
- Feature gating
- Activity and usage events
- Existing exam and practice outcomes

### Likely modules

- `api/src/activityLog.ts`
- `api/src/subscription.ts`
- `client/src/pages/admin/AdminAnalyticsPage.tsx`
- New server-side experiment assignment and analysis modules

### Dependencies

Create a privacy review, event dictionary, eligibility rules, guardrail metrics, and minimum sample policy before running experiments.

### Success criteria

- Measurable retention or later-score lift
- Stable guardrail metrics for completion and abandonment
- Reproducible experiment assignment and analysis
- Documented decisions for shipped and rejected interventions

### Risks

Selection bias and repeated testing can produce misleading gains. Prefer randomized staged rollouts where appropriate, report uncertainty, and avoid learner-facing ranking changes based on experimental data.

## Deferred Scope Principles

- Optimize demonstrated learning outcomes before social engagement or catalog growth.
- Prefer existing data models and workflows over parallel systems.
- Keep recommendations and readiness explainable.
- Treat learner notes, confidence, and behavioral events as private user data.
- Require content-validation controls before introducing generated explanations or questions.