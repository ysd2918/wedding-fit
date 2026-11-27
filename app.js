(function () {
  "use strict";

  const STORAGE_KEY = "wedding_fit_coach_v2_state";
  const GIST_META_KEY = "wedding_fit_coach_v2_gist";

  let memoryFallbackState = null;

  function getDefaultTodayStr() {
    const now = new Date();
    const todayStr = CoachEngine.formatDate(now);
    if (todayStr < CoachEngine.PROFILE.startDate) return CoachEngine.PROFILE.startDate;
    if (todayStr > CoachEngine.PROFILE.weddingDate) return CoachEngine.PROFILE.weddingDate;
    return todayStr;
  }

  function createInitialState() {
    return {
      settings: {
        tennisDay: 4,
        targetWaist: 82.5,
        defaultDietMode: "168"
      },
      logs: {},
      overrides: {},
      checks: {},
      chats: {}
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      return Object.assign(createInitialState(), parsed);
    } catch (e) {
      return memoryFallbackState || createInitialState();
    }
  }

  function saveState(nextState) {
    memoryFallbackState = nextState;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (e) {
      console.warn("로컬 저장소 접근 제한으로 메모리 모드로 유지됩니다.", e);
    }
  }

  function encodeUtf8Base64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return window.btoa(bin);
  }

  function decodeUtf8Base64(b64) {
    const bin = window.atob(b64.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // fallback below
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (err) {
      return false;
    }
  }

  let state = loadState();
  let activeDate = getDefaultTodayStr();
  let currentPlan = null;

  const el = function (id) {
    return document.getElementById(id);
  };

  function setSegValue(groupId, val) {
    const group = el(groupId);
    if (!group) return;
    const btns = group.querySelectorAll(".seg-btn");
    btns.forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-val") === val);
    });
  }

  function getSegValue(groupId, fallback) {
    const group = el(groupId);
    if (!group) return fallback;
    const active = group.querySelector(".seg-btn.active");
    return active ? active.getAttribute("data-val") : fallback;
  }

  function bindSegGroups() {
    ["dietStatusGroup", "alcoholStatusGroup", "workoutDoneGroup", "fatigueGroup"].forEach(function (gid) {
      const group = el(gid);
      if (!group) return;
      group.addEventListener("click", function (ev) {
        const btn = ev.target.closest(".seg-btn");
        if (!btn) return;
        setSegValue(gid, btn.getAttribute("data-val"));
      });
    });
  }

  function ensureInitialChat(dateStr, plan) {
    if (!state.chats) state.chats = {};
    if (!state.chats[dateStr] || state.chats[dateStr].length === 0) {
      const alertInfo = CoachEngine.getMeasureAlertInfo(dateStr);
      let greet = "[오늘의 코칭 브리핑]\n" + plan.coachBriefing;
      if (alertInfo.show && alertInfo.type === "tomorrow_eve") {
        greet += "\n\n※ 알림: 내일 아침은 체중·복부 둘레 공식 측정일입니다. 오늘 밤 자기 전 줄자를 미리 챙겨두세요.";
      }
      state.chats[dateStr] = [{ role: "coach", text: greet }];
      saveState(state);
    }
  }

  function appendChatMessage(dateStr, role, text) {
    if (!state.chats[dateStr]) state.chats[dateStr] = [];
    state.chats[dateStr].push({ role: role, text: text });
    saveState(state);
    renderChat(dateStr);
  }

  function renderChat(dateStr) {
    const box = el("chatMessages");
    box.innerHTML = "";
    const list = (state.chats && state.chats[dateStr]) || [];
    list.forEach(function (m) {
      const div = document.createElement("div");
      div.className = "msg " + (m.role === "user" ? "msg-user" : "msg-coach");
      div.textContent = m.text;
      box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
  }

  function renderAll() {
    currentPlan = CoachEngine.generateDailyPlan(activeDate, state);
    const stats = CoachEngine.computeStats(state, activeDate);

    // 1. Header
    const dDay = currentPlan.dDay;
    el("dDayBadge").textContent = dDay > 0 ? "D-" + dDay : dDay === 0 ? "D-Day" : "D+" + Math.abs(dDay);
    el("phaseBadge").textContent = currentPlan.phase.label;
    el("activeDateDisplay").textContent = CoachEngine.formatDateWithDay(activeDate);

    el("currentStatsSummary").textContent =
      stats.latestWeight.toFixed(2) + "kg (평균 " + stats.avgWeight7d.toFixed(2) + ") / " + stats.latestWaist.toFixed(1) + "cm";
    el("targetStatsSummary").textContent =
      stats.targetWeight.toFixed(1) + "kg / " + stats.targetWaist.toFixed(1) + "cm (WHtR " + stats.targetWhtr + ")";

    // 2. Measurement Alert Banner
    const alertInfo = CoachEngine.getMeasureAlertInfo(activeDate);
    const banner = el("measureAlertBanner");
    if (alertInfo.show) {
      banner.classList.remove("hidden");
      el("measureAlertTitle").textContent = alertInfo.title;
      el("measureAlertText").textContent = alertInfo.text;
    } else {
      banner.classList.add("hidden");
    }

    // 3. Plan Card
    el("btnMode168").classList.toggle("active", currentPlan.mode === "168");
    el("btnMode204").classList.toggle("active", currentPlan.mode === "204");
    el("hydrationPlanText").textContent = currentPlan.hydration;
    el("targetMacroText").textContent =
      "목표 " + currentPlan.targetKcal.toLocaleString() + "kcal · 단백질 " + currentPlan.targetProtein + "g";

    const mealUl = el("mealPlanList");
    mealUl.innerHTML = "";
    currentPlan.meals.forEach(function (mealText) {
      const li = document.createElement("li");
      li.textContent = mealText;
      mealUl.appendChild(li);
    });

    el("workoutTitle").textContent = currentPlan.workoutTitle;
    el("workoutIntensityPill").textContent = currentPlan.workoutIntensity;
    el("workoutReasonShort").textContent = currentPlan.workoutReasonShort;

    const checkUl = el("workoutChecklist");
    checkUl.innerHTML = "";
    const dayChecks = (state.checks && state.checks[activeDate]) || {};
    currentPlan.workoutItems.forEach(function (item, idx) {
      const li = document.createElement("li");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!dayChecks[idx];
      cb.addEventListener("change", function () {
        if (!state.checks[activeDate]) state.checks[activeDate] = {};
        state.checks[activeDate][idx] = cb.checked;
        saveState(state);
      });
      const span = document.createElement("span");
      span.textContent = item;
      li.appendChild(cb);
      li.appendChild(span);
      checkUl.appendChild(li);
    });

    // 4. Coaching Chat
    ensureInitialChat(activeDate, currentPlan);
    renderChat(activeDate);

    // 5. Daily Log Form
    const savedLog = (state.logs && state.logs[activeDate]) || null;
    const isDue = CoachEngine.isOfficialMeasureDay(activeDate);
    el("measureDueHint").textContent = isDue ? "오늘 필수 측정일!" : "월·금 공식 측정";

    if (savedLog) {
      el("logSavedBadge").textContent = "기록 완료";
      el("inputWeight").value = savedLog.weight !== null && savedLog.weight !== undefined ? savedLog.weight : "";
      el("inputWaist").value = savedLog.waist !== null && savedLog.waist !== undefined ? savedLog.waist : "";
      el("inputProtein").value = savedLog.protein || 0;
      setSegValue("dietStatusGroup", savedLog.diet || "clean");
      setSegValue("alcoholStatusGroup", savedLog.alcohol || "none");
      setSegValue("workoutDoneGroup", savedLog.workoutDone || "done");
      el("inputWorkoutMemo").value = savedLog.memo || "";
      setSegValue("fatigueGroup", savedLog.fatigue || "normal");
    } else {
      el("logSavedBadge").textContent = "미기록";
      el("inputWeight").value = activeDate === CoachEngine.PROFILE.startDate ? "69.85" : "";
      el("inputWaist").value = activeDate === CoachEngine.PROFILE.startDate ? "88.0" : "";
      el("inputProtein").value = 0;
      setSegValue("dietStatusGroup", "clean");
      setSegValue("alcoholStatusGroup", "none");
      setSegValue("workoutDoneGroup", "done");
      el("inputWorkoutMemo").value = "";
      setSegValue("fatigueGroup", "normal");
    }

    // 6. Settings & Summary Table
    el("settingTennisDay").value = String(state.settings.tennisDay !== undefined ? state.settings.tennisDay : 4);
    el("settingTargetWaist").value = state.settings.targetWaist || 82.5;
    renderSummaryTable();
  }

  function renderSummaryTable() {
    const container = el("weeklySummaryContainer");
    const keys = Object.keys(state.logs || {}).sort().reverse();
    if (keys.length === 0) {
      container.innerHTML = '<p class="help-text">아직 저장된 일일 기록이 없습니다. 오늘 저녁 첫 기록을 남겨보세요.</p>';
      return;
    }

    let html =
      '<table class="summary-table"><thead><tr><th>날짜</th><th>체중/둘레</th><th>단백질</th><th>식단·음주·운동</th></tr></thead><tbody>';

    keys.slice(0, 14).forEach(function (d) {
      const l = state.logs[d];
      const wText = (l.weight ? l.weight + "kg" : "-") + " / " + (l.waist ? l.waist + "cm" : "-");
      const pText = (l.protein || 0) + "g";
      const dietMap = { clean: "클린", moderate: "보통", overeat: "과식" };
      const alcMap = { none: "무음주", light: "선방", heavy: "과음" };
      const woMap = { done: "완수", partial: "일부", skipped: "휴식" };
      const statusText = [dietMap[l.diet] || "-", alcMap[l.alcohol] || "-", woMap[l.workoutDone] || "-"].join(" · ");
      html += "<tr><td>" + d.slice(5) + "</td><td>" + wText + "</td><td>" + pText + "</td><td>" + statusText + "</td></tr>";
    });

    html += "</tbody></table>";
    container.innerHTML = html;
  }

  function handleDietModeSwitch(mode) {
    if (!state.overrides[activeDate]) state.overrides[activeDate] = {};
    state.overrides[activeDate].mode = mode;
    saveState(state);
    renderAll();
  }

  function handleNegotiation(queryText, labelForUser) {
    if (!queryText) return;

    // '취소', '초기화', '원복', '원래' 입력 시 당일 조정 내역만 즉시 복구
    if (
      queryText === "reset_day" ||
      queryText.indexOf("취소") !== -1 ||
      queryText.indexOf("초기화") !== -1 ||
      queryText.indexOf("원래") !== -1 ||
      queryText.indexOf("원복") !== -1
    ) {
      delete state.overrides[activeDate];
      delete state.chats[activeDate];
      saveState(state);
      renderAll();
      appendChatMessage(activeDate, "coach", "오늘 조정 내역을 취소하고 원래 기본 처방으로 되돌렸습니다.");
      return;
    }

    appendChatMessage(activeDate, "user", labelForUser || queryText);
    const result = CoachEngine.negotiatePlan(queryText, activeDate, currentPlan, state);
    if (result.updatedOverride) {
      state.overrides[activeDate] = result.updatedOverride;
      saveState(state);
      renderAll();
    }
    appendChatMessage(activeDate, "coach", result.reply);
  }

  function generateIcsCalendar() {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//WeddingFitCoach//KO",
      "CALSCALE:GREGORIAN"
    ];

    let cursor = CoachEngine.PROFILE.startDate;
    while (cursor <= CoachEngine.PROFILE.weddingDate) {
      if (CoachEngine.isOfficialMeasureDay(cursor)) {
        const prevEve = CoachEngine.addDays(cursor, -1).replace(/-/g, "");
        const morning = cursor.replace(/-/g, "");

        // 전날 밤 21:30 사전 알림
        lines.push(
          "BEGIN:VEVENT",
          "UID:eve-" + morning + "@weddingfit",
          "DTSTART:" + prevEve + "T213000",
          "DTEND:" + prevEve + "T214000",
          "SUMMARY:[웨딩핏] 내일 아침 체중·복부둘레 측정 준비",
          "DESCRIPTION:세면대 앞에 줄자와 체중계를 미리 꺼내두세요.",
          "END:VEVENT"
        );

        // 당일 아침 07:00 측정 알림
        lines.push(
          "BEGIN:VEVENT",
          "UID:morn-" + morning + "@weddingfit",
          "DTSTART:" + morning + "T070000",
          "DTEND:" + morning + "T071000",
          "SUMMARY:[웨딩핏] 공복 체중·배꼽 복부둘레 측정",
          "DESCRIPTION:기상 직후 배변 후 물 마시기 전에 측정해 웹앱에 기록하세요.",
          "END:VEVENT"
        );
      }
      cursor = CoachEngine.addDays(cursor, 1);
    }

    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wedding-fit-measure-alerts.ics";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function loadGistMeta() {
    try {
      const raw = window.localStorage.getItem(GIST_META_KEY);
      if (!raw) return;
      const meta = JSON.parse(raw);
      if (meta.token) el("gistTokenInput").value = meta.token;
      if (meta.gistId) el("gistIdInput").value = meta.gistId;
    } catch (e) {
      // ignore
    }
  }

  function saveGistMeta(token, gistId) {
    try {
      window.localStorage.setItem(GIST_META_KEY, JSON.stringify({ token: token, gistId: gistId }));
    } catch (e) {
      // ignore
    }
  }

  async function saveToGist() {
    const token = el("gistTokenInput").value.trim();
    let gistId = el("gistIdInput").value.trim();
    if (!token) {
      alert("GitHub Personal Access Token(gist 권한)을 먼저 입력해 주세요.");
      return;
    }

    const payload = {
      description: "Wedding Fit Adaptive Coach Backup",
      public: false,
      files: {
        "wedding_fit_state.json": {
          content: JSON.stringify(state, null, 2)
        }
      }
    };

    try {
      const url = gistId ? "https://api.github.com/gists/" + gistId : "https://api.github.com/gists";
      const method = gistId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method: method,
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("GitHub 응답 오류 (" + res.status + ")");
      const data = await res.json();
      gistId = data.id;
      el("gistIdInput").value = gistId;
      saveGistMeta(token, gistId);
      alert("비공개 Gist 백업 완료! 다른 기기에서 Gist ID(" + gistId + ")와 토큰으로 즉시 불러올 수 있습니다.");
    } catch (err) {
      alert("Gist 저장 실패: " + err.message);
    }
  }

  async function loadFromGist() {
    const token = el("gistTokenInput").value.trim();
    const gistId = el("gistIdInput").value.trim();
    if (!token || !gistId) {
      alert("GitHub Token과 Gist ID를 모두 입력해 주세요.");
      return;
    }

    try {
      const res = await fetch("https://api.github.com/gists/" + gistId, {
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json"
        }
      });
      if (!res.ok) throw new Error("GitHub 응답 오류 (" + res.status + ")");
      const data = await res.json();
      const fileObj = data.files && data.files["wedding_fit_state.json"];
      if (!fileObj || !fileObj.content) throw new Error("백업 파일을 찾을 수 없습니다.");
      state = Object.assign(createInitialState(), JSON.parse(fileObj.content));
      saveState(state);
      saveGistMeta(token, gistId);
      renderAll();
      alert("Gist에서 최신 기록을 성공적으로 불러왔습니다.");
    } catch (err) {
      alert("Gist 불러오기 실패: " + err.message);
    }
  }

  function initEvents() {
    bindSegGroups();

    el("btnPrevDay").addEventListener("click", function () {
      activeDate = CoachEngine.addDays(activeDate, -1);
      renderAll();
    });

    el("btnNextDay").addEventListener("click", function () {
      activeDate = CoachEngine.addDays(activeDate, 1);
      renderAll();
    });

    el("btnToday").addEventListener("click", function () {
      activeDate = getDefaultTodayStr();
      renderAll();
    });

    el("btnMode168").addEventListener("click", function () {
      handleDietModeSwitch("168");
    });

    el("btnMode204").addEventListener("click", function () {
      handleDietModeSwitch("204");
    });

    // 단백질 빠른 추가 버튼
    document.querySelectorAll(".btn-quick").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const addVal = Number(btn.getAttribute("data-protein") || 0);
        const curVal = Number(el("inputProtein").value || 0);
        el("inputProtein").value = curVal + addVal;
      });
    });

    el("btnResetProtein").addEventListener("click", function () {
      el("inputProtein").value = 0;
    });

    // 빠른 협상 칩
    el("quickChips").addEventListener("click", function (ev) {
      const chip = ev.target.closest(".chip");
      if (!chip) return;
      const action = chip.getAttribute("data-action");
      handleNegotiation(action, chip.textContent);
    });

    el("btnSendChat").addEventListener("click", function () {
      const val = el("chatInput").value.trim();
      if (!val) return;
      el("chatInput").value = "";
      handleNegotiation(val, val);
    });

    el("chatInput").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        el("btnSendChat").click();
      }
    });

    // AI 브리핑 복사
    el("btnCopyBriefing").addEventListener("click", async function () {
      const promptText = CoachEngine.buildAiBriefingPrompt(activeDate, currentPlan, state);
      const ok = await copyTextSafe(promptText);
      alert(
        ok
          ? "누적 데이터와 상담 브리핑이 복사되었습니다. Gemini 채팅창에 붙여넣어 상담하세요!"
          : "복사 권한이 제한되었습니다. 브라우저 설정을 확인해 주세요."
      );
    });

    // 외부 AI JSON 처방 적용
    el("btnApplyBridgeJson").addEventListener("click", function () {
      const raw = el("bridgeJsonInput").value.trim();
      if (!raw) return;
      try {
        const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        const obj = JSON.parse(cleaned);
        const targetDate = obj.dateStr || activeDate;
        if (!state.overrides[targetDate]) state.overrides[targetDate] = {};
        if (obj.mode) state.overrides[targetDate].mode = obj.mode;
        if (obj.workoutTitle) state.overrides[targetDate].workoutTitle = obj.workoutTitle;
        if (obj.workoutIntensity) state.overrides[targetDate].workoutIntensity = obj.workoutIntensity;
        if (Array.isArray(obj.workoutItems)) state.overrides[targetDate].workoutItems = obj.workoutItems;
        if (Array.isArray(obj.meals)) state.overrides[targetDate].meals = obj.meals;
        if (obj.hydration) state.overrides[targetDate].hydration = obj.hydration;
        if (obj.customNote) state.overrides[targetDate].customNote = obj.customNote;

        saveState(state);
        activeDate = targetDate;
        el("bridgeJsonInput").value = "";
        renderAll();
        appendChatMessage(activeDate, "coach", "외부 AI 처방 코드가 성공적으로 반영되었습니다.");
      } catch (e) {
        alert("JSON 형식이 올바르지 않습니다. 중괄호 { ... } 부분만 정확히 붙여넣어 주세요.");
      }
    });

    // 일일 기록 저장 및 익일 경로 재탐색
    el("btnSaveAndAnalyze").addEventListener("click", function () {
      const wRaw = el("inputWeight").value.trim();
      const waistRaw = el("inputWaist").value.trim();

      const logEntry = {
        weight: wRaw ? Number(wRaw) : null,
        waist: waistRaw ? Number(waistRaw) : null,
        protein: Number(el("inputProtein").value || 0),
        diet: getSegValue("dietStatusGroup", "clean"),
        alcohol: getSegValue("alcoholStatusGroup", "none"),
        workoutDone: getSegValue("workoutDoneGroup", "done"),
        memo: el("inputWorkoutMemo").value.trim(),
        fatigue: getSegValue("fatigueGroup", "normal"),
        savedAt: new Date().toISOString()
      };

      state.logs[activeDate] = logEntry;
      const evaluation = CoachEngine.evaluateTodayAndPreviewTomorrow(activeDate, logEntry, state);

      // 내일 채팅방에도 자동 재탐색 결과 브리핑 등록
      const tomorrowAlerts = CoachEngine.getMeasureAlertInfo(activeDate);
      let eveNotice = "";
      if (tomorrowAlerts.show && tomorrowAlerts.type === "tomorrow_eve") {
        eveNotice = "\n\n※ 자기 전 체크: 내일 아침은 공식 체중·복부 둘레 측정일입니다!";
      }

      appendChatMessage(
        activeDate,
        "coach",
        "[오늘 누적 데이터 평가 완료]\n• " + evaluation.evaluationText + eveNotice
      );

      // 내일 날짜 채팅 초기화 갱신 (어제 기록 변경 즉시 반영)
      delete state.chats[evaluation.tomorrowStr];
      saveState(state);
      renderAll();
      window.scrollTo({ top: el("chatMessages").offsetTop - 80, behavior: "smooth" });
    });

    // 알림 및 .ics 다운로드
    el("btnDownloadIcs").addEventListener("click", generateIcsCalendar);

    el("btnEnableNotif").addEventListener("click", function () {
      if (!("Notification" in window)) {
        alert("이 브라우저는 웹 알림을 지원하지 않습니다. 옆의 [.ics 캘린더 등록] 버튼을 사용해 주세요.");
        return;
      }
      Notification.requestPermission().then(function (perm) {
        if (perm === "granted") {
          new Notification("웨딩 핏 코치 알림 활성화", {
            body: "앱 접속 시 측정일 예고 알림을 띄워드립니다."
          });
        } else {
          alert("알림 권한이 거부되었습니다. 스마트폰 기본 캘린더(.ics) 등록을 권장합니다.");
        }
      });
    });

    // 설정 저장
    el("btnSaveSettings").addEventListener("click", function () {
      state.settings.tennisDay = Number(el("settingTennisDay").value);
      state.settings.targetWaist = Number(el("settingTargetWaist").value || 82.5);
      saveState(state);
      renderAll();
      alert("테니스 고정 요일 및 목표 복부 둘레가 반영되어 주간 일정이 재정렬되었습니다.");
    });

    // 1초 코드 동기화
    el("btnExportCode").addEventListener("click", async function () {
      const code = encodeUtf8Base64(JSON.stringify(state));
      el("syncCodeTextarea").value = code;
      const ok = await copyTextSafe(code);
      alert(ok ? "동기화 코드가 클립보드에 복사되었습니다. 카톡 '나에게 보내기'로 다른 기기에 전달하세요." : "아래 텍스트 상자의 코드를 직접 복사해 주세요.");
    });

    el("btnImportCode").addEventListener("click", function () {
      const code = el("syncCodeTextarea").value.trim();
      if (!code) {
        alert("불러올 동기화 코드를 먼저 텍스트 상자에 붙여넣어 주세요.");
        return;
      }
      try {
        const decoded = JSON.parse(decodeUtf8Base64(code));
        state = Object.assign(createInitialState(), decoded);
        saveState(state);
        renderAll();
        alert("기록 동기화가 완료되었습니다!");
      } catch (e) {
        alert("유효하지 않은 동기화 코드입니다. 앞뒤 공백 없이 전체 문자열을 복사했는지 확인해 주세요.");
      }
    });

    // Gist 동기화
    el("btnGistSave").addEventListener("click", saveToGist);
    el("btnGistLoad").addEventListener("click", loadFromGist);
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadGistMeta();
    initEvents();
    renderAll();
  });
})();
