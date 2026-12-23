# Project Constitution: TOEIC PART 6 PRACTICE

## 1. Purpose & Principles
- Provide a fast, mobile-friendly, static web application (`TOEIC PART 6 PRACTICE`) for students to practice 5 TOEIC Reading Part 6 tests (Questions 131–146, 16 questions per test) sourced from ETS 2026 (Test 3, Test 4, Test 5, Test 9, and Test 10).
- Guarantee zero data loss during test-taking via anti-reload protection (`overscroll-behavior-y: contain` + `beforeunload` guard) and instant per-click `localStorage` draft persistence.
- Enforce zero frontend passcode exposure: admin authentication, sequential test unlocking (`_AppConfig`), score synchronization, and email notifications run strictly through the shared Google Apps Script Web App v4.2 backend.

## 2. Tech Stack & Conventions
- **Frontend**: Vanilla HTML5, CSS3, ES2020 JavaScript (zero build step, direct GitHub Pages deployment with `.nojekyll`).
- **Shared Drop-in Modules**: `exam-features.{js,css}` (Start Gate, hidden duration timer, Admin email toggle) and `review-mode.{js,css}` (Teacher Review & 5-color Highlighter on `#FFFFFF` / `#000000`).
- **Backend**: Google Sheets (`ETS2026_Part 6_Tests 1-5_16Qs` + `_AppConfig`) via Google Apps Script Web App (`google-apps-script/Code.gs` v4.2).
- **Quality Gate**: Must pass `verify-toeic-app.js` with zero errors before commit/deployment.
