# Technical Plan: TOEIC PART 6 PRACTICE

## 1. Architecture
- **`config.js`**: Declares `window.APP_CONFIG` (`SHEET_NAME: "ETS2026_Part 6_Tests 1-5_16Qs"`, `CONFIG_KEY: "ets2026_part6_unlocked_tests"`, `TOTAL_QUESTIONS_PER_TEST: 16`, `QUESTION_START: 131`, `QUESTION_END: 146`, `APPS_SCRIPT_URL`) with zero passcode fields.
- **`data.js`**: Uses the `part7_multi` schema (`window.TEST_META` + `window.ALL_TESTS`), compatible out-of-the-box with `review-mode.js` and `verify-toeic-app.js`.
- **`index.html` & `styles.css`**: Responsive 2-column passage + questions layout (side-by-side on desktop/landscape, split-view on mobile portrait), inline `.blank-tag` pills inside passages, sticky progress tracker with draft-saved indicator, and `html, body { overscroll-behavior-y: contain; }`.
- **`app.js`**: Coordinates student name modal, cloud sequential unlock sync, instant per-answer `localStorage` draft persistence + `beforeunload` protection, right/wrong-only post-submit grading, Google Sheets score sync (`Content-Type: text/plain;charset=utf-8`), and Admin Scoreboard + Unlock Manager.
- **`exam-features.{js,css}` & `review-mode.{js,css}`**: Drop-in modules for hidden timer, start gate, Admin email toggle, and Teacher Review 5-color highlighter.

## 2. Deployment Targets
- **Google Sheets**: Spreadsheet `1XXzjtG_wcGkewVJnswNJz_WLQqipMdx0dIQKAyr1S1c`, tab `ETS2026_Part 6_Tests 1-5_16Qs` (`ID,Timestamp,Name,Score,Total,Percentage,Test,Duration`).
- **GitHub Pages**: Public repository `dotuannam/toeic-part6-practice` served from `main` (`/`).
