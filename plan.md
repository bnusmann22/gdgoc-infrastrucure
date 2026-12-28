# Sequential Modules and Leaderboard Feature Plan

## What we intend to do

Update the learning path so modules unlock in a clear sequence: a learner starts with Module 1, and finishing a module unlocks the next one. The roadmap will show which modules are locked, available, or completed, and direct navigation to a locked module will follow the same rule. The leaderboard will show each learner's current module, or that they have completed the track.

Mobile usability is the top design priority. The leaderboard and roadmap should be easy to scan and use on a phone, with no horizontal scrolling, readable module tags, and comfortable tap targets. Larger layouts should build on the mobile layout.

Firestore rules and their tests are a key part of implementation. The leaderboard summary will gain a current-module field, and rules tests will check access permissions and accepted data. The current repository has `firestore.rules`, but no visible Firestore emulator configuration or rules test suite, so that test setup may need to be added.

## Phase 1 — Plan the mobile-first interface

**Files:**

- `site/js/features/leaderboard/index.js`
- `site/js/features/roadmap/index.js`
- `site/css/styles.css`

**Actions:**

- Design the leaderboard for narrow screens first. Keep the member name, current module, and XP visible without horizontal scrolling.
- Allow secondary details, such as department and learning track, to wrap or move below the member name.
- Use a compact module tag, such as `M3 · Networking`, that wraps cleanly on small screens.
- Show locked, available, and completed modules clearly on the roadmap.
- Give the next available module a prominent, easy-to-tap action. Explain locked modules with a short hint, such as “Complete Module 2 to unlock.”
- Adapt the mobile layout for wider screens while keeping its information hierarchy.

## Phase 2 — Define module progression

**Files:**

- `site/js/core/stats.js`
- `site/js/core/dates.js`
- Possibly add `site/js/core/module-progression.js` for shared progression helpers.

**Actions:**

- Define module states: locked, available, and completed.
- Make the first unfinished module the learner's current module. Show track complete after the final module is completed.
- Use one shared completion and unlock calculation across the roadmap, dashboard, and module view.
- Replace date-based module selection wherever it conflicts with sequential progression. Keep dates as schedule information.
- Decide whether a completed module stays unlocked if the learner later undoes an activity. The initial proposal is to use the existing 100% progress calculation as the completion threshold; this decision determines whether completion can be reversed or must be stored permanently.

## Phase 3 — Apply progression throughout the interface

**Files:**

- `site/js/features/roadmap/index.js`
- `site/js/features/modules/index.js`
- `site/js/core/router.js` if a shared route guard is needed
- `site/js/features/dashboard/index.js` if its current “This week” module should follow learner progression

**Actions:**

- Render module lock, availability, and completion states on the roadmap.
- Prevent learners from opening locked modules through roadmap links and direct URLs.
- When a learner opens a locked module URL, redirect them to their available module or the roadmap and explain why.
- Update the dashboard's module card and roadmap highlight to use the same progression result.

## Phase 4 — Add current module to leaderboard summaries

**Files:**

- `site/js/main.js`
- `site/js/store.js`
- `site/js/features/leaderboard/index.js`

**Actions:**

- Add a stable module identifier to each learner summary.
- Persist and read that value with the existing leaderboard summary in Firebase and local mode.
- Render the module tag for each leaderboard member and a track-complete state when appropriate.
- Provide a sensible display fallback for existing leaderboard documents that do not yet have the new field.

## Phase 5 — Update and test Firestore rules

**Files:**

- `firestore.rules`
- New Firestore rules test files and emulator configuration, if needed

**Actions:**

- Update leaderboard write validation to accept the current-module field and validate its type and allowed values.
- Preserve the existing permissions: signed-in members can read leaderboard summaries, and members can write only their own summary.
- Test valid self-writes, invalid module values and types, attempts to write another member's summary, signed-out reads, and signed-in reads.
- Test that the existing summary fields and leaderboard query continue to work.
- Add the emulator and rules test setup if necessary; no test framework or Firebase emulator config is currently visible in the repository.

**Rules boundary:** Firestore rules can validate who writes a leaderboard summary and whether its fields are well formed. They do not automatically prove that a client-reported current module reflects earned progress. If the module value must be verified against member progress, that requires a separate rules design. The interface lock is a learning-flow gate, not a secure boundary for static module content.

## Phase 6 — Review responsive behavior and document setup

**Files:**

- `site/css/styles.css`
- `README.md` if Firebase setup or progression behavior is documented there

**Actions:**

- Review the leaderboard and roadmap at small phone widths, tablet widths, and desktop widths.
- Confirm there is no horizontal scrolling, module tags remain readable, lock states are understandable, and controls have comfortable tap areas.
- Document any new Firestore emulator and rules-testing commands if those are introduced.
