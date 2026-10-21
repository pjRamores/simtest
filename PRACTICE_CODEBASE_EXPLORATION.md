## Practice Codebase Exploration Summary

## Overview

This document provides a comprehensive mapping of the practice-related codebase, including API endpoints, data structures, and key functions for identifying and handling empty decks.

---

## 1. CLIENT-SIDE FILES

### Core Practice Files

- **[client/src/lib/practiceApi.ts]** (client/src/lib/practiceApi.ts) ** - Main API wrapper
  - Exports `practiceApi` object with methods for:
    - `start(payload)` - POST `/api/practice/start`
    - `answer(sessionId, cardId, userAnswer, timeSpentSeconds)` - POST `/api/practice/{sessionId}/answer`
    - `rate(sessionId, cardId, rating)` - POST `/api/practice/{sessionId}/rate`
    - `complete(sessionId)` - POST `/api/practice/{sessionId}/complete`
    - `stats()` - GET `/api/practice/stats`
    - `cards(opts)` - GET `/api/practice/cards` (paginated list with filters)
- Unwraps server responses to extract `data.data` payload

- **[client/src/pages/PracticePage.tsx]** (client/src/pages/PracticePage.tsx) ** - Practice mode selector
  - Loads `stats` via `practiceApi.stats()`
  - Calculates `canStart` based on mode:
    - **Review mode**: `dueToday > 0`
    - **Other modes**: `totalDeck > 0`
  - Shows empty-deck message: `"No cards available. Complete an exam first to populate your practice deck."`
  - Displays overview tiles: Cards in deck, Due today, Mastered, Retention %

- **[client/src/pages/PracticeSessionPage.tsx]** ( client/src/pages/PracticeSessionPage.tsx) ** - Card-by-card flashcard UI
  - Loads session payload from `sessionStorage` key `upcat.practice.${sessionId}`
  - If `sessionId == null` or `cards.length === 0`, shows "No cards are due" message
  - Handles answer submission, rating, and session completion

- **[client/src/pages/PracticeStatsPage.tsx]** ( client/src/pages/PracticeStatsPage.tsx) ** - Deck statistics and management
- **[client/src/pages/practiceSessionRecovery.ts]** ( client/src/pages/practiceSessionRecovery.ts) ** - Session state recovery utilities

---

## 2. API-SIDE FILES

### Handler Functions

Located in `api/functions/practice/`:

#### [start.ts](api/functions/practice/start.ts) - `POST /api/practice/start`

**Purpose**: Create new spaced-repetition practice session

- **Input**: `PracticeStartPayload`
  - `mode` (required): "review" or "weakAreas" or "subject_focus" or "mixed" or "random"
  - `subjectArea` (conditional): Required for "subject_focus" mode
  - `maxQuestions` (optional): Default 20, clamped 5-50
  - `newCardsLimit` (optional): Default 5, clamped 0-20

- **Empty Deck Handling**:

  ```javascript
  ```javascript
  if (allCards.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        sessionId: null, // KEY: null indicates no session
        mode,
        cards: [],
        message:
          mode === 'review'
            ? 'Nothing is due right now. Come back later or try Mixed mode to introduce new cards.'
            : 'No cards available. Complete an exam first to populate your practice deck.'
      },
    });
  }
  ```

- **Card Selection Logic** (via `selectCardsForSession`):
  - **Review mode**: Only cards with `status` in ["learning", "review"] AND `nextReviewDate <= now`
  - **Random mode**: Random sample from all user cards (any status)
  - **Subject Focus**: Filter by `subjectArea`, then pull due + new cards
  - **Mixed**: Due cards first, then fill remaining slots with new cards
  - **Weak Areas**: Identify 2 lowest-accuracy subjects, pull due cards from them + new ones

- **Response**: `PracticeStartResponse`
  - `sessionId: string | null` - null when no cards available
  - `cards: Array<{cardId, questionId, order, status, isNewIntroduction, question}>`
  - `dueCount: number`
  - `newCount: number`
  - `weakSubjects: string[]`
```

#### [answer.ts](api/functions/practice/answer.ts) - `POST /api/practice/{sessionId}/answer`
### [rate.ts](api/functions/practice/rate.ts) – `POST /api/practice/{sessionId}/rate`

- Applies SM-2 spaced-repetition algorithm
- Returns updated card state: `status`, `easeFactor`, `intervalDays`, `repetitions`, `nextReviewDate`

### [complete.ts](api/functions/practice/complete.ts) – `POST /api/practice/{sessionId}/complete`

- Marks session as completed
- Computes stats and awards gamification rewards

### [stats.ts](api/functions/practice/stats.ts) – `GET /api/practice/stats`

- Returns `PracticeStatsResponse`:
  - `totals`: { cards, new, learning, review, mastered }
  - `dueToday: number`
  - `dueThisWeek: number`
  - `retentionPct: number`
  - `totalReviews: number`
  - `bySubject: Array<{subjectArea, cards, mastered, accuracyPct, dueToday}>`
  - `upcoming: Array<{date, count}>`
  - `recentSessions: Array<{sessionId, mode, completedAt, totalAnswered, accuracyPct, durationMs}>`

### [cards.ts](api/functions/practice/cards.ts) – `GET /api/practice/cards`

- **Purpose**: Paginated list of user's practice cards for deck management
- **Query Parameters**:
  - `page?: number` (default 1)
  - `limit?: number` (default 20, max 100)
  - `status?: PracticeCardStatus` ("new" | "learning" | "review" | "mastered")
  - `subjectArea?: string`
  - `search?: string` (searches `questionText`)
- **Response**:
  ```javascript
  ```javascript
  {
    cards: Array<PracticeCardListEntry>,
    page, limit, totalPages, total
  }
  ```

### Core Logic ([api/src/practice.ts](api/src/practice.ts))

### Key Functions

**`addCardsForQuestions(db, userId, entries, source)`**

- **Purpose**: Idempotently add questions to a user's practice deck
- **Parameters**:
  - `entries[]`: Array of `{ questionId, subjectArea }`
  - `source`: "exam_incorrect" | "manual" | "weak_area_seed"
- **Returns**: `{ created: number, existing: number }`
- **Behavior**:
  - Checks if cards already exist (idempotent)
  - Creates `practice_cards` documents for new questions
  - Uses `defaultCard()` helper to initialize SM-2 state

**`selectCardsForSession(db, userId, opts)`**

- **Purpose**: Select cards for a practice session based on mode
- **Options**:
  ```javascript
  ```javascript
  {
    mode: PracticeMode,
    subjectArea?: string | null,
    maxQuestions: number,
    newCardsLimit: number,
  }
  ```

- **Returns**: `{ dueCards, newCards, weakSubjects }`
- **Mode Logic**:
  - **Random**: Sample `maxQuestions` cards from entire deck (any status)
  - **Review**: Due cards with status in ["learning", "review"] AND nextReviewDate <= now
  - **Weak Areas**: Identify 2 lowest-accuracy subjects, pull due + new cards
  - **Subject Focus**: Filter by subject, pull due + new cards
  - **Mixed**: Pull due cards, fill remaining slots with new cards

**`applySrsRating(card, rating, now)`**

- **Purpose**: Apply SM-2 spaced-repetition algorithm
- **Rating Buckets**:
  - `again` (quality 0): Lapse, reset to learning, ease-0.20
  - `hard` (quality 3): ease-0.15, interval * max(0.5×ease, 1.2)
  - `good` (quality 4): Standard SM-2
  - `easy` (quality 5): ease+0.15, interval * ease * 1.3
- **Returns**: `SrsState` with updated ease, interval, repetitions, nextReviewDate

**`computePracticeStats(db, userId)`**

- **Purpose**: Aggregate practice statistics
- **Returns**: Full stats including per-subject accuracy, upcoming reviews, retention

**`defaultCard(userId, questionId, subjectArea, source)`**
- **Purpose**: Initialize new practice card document
- **Initial State**:
  - `status: "new"`
  - `easeFactor: 2.5` (SM-2 default)
  - `intervalDays: 0`
  - `repetitions: 0`
  - `nextReviewDate: now` (immediately due)

#### Constants

```javascript
**Purpose**: Initialize new practice card document
- **Initial State**:
  - `status: "new"`
  - `easeFactor: 2.5` (SM-2 default)
  - `intervalDays: 0`
  - `repetitions: 0`
  - `nextReviewDate: now` (immediately due)
```

#### Constants

```javascript
**Purpose**: Initialize new practice card document
- **Initial State**:
  - `status: "new"`
  - `easeFactor: 2.5` (SM-2 default)
  - `intervalDays: 0`
  - `repetitions: 0`
  - `nextReviewDate: now` (immediately due)
```

#### Constants

```javascript
**Purpose**: Initialize new practice card document
- **Initial State**:
  - `status: "new"`
  - `easeFactor: 2.5` (SM-2 default)
  - `intervalDays: 0`
  - `repetitions: 0`
  - `nextReviewDate: now` (immediately due)
```
### PracticeStatsResponse

```typescript
interface PracticeStatsResponse {
  totals: {
    cards: number; // Total cards in deck
    new: number;
    learning: number;
    review: number;
    mastered: number;
  };
  dueToday: number;
  dueThisWeek: number;
  retentionPct: number;
  totalReviews: number;
  bySubject: Array<{
    subjectArea: string;
    cards: number;
    mastered: number;
    accuracyPct: number;
    dueToday: number;
  }>;
  upcoming: Array<{ date: string; count: number }>;
  recentSessions: Array<{
    sessionId: string;
    mode: PracticeMode;
    completedAt: string;
    totalAnswered: number;
    accuracyPct: number;
    durationMs: number;
  }>;
}
```

---

## 5. EMPTY DECK DETECTION

```javascript
### Where to Check

1. **Primary check** - `start.ts`:

```javascript
    ```javascript
      const allCards = [...dueCards, ...newCards];
      if (allCards.length === 0) {
        return res.status(200).json({
          success: true,
          data: {
            sessionId: null, // Signal to client: no cards available
            cards: [],
            message: '...',
          },
        });
      }
    ```

2. **Client detection** - `practiceApi.ts`:

```javascript
    ```typescript
      export interface PracticeStartResult {
        sessionId: string | null; // null = no cards available
        message?: string;
      }
    ```

3. **Client validation** - `PracticePage.tsx`:

```javascript
    ```javascript
      const canStart = useMemo(() => {
        if (mode === 'review') return dueToday > 0;
        return totalDeck > 0; // totalDeck = stats?.totals.cards ?? 0
      }, [mode, dueToday, totalDeck]);
    ```

### Scenarios Triggering Empty Deck

- **Review mode**: No cards due (all `nextReviewDate` > now)
- **Mixed/Subject Focus**: User has no cards at all
- **Random/Weak Areas**: Insufficient cards to meet mode requirements
- **New user**: No exams completed, so `practice_cards` collection empty
- ...
### 6. CARD GENERATION & ADDITION

#### Sources of New Cards

### 1. Exam Submission ([api/functions/exam/submit.ts](api/functions/exam/submit.ts))

When a user submits an exam:

- **Flagged questions** → Added to deck with source `"manual"`
- **Incorrect questions** (not flagged) → Added with source `"exam_incorrect"`
- Both use `addCardsForQuestions(db, userId, entries, source)`

```javascript
// Example from submit.ts
const { created } = await addCardsForQuestions(
  db,
  userOid,
  incorrectEntries, // Array of { questionId, subjectArea }
  'exam_incorrect',
);
```

#### 2. Manual Deck Building

- Source: `"manual"` → User explicitly flags questions during exam
- Flagged questions prioritized over auto-failed ones (see repo notes)

#### 3. Initialization Functions

- `defaultCard()` → Creates new practice card with SM-2 defaults
- Called by `addCardsForQuestions()` for each new entry

#### No "Generate Random Cards" Endpoint

- **Random practice mode** uses existing cards from deck (`selectCardsForSession` → `$sample`)
- **No endpoint to auto-generate cards** – Cards only added via exam submission or manual flagging
- Users must complete exams to populate their practice deck

---

### 7. KEY FILES SUMMARY

| File | Purpose | Key Exports |
| :--- | :--- | :--- |
| ```javascript
// Example from submit.ts
const { created } = await addCardsForQuestions(
  db,
  userOid,
  incorrectEntries, // Array of { questionId, subjectArea }
  'exam_incorrect',
);
```

#### 2. Manual Deck Building

- Source: `"manual"` – User explicitly flags questions during exam
- Flagged questions prioritized over auto-failed ones (see repo notes)

#### 3. Initialization Functions

- `defaultCard()` – Creates new practice card with SM-2 defaults
- Called by `addCardsForQuestions()` for each new entry

#### No "Generate Random Cards" Endpoint

- **Random practice mode** uses existing cards from deck (`selectCardsForSession` → `$sample`)
- **No endpoint to auto-generate cards** – Cards only added via exam submission or manual flagging
- Users must complete exams to populate their practice deck

---

### 8. INTEGRATION POINTS

#### Data Flow: Empty Deck to Error Message

```javascript
User clicks "Start Practice" (PracticePage)
practiceApi.start(payload)
POST /api/practice/start (start.ts)
selectCardsForSession() returns empty arrays
Response: { sessionId: null, cards: [], message: "No cards available..." }
Client checks: if (!res.sessionId || res.cards.length === 0)
Display toast: "No cards are due. Take an exam to grow your deck."
```

#### Data Flow: Exam → Practice Deck

```javascript
User completes exam
POST /api/exam/{sessionId}/submit (submit.ts)
Score exam answers
Identify flagged + incorrect questions
addCardsForQuestions(db, userId, entries, source)
Insert to practice_cards collection
Next practice.stats() will show new cards
```
## 9. MongoDB Collections

- **`practice_cards`** – Individual user cards (indexed by userId, status, nextReviewDate)
- **`practice_sessions`** – User sessions (indexed by userId, status)
- **`questions`** – Question metadata (indexed by _id, subjectArea)

---

## 10. Recommendations for Empty Deck Handling

1. **Client-side**: Already checks `sessionId === null` in `PracticePage.tsx` – shows appropriate message
2. **Server-side**: ` start.ts` returns `sessionId: null` when ` allCards.length === 0`
3. **UX**: Could add:
   - Link to "Take an exam" from empty-deck message
   - Progress indicator showing which exams unlock which subjects
   - "Add manually flagged cards" feature (already exists via exam submission)

---

## 11. Testing Scenarios

To test empty deck detection:

1. Create new user (no exams completed) → `practice_cards` empty
2. Try "Review mode" → Should show "Nothing is due" message
3. Try "Mixed/Subject Focus" → Should show "No cards available" message
4. Complete exam with incorrect answers → Cards auto-enrolled
5. Verify stats update via `/api/practice/stats`