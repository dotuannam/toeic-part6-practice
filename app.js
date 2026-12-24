(() => {
  const STORAGE_KEY_RESULTS = "toeic_part6_practice_results_v1";
  const STORAGE_KEY_SYNC_URL = window.APP_CONFIG.SYNC_URL_STORAGE_KEY || "toeic_part6_practice_apps_script_url";
  const STORAGE_KEY_UNLOCKED = "toeic_part6_practice_unlocked_cache_v1";
  const STORAGE_KEY_STUDENT_SESSION = "toeic_part6_practice_student_session_v1";

  const APP_TITLE = window.APP_CONFIG.APP_TITLE || "TOEIC PART 6 PRACTICE";
  const TOTAL = window.APP_CONFIG.TOTAL_QUESTIONS_PER_TEST || 16;
  const Q_START = window.APP_CONFIG.QUESTION_START || 131;
  const Q_END = window.APP_CONFIG.QUESTION_END || 146;
  const SHEET_NAME = window.APP_CONFIG.SHEET_NAME || "ETS2026_Part 6_Tests 1-5_16Qs";
  const CONFIG_KEY = window.APP_CONFIG.CONFIG_KEY || "ets2026_part6_unlocked_tests";
  const EF = window.ToeicExamFeatures;

  const testsList = window.ALL_TESTS || [];
  const testsById = {};
  const adminTitleByAnyLabel = {};
  testsList.forEach((t) => {
    testsById[t.id] = t;
    const adm = t.adminTitle || t.title;
    adminTitleByAnyLabel[t.id.toLowerCase()] = adm;
    adminTitleByAnyLabel[t.title.toLowerCase()] = adm;
    adminTitleByAnyLabel[adm.toLowerCase()] = adm;
    if (t.sourceExam) {
      adminTitleByAnyLabel[t.sourceExam.toLowerCase()] = adm;
    }
  });

  function getAdminTestLabel(testObj) {
    if (!testObj) return "Test 1 (ETS 2026 - Test 3)";
    return testObj.adminTitle || testObj.title || "Test 1";
  }

  function normalizeAdminTestLabel(rawLabel, fallbackId) {
    if (fallbackId && testsById[fallbackId]) {
      return getAdminTestLabel(testsById[fallbackId]);
    }
    const key = String(rawLabel || "").trim().toLowerCase();
    if (key && adminTitleByAnyLabel[key]) {
      return adminTitleByAnyLabel[key];
    }
    return String(rawLabel || "Test 1 (ETS 2026 - Test 3)");
  }

  function getFlatQuestions(testObj) {
    if (!testObj || !Array.isArray(testObj.passages)) return [];
    const list = [];
    testObj.passages.forEach((g) => {
      (g.questions || []).forEach((q) => list.push(q));
    });
    return list;
  }

  let studentName = "";
  let currentTestId = "test1";
  // Default strictly to ONLY ["test1"] unlocked until Cloud / Admin opens more
  let unlockedTestIds = new Set(["test1"]);

  // Per-test in-progress draft answers & completed submissions
  const answersByTest = {};
  const submissionsByTest = {};
  testsList.forEach((t) => {
    answersByTest[t.id] = {};
    submissionsByTest[t.id] = null;
  });

  let adminUnlocked = false;
  // Passcode kept ONLY in private closure memory after server authentication; zero frontend passcode storage
  let adminSessionPasscode = "";
  let cachedResults = [];
  let cloudConfigSupported = true;

  // DOM references
  const nameModal = document.getElementById("nameModal");
  const nameForm = document.getElementById("nameForm");
  const studentNameInput = document.getElementById("studentNameInput");
  const nameError = document.getElementById("nameError");
  const modalAdminBtn = document.getElementById("modalAdminBtn");
  const studentBadge = document.getElementById("studentBadge");
  const studentNameDisplay = document.getElementById("studentNameDisplay");
  const changeStudentBtn = document.getElementById("changeStudentBtn");

  const tabTestBtn = document.getElementById("tabTestBtn");
  const tabAdminBtn = document.getElementById("tabAdminBtn");
  const testTab = document.getElementById("testTab");
  const adminTab = document.getElementById("adminTab");

  const testSelectorBar = document.getElementById("testSelectorBar");
  const refreshUnlockStudentBtn = document.getElementById("refreshUnlockStudentBtn");
  const lockedToast = document.getElementById("lockedToast");
  const activeTestBadge = document.getElementById("activeTestBadge");
  const submitTestLabel = document.getElementById("submitTestLabel");

  const directionsCard = document.getElementById("directionsCard");
  const passagesContainer = document.getElementById("passagesContainer");
  const questionNavPills = document.getElementById("questionNavPills");
  const answeredCountEl = document.getElementById("answeredCount");
  const answeredCountBottomEl = document.getElementById("answeredCountBottom");
  const progressFill = document.getElementById("progressFill");
  const cloudStatusBadge = document.getElementById("cloudStatusBadge");

  const submitTestBtn = document.getElementById("submitTestBtn");
  const submitBar = document.getElementById("submitBar");
  const resultBanner = document.getElementById("resultBanner");
  const resultTestTitle = document.getElementById("resultTestTitle");
  const resultTestName = document.getElementById("resultTestName");
  const finalScoreEl = document.getElementById("finalScore");
  const finalTotalEl = document.getElementById("finalTotal");
  const finalPercentEl = document.getElementById("finalPercent");
  const finalRightCountEl = document.getElementById("finalRightCount");
  const finalWrongCountEl = document.getElementById("finalWrongCount");
  const resultStudentNameEl = document.getElementById("resultStudentName");
  const saveStatusTextEl = document.getElementById("saveStatusText");
  const retakeBtn = document.getElementById("retakeBtn");

  // Admin DOM
  const adminLockCard = document.getElementById("adminLockCard");
  const adminDashboard = document.getElementById("adminDashboard");
  const adminPasscodeForm = document.getElementById("adminPasscodeForm");
  const adminPasscodeInput = document.getElementById("adminPasscodeInput");
  const passcodeError = document.getElementById("passcodeError");
  const lockAdminBtn = document.getElementById("lockAdminBtn");

  const adminUnlockGrid = document.getElementById("adminUnlockGrid");
  const unlockNextBtn = document.getElementById("unlockNextBtn");
  const resetToTest1Btn = document.getElementById("resetToTest1Btn");
  const unlockSyncStatus = document.getElementById("unlockSyncStatus");
  const configUpgradeNotice = document.getElementById("configUpgradeNotice");

  const refreshResultsBtn = document.getElementById("refreshResultsBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const clearLocalBtn = document.getElementById("clearLocalBtn");
  const adminTestFilter = document.getElementById("adminTestFilter");
  const adminSearchInput = document.getElementById("adminSearchInput");
  const resultsTableBody = document.getElementById("resultsTableBody");
  const statTotalCount = document.getElementById("statTotalCount");
  const statAvgScore = document.getElementById("statAvgScore");
  const statMaxScore = document.getElementById("statMaxScore");
  const appsScriptUrlInput = document.getElementById("appsScriptUrlInput");
  const saveSyncUrlBtn = document.getElementById("saveSyncUrlBtn");
  const copyGasCodeBtn = document.getElementById("copyGasCodeBtn");
  const syncSaveMsg = document.getElementById("syncSaveMsg");
  const targetSheetLabel = document.getElementById("targetSheetLabel");
  const syncSheetCode = document.getElementById("syncSheetCode");

  if (targetSheetLabel) targetSheetLabel.textContent = SHEET_NAME;
  if (syncSheetCode) syncSheetCode.textContent = SHEET_NAME;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getAppsScriptUrl() {
    return localStorage.getItem(STORAGE_KEY_SYNC_URL) || window.APP_CONFIG.APPS_SCRIPT_URL || "";
  }

  function buildSheetSyncUrl(baseUrl) {
    if (!baseUrl) return "";
    const sep = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${sep}sheet=${encodeURIComponent(SHEET_NAME)}`;
  }

  function buildGetConfigUrl(baseUrl) {
    if (!baseUrl) return "";
    const sep = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${sep}action=getConfig&key=${encodeURIComponent(CONFIG_KEY)}&_t=${Date.now()}`;
  }

  // ---------- Anti-Reload Protection & Real-Time Draft Persistence ----------
  function hasUnsubmittedWorkInProgress() {
    if (!studentName) return false;
    return testsList.some((t) => {
      if (submissionsByTest[t.id]) return false;
      const draftCount = Object.keys(answersByTest[t.id] || {}).length;
      const timerStarted = Boolean(EF && EF.isStarted(t.id));
      return draftCount > 0 || timerStarted;
    });
  }

  window.addEventListener("beforeunload", (e) => {
    if (hasUnsubmittedWorkInProgress()) {
      saveStudentSession();
      e.preventDefault();
      e.returnValue = "";
    }
  });

  function saveStudentSession() {
    try {
      const submittedTests = {};
      const draftAnswersByTest = {};
      testsList.forEach((t) => {
        if (submissionsByTest[t.id]) {
          submittedTests[t.id] = submissionsByTest[t.id];
        } else {
          const cur = answersByTest[t.id] || {};
          if (Object.keys(cur).length > 0) {
            draftAnswersByTest[t.id] = { ...cur };
          }
        }
      });
      const payload = {
        studentName,
        currentTestId,
        draftAnswersByTest,
        submittedTests,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEY_STUDENT_SESSION, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadStudentSession() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_STUDENT_SESSION) || "null");
      if (!raw || typeof raw !== "object") return;
      if (typeof raw.studentName === "string" && raw.studentName.trim().length >= 2) {
        studentName = raw.studentName.trim();
        if (EF) EF.ensureStudent(studentName);
        studentNameDisplay.textContent = studentName;
        studentBadge.classList.remove("hidden");
        nameModal.classList.add("hidden");
      }
      if (raw.draftAnswersByTest && typeof raw.draftAnswersByTest === "object") {
        testsList.forEach((t) => {
          const savedDraft = raw.draftAnswersByTest[t.id];
          if (savedDraft && typeof savedDraft === "object") {
            const cleanDraft = {};
            Object.keys(savedDraft).forEach((k) => {
              const v = String(savedDraft[k] || "");
              if (/^[ABCD]$/.test(v)) cleanDraft[k] = v;
            });
            answersByTest[t.id] = cleanDraft;
          }
        });
      }
      if (raw.submittedTests && typeof raw.submittedTests === "object") {
        testsList.forEach((t) => {
          const savedSub = raw.submittedTests[t.id];
          if (savedSub && typeof savedSub === "object") {
            submissionsByTest[t.id] = savedSub;
            answersByTest[t.id] = { ...(savedSub.selectedAnswers || {}) };
          }
        });
      }
      if (raw.currentTestId && testsById[raw.currentTestId] && unlockedTestIds.has(raw.currentTestId)) {
        currentTestId = raw.currentTestId;
      }
    } catch {
      // Ignore malformed session data
    }
  }

  // ---------- Sequential Unlock Cloud Sync ----------
  function loadCachedUnlocked() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_UNLOCKED) || "null");
      if (Array.isArray(raw) && raw.length > 0) {
        const valid = raw.filter((id) => Boolean(testsById[id]));
        if (!valid.includes("test1")) valid.unshift("test1");
        unlockedTestIds = new Set(valid);
      }
    } catch {
      unlockedTestIds = new Set(["test1"]);
    }
  }

  function persistCachedUnlocked() {
    localStorage.setItem(STORAGE_KEY_UNLOCKED, JSON.stringify(Array.from(unlockedTestIds)));
  }

  async function fetchCloudUnlockedConfig() {
    const baseUrl = getAppsScriptUrl();
    if (!baseUrl) return false;
    try {
      const res = await fetch(buildGetConfigUrl(baseUrl));
      const data = await res.json();
      if (data && data.configSupported) {
        cloudConfigSupported = true;
        if (configUpgradeNotice) configUpgradeNotice.classList.add("hidden");
        if (Array.isArray(data.value) && data.value.length > 0) {
          const valid = data.value.filter((id) => Boolean(testsById[id]));
          if (!valid.includes("test1")) valid.unshift("test1");
          unlockedTestIds = new Set(valid);
          persistCachedUnlocked();
        } else {
          unlockedTestIds = new Set(["test1"]);
          persistCachedUnlocked();
        }
        if (!unlockedTestIds.has(currentTestId)) {
          currentTestId = "test1";
          saveStudentSession();
          renderCurrentTest();
        }
        renderTestSelector();
        if (adminUnlocked) renderAdminUnlockManager();
        if (EF && EF.loadCloudGradingModes) EF.loadCloudGradingModes();
        return true;
      } else {
        cloudConfigSupported = false;
        if (configUpgradeNotice && adminUnlocked) configUpgradeNotice.classList.remove("hidden");
      }
    } catch {
      // Keep cached unlock state when offline
    }
    return false;
  }

  async function saveUnlockedConfigToCloud(newUnlockedArray) {
    const valid = newUnlockedArray.filter((id) => Boolean(testsById[id]));
    if (!valid.includes("test1")) valid.unshift("test1");

    unlockedTestIds = new Set(valid);
    persistCachedUnlocked();
    if (!unlockedTestIds.has(currentTestId)) {
      currentTestId = "test1";
      saveStudentSession();
      renderCurrentTest();
    }
    renderTestSelector();
    renderAdminUnlockManager();

    const baseUrl = getAppsScriptUrl();
    if (!baseUrl) {
      unlockSyncStatus.textContent = "Đã lưu trạng thái mở khóa trên trình duyệt này (chưa cấu hình URL Google Sheets).";
      return;
    }

    unlockSyncStatus.textContent = "Đang đồng bộ trạng thái mở khóa lên Google Sheets cho toàn bộ học viên...";
    try {
      const res = await fetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "setConfig",
          passcode: adminSessionPasscode,
          key: CONFIG_KEY,
          value: Array.from(unlockedTestIds)
        })
      });
      const respData = await res.json().catch(() => null);
      if (respData && respData.status === "unauthorized") {
        lockAdminBtn.click();
        return;
      }

      const verified = await fetchCloudUnlockedConfig();
      if (verified && cloudConfigSupported) {
        const names = testsList
          .filter((t) => unlockedTestIds.has(t.id))
          .map((t) => getAdminTestLabel(t))
          .join(", ");
        unlockSyncStatus.textContent = `✓ Đã đồng bộ lên Google Sheets! Các đề đang mở: ${names}.`;
      } else {
        unlockSyncStatus.textContent =
          "Đã lưu cục bộ. Lưu ý: Hãy cập nhật mã Code.gs v4.2 trên Apps Script để đồng bộ mở khóa sang máy học viên.";
        if (configUpgradeNotice) configUpgradeNotice.classList.remove("hidden");
      }
    } catch {
      unlockSyncStatus.textContent = "Đã lưu cục bộ (không thể kết nối Google Sheets).";
    }
  }

  // ---------- Local Results Cache ----------
  function getLocalResults() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_RESULTS) || "[]");
    } catch {
      return [];
    }
  }

  function saveLocalResult(entry) {
    const existing = getLocalResults();
    existing.unshift(entry);
    localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(existing));
  }

  function markLocalEntrySynced(id) {
    const list = getLocalResults();
    let changed = false;
    list.forEach((item) => {
      if (item.id === id) {
        item.source = "Cloud";
        changed = true;
      }
    });
    if (changed) localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(list));
  }

  function sanitizeCsvCell(val) {
    let s = String(val ?? "").replace(/"/g, '""');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s}"`;
  }

  // ---------- Tab & Student Name Modal ----------
  function switchTab(tab) {
    const isTest = tab === "test";
    tabTestBtn.classList.toggle("active", isTest);
    tabAdminBtn.classList.toggle("active", !isTest);
    testTab.classList.toggle("hidden", !isTest);
    adminTab.classList.toggle("hidden", isTest);

    if (!isTest) {
      nameModal.classList.add("hidden");
      if (adminUnlocked) {
        renderAdminUnlockManager();
        fetchCloudUnlockedConfig();
        loadAdminResults();
      }
    } else {
      fetchCloudUnlockedConfig();
      if (!studentName) {
        nameModal.classList.remove("hidden");
      }
    }
  }

  tabTestBtn.addEventListener("click", () => switchTab("test"));
  tabAdminBtn.addEventListener("click", () => switchTab("admin"));
  if (modalAdminBtn) modalAdminBtn.addEventListener("click", () => switchTab("admin"));

  nameForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = studentNameInput.value.trim();
    if (val.length < 2) {
      nameError.classList.remove("hidden");
      return;
    }
    nameError.classList.add("hidden");
    const prevName = studentName;
    studentName = val;
    if (EF) EF.ensureStudent(val);
    if (prevName && prevName.toLowerCase() !== val.toLowerCase()) {
      testsList.forEach((t) => {
        answersByTest[t.id] = {};
        submissionsByTest[t.id] = null;
      });
      currentTestId = "test1";
    }
    studentNameDisplay.textContent = studentName;
    studentBadge.classList.remove("hidden");
    nameModal.classList.add("hidden");
    saveStudentSession();
    renderTestSelector();
    renderCurrentTest();
  });

  if (changeStudentBtn) {
    changeStudentBtn.addEventListener("click", () => {
      studentNameInput.value = studentName;
      nameError.classList.add("hidden");
      nameModal.classList.remove("hidden");
      setTimeout(() => {
        studentNameInput.focus();
        studentNameInput.select();
      }, 30);
    });
  }

  let toastTimer = null;
  function showLockedMessage(msg) {
    lockedToast.textContent = msg;
    lockedToast.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      lockedToast.classList.add("hidden");
    }, 4000);
  }

  // ---------- Render Test Selector (Test 1 -> Test 5) ----------
  function renderTestSelector() {
    testSelectorBar.innerHTML = "";
    testsList.forEach((t) => {
      const isUnlocked = unlockedTestIds.has(t.id);
      const isActive = t.id === currentTestId;
      const sub = submissionsByTest[t.id];
      const draftCount = !sub ? Object.keys(answersByTest[t.id] || {}).length : 0;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = `select-${t.id}`;
      btn.className = `test-chip${isActive ? " active" : ""}${!isUnlocked ? " locked" : ""}`;

      const icon = isUnlocked ? "" : "🔒 ";
      let html = `<span>${icon}${escapeHtml(t.title)}</span>`;
      if (sub) {
        html += `<span class="test-chip-done">✓ ${sub.score}/${sub.total}</span>`;
      } else if (draftCount > 0) {
        html += `<span class="test-chip-draft">✎ ${draftCount}/${TOTAL}</span>`;
      }
      btn.innerHTML = html;

      btn.addEventListener("click", async () => {
        if (!unlockedTestIds.has(t.id)) {
          btn.disabled = true;
          await fetchCloudUnlockedConfig();
          btn.disabled = false;
          if (!unlockedTestIds.has(t.id)) {
            showLockedMessage(
              `🔒 ${t.title} hiện đang khóa. Vui lòng hoàn thành đề đang mở và đợi giảng viên mở khóa ${t.title}.`
            );
            return;
          }
        }
        lockedToast.classList.add("hidden");
        if (currentTestId !== t.id) {
          currentTestId = t.id;
          saveStudentSession();
          renderTestSelector();
          renderCurrentTest();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });

      testSelectorBar.appendChild(btn);
    });
  }

  refreshUnlockStudentBtn.addEventListener("click", async () => {
    refreshUnlockStudentBtn.textContent = "Đang kiểm tra...";
    await fetchCloudUnlockedConfig();
    refreshUnlockStudentBtn.textContent = "✓ Đã cập nhật";
    setTimeout(() => {
      refreshUnlockStudentBtn.textContent = "↻ Cập nhật trạng thái đề";
    }, 1800);
  });

  // ---------- Render Directions & 2-Column Part 6 Passages ----------
  function renderDirections() {
    const meta = window.TEST_META;
    if (!meta || !directionsCard) return;

    const introHtml = (meta.readingIntro || [])
      .map((p) => `<p class="directions-intro">${escapeHtml(p)}</p>`)
      .join("");

    directionsCard.innerHTML = `
      <h2 class="directions-section-title">${escapeHtml(meta.sectionTitle || "READING TEST")}</h2>
      ${introHtml}
      <hr class="directions-divider" />
      <h3 class="directions-part-title">${escapeHtml(meta.partTitle || "PART 6")} (Questions ${Q_START}–${Q_END})</h3>
      <p class="directions-text">${escapeHtml(meta.directions || "")}</p>
    `;
  }

  function focusQuestionCard(qNum) {
    const card = document.getElementById(`question-${qNum}`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.remove("flash-focus");
    void card.offsetWidth;
    card.classList.add("flash-focus");
    setTimeout(() => card.classList.remove("flash-focus"), 1200);
  }

  function buildPassageBodyWithBlanks(rawPassage, currentAnswers) {
    const bodyEl = document.createElement("div");
    bodyEl.className = "passage-body";
    const text = String(rawPassage || "");
    const regex = /---\s*\[(1[34]\d)\]\s*---/g;
    let lastIdx = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        bodyEl.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
      }
      const qNum = Number(match[1]);
      const chosen = currentAnswers[qNum] || currentAnswers[String(qNum)] || null;
      const tag = document.createElement("button");
      tag.type = "button";
      tag.id = `blank-tag-${qNum}`;
      tag.className = `blank-inline-tag${chosen ? " has-answer" : ""}`;
      tag.title = `Nhấn để chuyển tới Câu ${qNum}`;
      tag.textContent = chosen ? `[${qNum}: (${chosen})]` : `___ [${qNum}] ___`;
      tag.addEventListener("click", () => focusQuestionCard(qNum));
      bodyEl.appendChild(tag);
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < text.length) {
      bodyEl.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
    return bodyEl;
  }

  function updateBlankTag(qNum, chosen) {
    const tag = document.getElementById(`blank-tag-${qNum}`);
    if (!tag) return;
    tag.classList.toggle("has-answer", Boolean(chosen));
    tag.textContent = chosen ? `[${qNum}: (${chosen})]` : `___ [${qNum}] ___`;
  }

  function renderCurrentTest() {
    const test = testsById[currentTestId];
    if (!test) return;

    const currentAnswers = answersByTest[currentTestId] || {};
    const sub = submissionsByTest[currentTestId];
    const isSubmitted = Boolean(sub);

    activeTestBadge.textContent = test.title;
    submitTestLabel.textContent = test.title;

    renderDirections();
    passagesContainer.innerHTML = "";
    questionNavPills.innerHTML = "";

    (test.passages || []).forEach((group) => {
      const pCard = document.createElement("section");
      pCard.className = "passage-card";
      pCard.id = `passage-${group.id}`;

      const pHeader = document.createElement("div");
      pHeader.className = "passage-header";
      pHeader.innerHTML = `
        <span class="passage-title">${escapeHtml(group.title || `Questions ${group.range}`)}</span>
        <span class="passage-type">${escapeHtml(group.type || "Part 6 Passage")}</span>
      `;
      pCard.appendChild(pHeader);

      const pGrid = document.createElement("div");
      pGrid.className = "passage-grid";

      const pBody = buildPassageBodyWithBlanks(group.passage, currentAnswers);
      pGrid.appendChild(pBody);

      const qList = document.createElement("div");
      qList.className = "questions-list";

      (group.questions || []).forEach((q) => {
        const qNum = q.number;

        // Quick-jump pill
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "q-pill";
        pill.id = `pill-${qNum}`;
        pill.textContent = String(qNum);
        pill.addEventListener("click", () => focusQuestionCard(qNum));
        questionNavPills.appendChild(pill);

        // Question card
        const qItem = document.createElement("article");
        qItem.className = "question-item";
        qItem.id = `question-${qNum}`;

        const promptEl = document.createElement("div");
        promptEl.className = "question-prompt";
        promptEl.innerHTML = `<span class="question-num">${qNum}.</span> ${escapeHtml(q.prompt || `Chọn đáp án điền vào chỗ trống [${qNum}]`)}`;
        qItem.appendChild(promptEl);

        const optionsList = document.createElement("div");
        optionsList.className = "options-list";

        ["A", "B", "C", "D"].forEach((letter) => {
          const optText = (q.options && q.options[letter]) || "";
          const optLabel = document.createElement("label");
          optLabel.className = `option-label${isSubmitted ? " locked" : ""}`;
          optLabel.id = `opt-${qNum}-${letter}`;

          const radio = document.createElement("input");
          radio.type = "radio";
          radio.name = `q_${currentTestId}_${qNum}`;
          radio.value = letter;
          radio.checked = (currentAnswers[qNum] || currentAnswers[String(qNum)]) === letter;
          radio.disabled = isSubmitted;
          radio.addEventListener("change", () => {
            if (submissionsByTest[currentTestId]) return;
            answersByTest[currentTestId][qNum] = letter;
            updateBlankTag(qNum, letter);
            // Persist draft immediately to localStorage on every single selection!
            saveStudentSession();
            renderTestSelector();
            updateProgress(true);
          });

          const textSpan = document.createElement("span");
          textSpan.textContent = `(${letter}) ${optText}`;

          optLabel.appendChild(radio);
          optLabel.appendChild(textSpan);
          optionsList.appendChild(optLabel);
        });

        const feedbackEl = document.createElement("div");
        feedbackEl.className = "question-feedback hidden";
        feedbackEl.id = `feedback-${qNum}`;

        qItem.appendChild(optionsList);
        qItem.appendChild(feedbackEl);
        qList.appendChild(qItem);
      });

      pGrid.appendChild(qList);
      pCard.appendChild(pGrid);
      passagesContainer.appendChild(pCard);
    });

    if (isSubmitted) {
      const wrongCount = (sub.total || TOTAL) - sub.score;
      resultTestTitle.textContent = `KẾT QUẢ ${test.title.toUpperCase()}`;
      resultTestName.textContent = test.title;
      finalScoreEl.textContent = sub.score;
      finalTotalEl.textContent = sub.total;
      finalPercentEl.textContent = `${sub.percentage}%`;
      if (finalRightCountEl) finalRightCountEl.textContent = sub.score;
      if (finalWrongCountEl) finalWrongCountEl.textContent = wrongCount;
      resultStudentNameEl.textContent = sub.name;
      saveStatusTextEl.textContent = sub.saveStatus || "Đã tự động lưu bài làm trên trình duyệt.";
      cloudStatusBadge.classList.remove("is-draft-saved");
      cloudStatusBadge.textContent = "Đã nộp bài";
      resultBanner.classList.remove("hidden");
      submitBar.classList.add("hidden");
      updateProgress(false);
      applyRightWrongOnlyUI(test, currentAnswers);
    } else {
      resultBanner.classList.add("hidden");
      submitBar.classList.remove("hidden");
      const draftCount = Object.keys(currentAnswers).length;
      if (draftCount > 0) {
        cloudStatusBadge.classList.add("is-draft-saved");
        cloudStatusBadge.textContent = `✓ Đã lưu nháp (${draftCount}/${TOTAL})`;
      } else {
        cloudStatusBadge.classList.remove("is-draft-saved");
        cloudStatusBadge.textContent = "Sẵn sàng";
      }
      updateProgress(false);
    }

    refreshStartGate();
  }

  function refreshStartGate() {
    if (!EF) return;
    const test = testsById[currentTestId];
    const isSubmitted = Boolean(submissionsByTest[currentTestId]);
    const draftCount = Object.keys(answersByTest[currentTestId] || {}).length;
    const label = test ? test.title : currentTestId;
    // If student already started timer OR had restored draft answers before reload, keep test open (and resume timer if needed)
    if (!isSubmitted && draftCount > 0 && !EF.isStarted(currentTestId)) {
      EF.startTimer(currentTestId);
    }
    EF.syncStartGate({
      isActiveOrDone: isSubmitted || EF.isStarted(currentTestId),
      badge: `${APP_TITLE} • ${label.toUpperCase()}`,
      title: `Sẵn sàng làm ${label}`,
      subtitle: `${label} gồm 4 đoạn văn với 16 câu hỏi (Câu ${Q_START}–${Q_END}). Nhấn Bắt đầu làm bài để mở đề; mọi đáp án bạn chọn đều được tự động lưu nháp ngay lập tức.`,
      chips: [`Học viên: ${studentName || "Chưa nhập"}`, label, `16 câu (${Q_START}–${Q_END})`],
      buttonText: `▶ Bắt đầu làm bài (${label})`,
      onStart: () => {
        EF.startTimer(currentTestId);
        saveStudentSession();
        refreshStartGate();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  // Applies grading UI according to cloud grading mode (show_answers | right_wrong_only | score_only)
  function applyRightWrongOnlyUI(test, chosenAnswers) {
    const mode = EF && EF.getGradingMode ? EF.getGradingMode(test.id) : "right_wrong_only";
    const keyMap = test.answerKey || {};
    getFlatQuestions(test).forEach((q) => {
      const qNum = q.number;
      const chosen = chosenAnswers[qNum] || chosenAnswers[String(qNum)] || null;
      const correct = keyMap[String(qNum)] || keyMap[qNum] || "";
      const isRight = Boolean(chosen && correct && chosen === correct);

      document.querySelectorAll(`input[name="q_${test.id}_${qNum}"]`).forEach((inp) => {
        inp.disabled = true;
      });
      ["A", "B", "C", "D"].forEach((letter) => {
        const lbl = document.getElementById(`opt-${qNum}-${letter}`);
        if (lbl) {
          lbl.classList.add("locked");
          lbl.classList.remove("chosen-correct", "chosen-wrong", "correct-answer", "wrong-selected");
        }
      });

      const card = document.getElementById(`question-${qNum}`);
      if (card) card.classList.remove("is-correct", "is-wrong");

      const pill = document.getElementById(`pill-${qNum}`);
      if (pill) pill.classList.remove("answered", "correct", "wrong");

      const blankTag = document.getElementById(`blank-tag-${qNum}`);
      const fb = document.getElementById(`feedback-${qNum}`);

      if (mode === "score_only") {
        if (pill) pill.classList.toggle("answered", Boolean(chosen));
        if (blankTag) {
          blankTag.classList.remove("is-correct", "is-wrong");
          blankTag.classList.toggle("has-answer", Boolean(chosen));
          blankTag.textContent = chosen ? `[${qNum}: (${chosen})]` : `[${qNum}: —]`;
        }
        if (fb) {
          fb.textContent = "";
          fb.classList.add("hidden");
        }
        return;
      }

      if (card) card.classList.add(isRight ? "is-correct" : "is-wrong");
      if (pill) pill.classList.add(isRight ? "correct" : "wrong");

      if (blankTag) {
        blankTag.classList.remove("has-answer", "is-correct", "is-wrong");
        blankTag.classList.add(isRight ? "is-correct" : "is-wrong");
        blankTag.textContent = chosen
          ? `${isRight ? "✓" : "✗"} [${qNum}: (${chosen})]`
          : `✗ [${qNum}: —]`;
      }

      if (mode === "show_answers") {
        const correctLbl = document.getElementById(`opt-${qNum}-${correct}`);
        if (correctLbl) correctLbl.classList.add("correct-answer");
        if (!isRight && chosen) {
          const wrongLbl = document.getElementById(`opt-${qNum}-${chosen}`);
          if (wrongLbl) wrongLbl.classList.add("wrong-selected");
        }
        if (fb) {
          fb.classList.remove("hidden");
          fb.textContent = isRight
            ? `✓ Chính xác (${correct})`
            : chosen
              ? `✗ Bạn chọn (${chosen}) — Đáp án đúng: (${correct})`
              : `✗ Chưa chọn — Đáp án đúng: (${correct})`;
        }
      } else {
        if (chosen) {
          const chosenLbl = document.getElementById(`opt-${qNum}-${chosen}`);
          if (chosenLbl) {
            chosenLbl.classList.add(isRight ? "chosen-correct" : "chosen-wrong");
          }
        }
        if (fb) {
          fb.classList.remove("hidden");
          fb.textContent = isRight
            ? `✓ Đúng — Bạn chọn (${chosen})`
            : chosen
              ? `✗ Sai — Bạn chọn (${chosen})`
              : "✗ Sai — Chưa chọn đáp án";
        }
      }
    });

    const noteEl = document.querySelector("#resultBanner .muted-note");
    if (noteEl) {
      noteEl.textContent =
        mode === "score_only"
          ? "Chế độ hiện tại chỉ hiển thị tổng điểm bài làm."
          : mode === "show_answers"
            ? "Kéo xuống để đối chiếu đáp án chi tiết: câu đúng tô xanh, câu sai tô đỏ kèm đáp án đúng."
            : "Kéo xuống để xem câu Đúng/Sai (đáp án đúng đang được ẩn).";
    }
  }

  function updateProgress(showDraftToast) {
    const currentAnswers = answersByTest[currentTestId] || {};
    const isSubmitted = Boolean(submissionsByTest[currentTestId]);
    const count = Object.keys(currentAnswers).length;
    answeredCountEl.textContent = count;
    answeredCountBottomEl.textContent = count;
    progressFill.style.width = `${Math.round((count / TOTAL) * 100)}%`;

    if (showDraftToast && !isSubmitted) {
      cloudStatusBadge.classList.add("is-draft-saved");
      cloudStatusBadge.textContent = `✓ Đã tự động lưu nháp (${count}/${TOTAL})`;
    }

    if (isSubmitted) return;
    for (let num = Q_START; num <= Q_END; num++) {
      const pill = document.getElementById(`pill-${num}`);
      if (pill) {
        pill.classList.toggle("answered", Boolean(currentAnswers[num] || currentAnswers[String(num)]));
      }
    }
  }

  // ---------- Submit & Grade ----------
  submitTestBtn.addEventListener("click", async () => {
    if (!studentName) {
      nameModal.classList.remove("hidden");
      return;
    }
    if (!unlockedTestIds.has(currentTestId)) {
      showLockedMessage("Đề thi này hiện đang khóa.");
      return;
    }
    if (submissionsByTest[currentTestId]) return;

    const test = testsById[currentTestId];
    const currentAnswers = { ...(answersByTest[currentTestId] || {}) };
    const answered = Object.keys(currentAnswers).length;

    if (answered < TOTAL) {
      const ok = confirm(`Bạn mới trả lời ${answered}/${TOTAL} câu của ${test.title}. Bạn vẫn muốn nộp bài chứ?`);
      if (!ok) return;
    }

    const flatQuestions = getFlatQuestions(test);
    const keyMap = test.answerKey || {};
    let score = 0;
    flatQuestions.forEach((q) => {
      const chosen = currentAnswers[q.number] || currentAnswers[String(q.number)] || null;
      const correct = keyMap[String(q.number)] || keyMap[q.number] || "";
      if (chosen && correct && chosen === correct) {
        score++;
      }
    });

    applyRightWrongOnlyUI(test, currentAnswers);

    const submittedTestId = currentTestId;
    const durationSeconds = EF ? EF.getElapsedSeconds(submittedTestId) : 0;
    const durationFormatted = EF ? EF.formatDuration(durationSeconds) : "";
    if (EF) EF.clearTimer(submittedTestId);

    const questionDetails = EF ? EF.buildQuestionDetails(flatQuestions, currentAnswers, keyMap) : [];

    const wrongCount = TOTAL - score;
    const percentage = Math.round((score / TOTAL) * 100);
    const adminLabel = getAdminTestLabel(test);
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      testId: test.id,
      studentTestTitle: test.title,
      testTitle: adminLabel,
      name: studentName,
      score,
      wrongCount,
      total: TOTAL,
      percentage,
      durationSeconds,
      durationFormatted,
      sheet: SHEET_NAME,
      timestamp: new Date().toISOString(),
      source: "Local"
    };

    submissionsByTest[submittedTestId] = {
      ...entry,
      selectedAnswers: currentAnswers,
      saveStatus: "Đã tự động lưu bài làm • Đang đồng bộ Google Sheets..."
    };

    saveLocalResult(entry);
    saveStudentSession();
    renderTestSelector();

    resultTestTitle.textContent = `KẾT QUẢ ${test.title.toUpperCase()}`;
    resultTestName.textContent = test.title;
    finalScoreEl.textContent = score;
    finalTotalEl.textContent = TOTAL;
    finalPercentEl.textContent = `${percentage}%`;
    if (finalRightCountEl) finalRightCountEl.textContent = score;
    if (finalWrongCountEl) finalWrongCountEl.textContent = wrongCount;
    resultStudentNameEl.textContent = studentName;
    saveStatusTextEl.textContent = submissionsByTest[submittedTestId].saveStatus;
    cloudStatusBadge.classList.remove("is-draft-saved");
    resultBanner.classList.remove("hidden");
    submitBar.classList.add("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });

    const baseUrl = getAppsScriptUrl();
    if (baseUrl) {
      cloudStatusBadge.textContent = "Đang đồng bộ...";
      try {
        const res = await fetch(buildSheetSyncUrl(baseUrl), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            ...entry,
            examLabel: `${APP_TITLE} — ${adminLabel}`,
            questionDetails
          })
        });
        const respData = await res.json().catch(() => null);
        const ok = res.ok && (!respData || respData.status === "ok" || respData.result === "success");
        const msg = ok
          ? "Đã tự động lưu bài làm trên trình duyệt & đồng bộ Google Sheets."
          : "Đã tự động lưu bài làm trên trình duyệt (Google Sheets phản hồi lỗi đồng bộ).";
        if (ok) markLocalEntrySynced(entry.id);
        if (submissionsByTest[submittedTestId]) {
          submissionsByTest[submittedTestId].saveStatus = msg;
          saveStudentSession();
        }
        if (currentTestId === submittedTestId) {
          saveStatusTextEl.textContent = msg;
          cloudStatusBadge.textContent = ok ? "Đã nộp bài" : "Đã lưu cục bộ";
        }
      } catch {
        const msg = "Đã tự động lưu bài làm trên trình duyệt (lỗi kết nối Google Sheets).";
        if (submissionsByTest[submittedTestId]) {
          submissionsByTest[submittedTestId].saveStatus = msg;
          saveStudentSession();
        }
        if (currentTestId === submittedTestId) {
          saveStatusTextEl.textContent = msg;
          cloudStatusBadge.textContent = "Đã lưu cục bộ";
        }
      }
    } else {
      const msg = "Đã tự động lưu bài làm trên trình duyệt này.";
      if (submissionsByTest[submittedTestId]) {
        submissionsByTest[submittedTestId].saveStatus = msg;
        saveStudentSession();
      }
      saveStatusTextEl.textContent = msg;
      cloudStatusBadge.textContent = "Đã nộp bài";
    }
  });

  retakeBtn.addEventListener("click", () => {
    const test = testsById[currentTestId];
    const label = test ? test.title : "đề này";
    if (!confirm(`Bạn muốn xóa bài làm đã lưu của ${label} để làm lại từ đầu chứ?`)) return;
    answersByTest[currentTestId] = {};
    submissionsByTest[currentTestId] = null;
    if (EF) EF.clearTimer(currentTestId);
    saveStudentSession();
    renderTestSelector();
    renderCurrentTest();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ---------- Admin Authentication & Scoreboard ----------
  function extractCloudRowsFromPayload(data) {
    if (!data || data.status !== "ok" || !Array.isArray(data.results)) return null;
    if (!data.configSupported) {
      cloudConfigSupported = false;
      if (configUpgradeNotice && adminUnlocked) configUpgradeNotice.classList.remove("hidden");
    } else {
      cloudConfigSupported = true;
      if (configUpgradeNotice) configUpgradeNotice.classList.add("hidden");
    }
    const rows = data.multiTab
      ? data.results
      : data.results.filter((r) => Number(r.total) === TOTAL);
    return rows.map((r) => ({ ...r, source: "Cloud" }));
  }

  function mergeAndCacheResults(cloud) {
    const local = getLocalResults();
    const localById = {};
    local.forEach((item) => {
      if (item.id) localById[item.id] = item;
    });

    const seen = new Set();
    const merged = [];
    [...cloud, ...local].forEach((item) => {
      const key = item.id || `${item.testTitle || ""}-${item.name}-${item.timestamp}`;
      if (!seen.has(key)) {
        seen.add(key);
        const loc = item.id ? localById[item.id] : null;
        merged.push({
          ...item,
          testTitle: normalizeAdminTestLabel(item.testTitle || (loc && loc.testTitle), item.testId || (loc && loc.testId))
        });
      }
    });

    merged.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    cachedResults = merged;
    renderAdminTable();
  }

  adminPasscodeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = adminPasscodeInput.value.trim();
    if (!entered) return;

    const baseUrl = getAppsScriptUrl();
    if (!baseUrl) {
      passcodeError.textContent = "Chưa cấu hình URL Google Apps Script để xác thực.";
      passcodeError.classList.remove("hidden");
      return;
    }

    const submitBtn = adminPasscodeForm.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang xác thực...";
    passcodeError.classList.add("hidden");

    try {
      const res = await fetch(`${buildSheetSyncUrl(baseUrl)}&passcode=${encodeURIComponent(entered)}&_t=${Date.now()}`);
      const data = await res.json();
      if (data && data.status === "ok" && Array.isArray(data.results)) {
        adminUnlocked = true;
        adminSessionPasscode = entered;
        adminPasscodeInput.value = "";
        adminLockCard.classList.add("hidden");
        adminDashboard.classList.remove("hidden");
        appsScriptUrlInput.value = baseUrl;
        renderAdminUnlockManager();
        fetchCloudUnlockedConfig();
        const cloudRows = extractCloudRowsFromPayload(data) || [];
        if (EF) EF.onAdminUnlocked(entered, data);
        mergeAndCacheResults(cloudRows);
      } else {
        passcodeError.textContent = "Passcode không đúng. Vui lòng thử lại.";
        passcodeError.classList.remove("hidden");
      }
    } catch {
      passcodeError.textContent = "Không thể kết nối máy chủ xác thực Google Sheets. Vui lòng thử lại.";
      passcodeError.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  lockAdminBtn.addEventListener("click", () => {
    adminUnlocked = false;
    adminSessionPasscode = "";
    cachedResults = [];
    if (EF) EF.onAdminLocked();
    adminDashboard.classList.add("hidden");
    adminLockCard.classList.remove("hidden");
  });

  function renderAdminUnlockManager() {
    if (!adminUnlockGrid) return;
    adminUnlockGrid.innerHTML = "";

    const nextLocked = testsList.find((t) => !unlockedTestIds.has(t.id));
    if (nextLocked) {
      unlockNextBtn.disabled = false;
      unlockNextBtn.textContent = `🔓 Mở khóa tiếp theo (${getAdminTestLabel(nextLocked)})`;
    } else {
      unlockNextBtn.disabled = true;
      unlockNextBtn.textContent = `✓ Đã mở khóa đủ Test 1 – Test ${testsList.length}`;
    }

    testsList.forEach((t, idx) => {
      const isOpen = unlockedTestIds.has(t.id);
      const adminLabel = getAdminTestLabel(t);
      const item = document.createElement("div");
      item.className = `unlock-item${isOpen ? " is-open" : ""}`;

      const topRow = document.createElement("div");
      topRow.className = "unlock-item-top";
      topRow.innerHTML = `
        <span class="unlock-badge ${isOpen ? "open" : "closed"}">${isOpen ? "Đang mở" : "Đang khóa 🔒"}</span>
        <span class="unlock-test-name">${escapeHtml(t.title)}</span>
        <span class="unlock-source-sub">${escapeHtml(t.sourceExam || adminLabel)}</span>
      `;
      item.appendChild(topRow);

      if (t.id === "test1") {
        const fixedBtn = document.createElement("button");
        fixedBtn.type = "button";
        fixedBtn.className = "btn btn-sm btn-secondary";
        fixedBtn.disabled = true;
        fixedBtn.textContent = "Mở mặc định";
        item.appendChild(fixedBtn);
      } else {
        const prevTest = testsList[idx - 1];
        const prevOpen = prevTest ? unlockedTestIds.has(prevTest.id) : true;

        const actionBtn = document.createElement("button");
        actionBtn.type = "button";
        if (isOpen) {
          actionBtn.className = "btn btn-sm btn-outline";
          actionBtn.textContent = `Khóa ${t.title}`;
          actionBtn.addEventListener("click", () => {
            const keep = testsList
              .slice(0, idx)
              .map((x) => x.id)
              .filter((id) => unlockedTestIds.has(id));
            saveUnlockedConfigToCloud(keep);
          });
        } else {
          actionBtn.className = `btn btn-sm ${prevOpen ? "btn-primary" : "btn-secondary"}`;
          actionBtn.textContent = prevOpen ? `🔓 Mở khóa ${t.title}` : `Mở tuần tự đến ${t.title}`;
          actionBtn.addEventListener("click", () => {
            const openUpToHere = testsList.slice(0, idx + 1).map((x) => x.id);
            saveUnlockedConfigToCloud(openUpToHere);
          });
        }
        item.appendChild(actionBtn);
      }

      adminUnlockGrid.appendChild(item);
    });
  }

  unlockNextBtn.addEventListener("click", () => {
    const nextIdx = testsList.findIndex((t) => !unlockedTestIds.has(t.id));
    if (nextIdx !== -1) {
      const openUpToNext = testsList.slice(0, nextIdx + 1).map((x) => x.id);
      saveUnlockedConfigToCloud(openUpToNext);
    }
  });

  resetToTest1Btn.addEventListener("click", () => {
    saveUnlockedConfigToCloud(["test1"]);
  });

  async function loadAdminResults() {
    if (!adminUnlocked || !adminSessionPasscode) return;
    if (!cachedResults.length) mergeAndCacheResults([]);
    let cloud = [];
    const baseUrl = getAppsScriptUrl();

    if (baseUrl) {
      try {
        const res = await fetch(
          `${buildSheetSyncUrl(baseUrl)}&passcode=${encodeURIComponent(adminSessionPasscode)}&_t=${Date.now()}`
        );
        const data = await res.json();
        if (data && data.status === "unauthorized") {
          lockAdminBtn.click();
          return;
        }
        const rows = extractCloudRowsFromPayload(data);
        if (rows !== null) {
          cloud = rows;
          if (EF) EF.applyCloudMetadata(data);
        }
      } catch {
        // Fallback to local cache
      }
    }

    mergeAndCacheResults(cloud);
  }

  function renderAdminTable() {
    const filterTest = adminTestFilter.value;
    const q = adminSearchInput.value.trim().toLowerCase();

    const filtered = cachedResults.filter((r) => {
      const label = normalizeAdminTestLabel(r.testTitle, r.testId);
      const matchTest = filterTest === "ALL" || label === filterTest;
      const matchName = String(r.name || "").toLowerCase().includes(q);
      return matchTest && matchName;
    });

    statTotalCount.textContent = filtered.length;
    if (filtered.length > 0) {
      const sum = filtered.reduce((acc, r) => acc + Number(r.score || 0), 0);
      const max = Math.max(...filtered.map((r) => Number(r.score || 0)));
      statAvgScore.textContent = `${(sum / filtered.length).toFixed(1)} / ${TOTAL}`;
      statMaxScore.textContent = `${max} / ${TOTAL}`;
    } else {
      statAvgScore.textContent = `0 / ${TOTAL}`;
      statMaxScore.textContent = `0 / ${TOTAL}`;
    }

    if (filtered.length === 0) {
      resultsTableBody.innerHTML = `<tr><td colspan="8" class="empty-cell">Chưa có dữ liệu bài làm phù hợp.</td></tr>`;
      return;
    }

    resultsTableBody.innerHTML = filtered
      .map((r, idx) => {
        const dateStr = new Date(r.timestamp).toLocaleString("vi-VN");
        const pct = r.percentage ?? Math.round((Number(r.score) / TOTAL) * 100);
        const testLabel = normalizeAdminTestLabel(r.testTitle, r.testId);
        const dur =
          r.durationFormatted || (EF && r.durationSeconds ? EF.formatDurationCompact(r.durationSeconds) : "—");
        return `
          <tr>
            <td>${idx + 1}</td>
            <td><span class="test-pill-cell">${escapeHtml(testLabel)}</span></td>
            <td><strong>${escapeHtml(r.name)}</strong></td>
            <td><strong>${r.score} / ${r.total || TOTAL}</strong></td>
            <td>${pct}%</td>
            <td>${escapeHtml(dur)}</td>
            <td>${escapeHtml(dateStr)}</td>
            <td>${escapeHtml(r.source || "Local")}</td>
          </tr>
        `;
      })
      .join("");
  }

  adminTestFilter.addEventListener("change", renderAdminTable);
  adminSearchInput.addEventListener("input", renderAdminTable);
  refreshResultsBtn.addEventListener("click", () => {
    fetchCloudUnlockedConfig();
    loadAdminResults();
  });

  clearLocalBtn.addEventListener("click", () => {
    if (confirm("Xóa toàn bộ kết quả lưu cục bộ trên trình duyệt này?")) {
      localStorage.removeItem(STORAGE_KEY_RESULTS);
      loadAdminResults();
    }
  });

  exportCsvBtn.addEventListener("click", () => {
    const filterTest = adminTestFilter.value;
    const q = adminSearchInput.value.trim().toLowerCase();
    const rowsToExport = cachedResults.filter((r) => {
      const label = normalizeAdminTestLabel(r.testTitle, r.testId);
      const matchTest = filterTest === "ALL" || label === filterTest;
      const matchName = String(r.name || "").toLowerCase().includes(q);
      return matchTest && matchName;
    });

    if (rowsToExport.length === 0) {
      alert("Chưa có dữ liệu để xuất.");
      return;
    }

    const header = [
      "STT",
      "Bai Test (ETS 2026)",
      "Ho ten",
      "Diem",
      "Tong cau",
      "Ti le (%)",
      "Thoi luong",
      "Thoi gian",
      "Nguon"
    ];
    const rows = rowsToExport.map((r, i) => [
      i + 1,
      sanitizeCsvCell(normalizeAdminTestLabel(r.testTitle, r.testId)),
      sanitizeCsvCell(r.name || ""),
      r.score,
      r.total || TOTAL,
      r.percentage ?? Math.round((Number(r.score) / TOTAL) * 100),
      sanitizeCsvCell(
        r.durationFormatted || (EF && r.durationSeconds ? EF.formatDurationCompact(r.durationSeconds) : "")
      ),
      sanitizeCsvCell(new Date(r.timestamp).toLocaleString("vi-VN")),
      sanitizeCsvCell(r.source || "Local")
    ]);
    const csv = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toeic-part6-practice-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  saveSyncUrlBtn.addEventListener("click", () => {
    const val = appsScriptUrlInput.value.trim();
    if (val) {
      localStorage.setItem(STORAGE_KEY_SYNC_URL, val);
      syncSaveMsg.textContent = "Đã lưu URL Google Apps Script. Đang tải lại dữ liệu...";
    } else {
      localStorage.removeItem(STORAGE_KEY_SYNC_URL);
      syncSaveMsg.textContent = "Đã xóa URL cấu hình cục bộ (dùng mặc định từ config.js).";
    }
    fetchCloudUnlockedConfig();
    loadAdminResults();
  });

  copyGasCodeBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.TOEIC_SHARED_GAS_CODE || "");
      syncSaveMsg.textContent =
        "✓ Đã sao chép mã Code.gs v4.2 mới nhất (hỗ trợ Email thông báo, Thời lượng, Mở khóa đề & Đa tab)!";
    } catch {
      syncSaveMsg.textContent =
        "Không thể sao chép tự động. Vui lòng mở file google-apps-script/Code.gs trong mã nguồn.";
    }
  });

  // Initialize
  if (EF && EF.onGradingModesUpdated) {
    EF.onGradingModesUpdated(() => {
      const test = testsById[currentTestId];
      const sub = submissionsByTest[currentTestId];
      if (test && sub) {
        applyRightWrongOnlyUI(test, sub.selectedAnswers || {});
      }
    });
  }
  loadCachedUnlocked();
  loadStudentSession();
  renderTestSelector();
  renderCurrentTest();
  fetchCloudUnlockedConfig();
})();
