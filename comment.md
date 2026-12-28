# Leaderboard Discussions, Mentions, and Notifications Plan

## What we intend to build

Add a shared discussion panel to the leaderboard, inspired by the comments sidebar in Google Docs. Signed-in learners can start a discussion and reply to other learners. While writing a comment, typing `@` opens an autocomplete list of platform users; selecting a person inserts a mention linked to that person's account ID.

Each platform user gets a chat-only display name, usually their first name. This name is used only in the discussion and notification UI; it does not replace their account identity or profile name elsewhere. If multiple learners share a first name, the chat list should distinguish them with a minimal extra detail, such as a last initial, while mentions always target the selected user's UID.

When a learner is mentioned, they receive an in-app notification shown from a bell in the top bar. The bell displays an unread count; opening a notification takes the learner to the relevant discussion. The discussions panel and notification controls must work well on phones as well as desktop.

## Phase 1 — Design the mobile-first discussion and notification experience

**Files:**

- `site/js/features/leaderboard/index.js`
- `site/js/core/navigation.js`
- `site/index.html` only if the existing top bar needs a small structural change
- `site/css/styles.css`

**Actions:**

- On desktop, place the discussion panel beside the leaderboard where there is room, with a clear way to open and close it.
- On phones, show discussions as a full-width panel or bottom sheet instead of squeezing the leaderboard into a narrow column.
- Keep the discussion composer and send action reachable when the on-screen keyboard is open.
- Make each discussion and reply easy to scan, with the chat display name, timestamp, and mention styling.
- Ensure the `@` suggestion list is keyboard accessible, touch friendly, and does not get clipped by the viewport or keyboard.
- Add a notification bell to the top bar with an accessible label, visible unread count, and a compact notification panel that fits small screens.
- Keep leaderboard navigation and its current responsive layout usable when the discussion panel is closed.

## Phase 2 — Define chat-only identity and user discovery

**Files:**

- `site/js/store.js`
- `site/js/components/forms.js` only if the learner needs to choose or confirm their chat display name
- `site/js/features/profile/index.js` if learners need to edit their chat display name
- `firestore.rules`
- Possibly add a new shared helper such as `site/js/core/chat-identity.js`

**Actions:**

- Define a chat-only display name derived from the learner's first name by default.
- Keep chat display names separate from full profile names and login identity.
- Create a minimal discoverable user record keyed by UID, containing only the chat display name and fields needed to disambiguate duplicates.
- Make the user list readable to signed-in members and writable only by the matching user or an admin.
- Backfill discoverable chat identity records for existing members so autocomplete works for current platform users, not only new registrations.
- Decide whether learners can edit their chat name or whether it always follows their profile first name. In either case, keep the name scoped to chat.

## Phase 3 — Add discussions, replies, and `@` mentions

**Files:**

- `site/js/features/leaderboard/index.js`
- `site/js/store.js`
- Possibly add `site/js/features/leaderboard/discussions.js` for discussion rendering and interaction
- Possibly add `site/js/core/mentions.js` for parsing, autocomplete matching, and safe mention rendering
- `firestore.rules`
- New discussion/mention tests, such as `tests/leaderboard-discussions.test.mjs`

**Actions:**

- Add a discussion feed attached to the leaderboard page, with a way to start a discussion and reply.
- Store each discussion and reply with author UID, chat display name snapshot, text, timestamps, and selected mention UIDs.
- Parse `@` input into a suggestion query, show matching chat users, and insert the selected user as a structured mention rather than relying only on plain text.
- Store the mentioned UID(s) alongside the text so notifications are reliable if display names collide or later change.
- Render discussion text as escaped text with safe mention links or highlights; do not render user-entered HTML.
- Set a practical maximum length and validate empty submissions, duplicate mentions, and unsupported local-only behavior.
- Define initial permissions: signed-in members can read discussions, authors can create their own discussion/reply, and updates or deletes follow an explicit author/admin policy.
- Add tests for mention matching, duplicate first names, selected UID preservation, and text escaping.

## Phase 4 — Add persistent mention notifications

**Files:**

- `site/js/core/navigation.js`
- `site/js/core/notifications.js` or a new `site/js/features/notifications/index.js`
- `site/js/main.js`
- `site/js/store.js`
- `firestore.rules`
- Possibly add `functions/index.js`, `functions/package.json`, and `firebase.json` if using a Cloud Function to create notifications

**Actions:**

- Add a notification bell in the top bar on signed-in routes, with unread count and a list of recent mentions.
- Subscribe to the current user's notifications and clean up the listener on sign-out or account change.
- Mark a notification read when opened and link it to the discussion and reply that caused it.
- Avoid sending a notification when a user mentions themselves; de-duplicate repeated mentions in one post.
- Create notifications from selected mention UIDs. Prefer a trusted Cloud Function triggered by a newly created comment/reply so one client cannot create arbitrary notifications for other users.
- If Cloud Functions are used, add the function deployment configuration and make the function idempotent so retries do not create duplicate notifications.
- Restrict notification reads and read-state updates to the recipient. Keep notification creation unavailable to ordinary clients if the backend function owns creation.
- Define retention and unread behavior for deleted or unavailable discussions.

## Phase 5 — Update Firestore rules and verify in the Firebase test project

**Files:**

- `firestore.rules`
- `README.md`
- `functions/index.js` and `firebase.json` only if the notification function requires deployment or documented setup

**Actions:**

- Add rules for chat identity records, discussions, replies, and per-user notification records.
- Validate required fields, field types, document size limits, author UID consistency, and allowed update fields.
- Ensure signed-in users cannot edit another user's identity or impersonate another author.
- Ensure one user cannot read or mark another user's notifications as read.
- Publish the rules to the existing Firebase test project through Firebase Console.
- Verify signed-in reads and allowed writes, reject unauthenticated access and cross-user writes, and test valid mention notification delivery and unread/read transitions in the test project.
- Confirm leaderboard reads and existing member, review, certificate, and admin permissions still work.

## Phase 6 — Finish mobile, accessibility, and product checks

**Files:**

- `site/css/styles.css`
- `site/js/features/leaderboard/index.js`
- `site/js/features/leaderboard/discussions.js` if created
- `site/js/features/notifications/index.js` if created
- `README.md`

**Actions:**

- Review phone, tablet, and desktop layouts, including landscape orientation and the on-screen keyboard.
- Check that the discussion panel does not cause horizontal scrolling and that the leaderboard remains usable on narrow screens.
- Check touch target sizes, focus order, screen-reader horizontallabels, unread announcements, and keyboard operation of mention suggestions.
- Test loading, empty, offline/error, and long discussion states.
- Document how chat display names, mentions, notifications, and Firebase rules work, including any Cloud Function deployment steps.

## Proposed Firestore shape

- `chatUsers/{uid}` — chat-only display identity, keyed by account UID.
- `leaderboardDiscussions/{discussionId}` — discussion author, text, mentions, and timestamps.
- `leaderboardDiscussions/{discussionId}/replies/{replyId}` — replies with the same author and mention metadata.
- `notifications/{uid}/items/{notificationId}` — notifications visible only to their recipient.

The exact names and whether replies are subcollection documents can be finalized during implementation, but the ownership model should remain UID-based. Display names are for conversation only; UIDs determine authorship, mentions, and notification recipients.
