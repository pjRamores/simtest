# Study Plan

A personalized, day-by-day curriculum that prepares a learner for their exam by a target date, then adapts as they progress.

- **Engine:** `[`api/src/studyPlan.ts`](../api/src/studyPlan.ts)
- **HTTP endpoints:** `[`api/functions/study-plan/`]((../api/functions/study-plan/) (`plans.ts`, `diagnostic.ts`, `assessments.ts`, `admin.ts`)
- **Types & routes:** `[`shared/src/studyPlan.ts`]((../shared/src/studyPlan.ts)
- **UI:** `[client/src/pages/StudyPlan*.tsx`, [`client/src/lib/studyPlanApi.ts`](../client/src/lib/studyPlanApi.ts)

## Data model (nested hierarchy)

A plan is a tree — each level unlocks the next:

``mermaid
graph TD
  Plan[StudyPlan] --> Phase[Phases]
  Phase --> Module[Modules • one object/subtopic]
  Module --> Session[Sessions • one per study day]
  Module --> Assess[Gating Assessment]
  Session --> Activity[Activities: lesson / review / practice / flashcards / assessment]
``

## 1. Inputs: diagnostic + parameters

- **Parameters** (`StudyPlanSetupPage.tsx` → `normalizeStudyPlanParameters`): target exam date, hours/day (0.5-8), which weekdays, priority/excluded subjects, learning style, difficulty preference, optional break days.
- **Diagnostic** (`StudyPlanDiagnosticPage.tsx`, `diagnostic.ts`): optional. Produces a per-subject **score → level** (`determineLevel`: ≤40 beginner, ≤70 intermediate, else advanced) plus weak/strong subtopic. Source can be a real diagnostic test, historical performance, a self-assessment, or `none`.

## 2. Generation algorithm (`generatePersonalizedStudyPlan`)

1. **`calculateStudyDays`** — walks the calendar from start → target date, keeping only the chosen weekdays and dropping periodic break days → a concrete list of study dates.
2. **`assessSubjectNeeds`** — weights each subject so weaker/priority subjects get more time. Weight is normalized into a ``timeAllocation`` fraction:
   ```text
   `w_subject = (100 - diagnosticScore) + priorityBoost`
   ```

3. **`buildModuleSequence`** — takes an admin **`template's`** phases/modules, drops excluded subjects, attaches a **`gating assessment`** to each module, then **`interleaves`** modules across subjects by priority. Module 1 is ``active``; the rest are ``locked`` in a prerequisite chain.
4. **`allocateModuleDays`** — distributes the study days across modules, weighted by difficulty × level × subject allocation, clamped to the template's min/max module days.
5. **`assignLessonsToActivities`** / ``buildSession``**`` — turns each allocated day into a **`Session`** of activities (lesson, review, practice, flashcards; the module's last day gets the **`assessment`**), pulling from published ``study_lessons```` matching the subject/subtopic.
6. **`organizeIntoPhases`** — assigns sequential day numbers, totals days/hours, activates phase 1.
7. Saves to the ``study_plans```` collection with ```status: active``.

## 3. The daily loop

- **`pickTodaySession`** **(TODAY endpoint)** returns today's session, or the next available one (flagged as a rest day). Shown on `StudyPlanHubPage.tsx` / run in `StudyPlanSessionPage.tsx`.
- **`Activity start`** → `in_progress`; lessons return content, practice/assessment spawn their own sessions.
- **`Activity complete`** (`plans.ts`) → records score/time, awards **XP** **(lesson 15, practice 20, assessment 75 first-try pass / 50 on retry / 5 otherwise), and updates the **`daily streak`**. When every activity in a session is done, the session is ``completed`` and the next locked session in the module unlocks.

## 4. Gating & unlocking

Each module ends with a **`gating assessment`** (`assessments.ts`) with a ``passThreshold`` and ``maxAttempts``:

- **Pass** → module ``completed``, assessment ``passed``, and the **`next module unlocks``** (becomes active, its first session + assessment become available).
- **Fail** → assessment ``failed``'; retry until ``maxAttempts```.

## 5. Adaptation (`applyAdaptation`)

Triggered after assessments (or the ADAPT endpoint), based on `averageAssessmentScore`:

- **≥ 90** → shortens upcoming locked modules by a day (accelerate).
- **< 60** → inserts a remedial day into the active module.

Each change is logged in ``adaptations[]``.

## 6. Progress & schedule tracking

- **recalculatePlanProgress** **— completed days/modules/assessments, overall % (`completedDays / totalDays`), per-subject average score & level, streak, total time.
- **computeSchedule** **— next session, and **on-track / daysAhead**** by comparing sessions completed vs. those planned by today. Surfaced on `StudyPlanAnalyticsPage.tsx` and `StudyPlanCalendarPage.tsx`.

## 7. Lifecycle & admin

- Learners can **`pause / resume / reschedule / abandon`** a plan (one active plan at a time via ``getActivePlan``).
- Admins manage **`templates`** (phase/module structure, ``adaptationRules```` min/max module days, assessment configs) and the **`lesson library`** via ``admin.ts`` and the ``AdminStudyPlan```` pages`.

## In short

Parameters + diagnostic → a weighted, template-driven curriculum broken into phases → modules → daily sessions of activities, where passing each module's gating assessment unlocks the next, XP/streaks reward daily work, and the plan auto-adjusts pace based on assessment performance.