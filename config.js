// Cấu hình ứng dụng TOEIC PART 6 PRACTICE (ETS 2026: Test 3, 4, 5, 9, 10 — Câu 131–146)
// Lưu ý bảo mật: KHÔNG lưu ADMIN_PASSCODE ở frontend. Passcode chỉ được kiểm tra trên Google Apps Script.
window.APP_CONFIG = {
  APP_TITLE: "TOEIC PART 6 PRACTICE",
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzTyp0NFa1SbLwz_fSdT4-XnjBzO9A5npU2dApcTuYHIIpxskJ97TYLcTgFTyr2-yiC/exec",
  SHEET_NAME: "ETS2026_Part 6_Tests 1-5_16Qs",
  CONFIG_KEY: "ets2026_part6_unlocked_tests",
  GRADING_CONFIG_KEY: "ets2026_part6_grading_modes",
  DEFAULT_GRADING_MODE: "right_wrong_only",
  SYNC_URL_STORAGE_KEY: "toeic_part6_practice_apps_script_url",
  TOTAL_QUESTIONS: 16,
  TOTAL_QUESTIONS_PER_TEST: 16,
  QUESTION_START: 131,
  QUESTION_END: 146
};
