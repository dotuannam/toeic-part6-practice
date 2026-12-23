# Feature Specification: TOEIC PART 6 PRACTICE (ETS 2026 Series)

## 1. What & Why
Build an interactive TOEIC Part 6 practice web app (`TOEIC PART 6 PRACTICE`) containing 5 sequential tests (`Test 1` – `Test 5`, mapped in Admin to **ETS 2026 — Test 3, Test 4, Test 5, Test 9, and Test 10**), strictly covering **Questions 131–146** (4 passages × 4 questions = 16 questions per test; excluding Questions 147+ overflow).

## 2. Functional Requirements
1. **Student Onboarding & Sequential Unlocking**:
   - Require student full name (`>= 2` characters) via modal before test access.
   - Display `Test 1` – `Test 5` to students; only `Test 1` is unlocked by default, while `Test 2` – `Test 5` unlock sequentially when opened by the instructor in Admin (`CONFIG_KEY: "ets2026_part6_unlocked_tests"`).
2. **Start Gate & Hidden Duration Timer**:
   - Keep passage and question content hidden behind a `▶ Bắt đầu làm bài` start gate until clicked.
   - Run a hidden per-test duration timer (`ToeicExamFeatures`) and include total duration in the Google Sheets row and Admin notification email upon submission.
3. **2-Column Part 6 Reading Interface & Anti-Reload Draft Auto-Save**:
   - Render official Part 6 directions and 4 side-by-side passage + 4-question cards (`131–134`, `135–138`, `139–142`, `143–146`) with clearly highlighted inline blank markers (`[131]`–`[146]`).
   - Prevent accidental mobile pull-to-refresh (`overscroll-behavior-y: contain`), prompt confirmation on `beforeunload` while an unsubmitted attempt is in progress, and immediately persist every selected radio answer (`draftAnswersByTest`) to `localStorage` so reloads restore 100% of progress.
4. **Post-Submit Grading (Right/Wrong-Only)**:
   - Display total score `/ 16`, percentage, right/wrong counts, and mark each question `.is-correct` (`✓ Đúng — Bạn chọn (X)`) or `.is-wrong` (`✗ Sai — Bạn chọn (Y)`), keeping the actual correct answer hidden from students.
5. **Admin Dashboard**:
   - Authenticate passcode strictly server-side via Google Apps Script `doGet` (zero passcode in frontend source).
   - Explicitly label ETS 2026 source tests (`Test 1 (ETS 2026 - Test 3)`, `Test 2 (ETS 2026 - Test 4)`, `Test 3 (ETS 2026 - Test 5)`, `Test 4 (ETS 2026 - Test 9)`, `Test 5 (ETS 2026 - Test 10)`) across Unlock Manager, Scoreboard, CSV export, Email notifications, and Teacher Review Mode.
   - Provide Email Notification ON/OFF toggle + recipient override + test email button, and Teacher Review & 5-Color Highlighter (`#FFFFFF` background, `#000000` text, 5 vivid colors, answer reveal).
