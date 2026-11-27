(function () {
  "use strict";

  const STORAGE_KEY = "wedding_fit_coach_v2_state";
  const GIST_META_KEY = "wedding_fit_coach_v2_gist";

  let memoryFallbackState = null;
  let autoSyncTimer = null;
  let isSyncingGist = false;

  function getDefaultTodayStr() {
    const now = new Date();
    const todayStr = CoachEngine.formatDate(now);
    if (todayStr < CoachEngine.PROFILE.startDate) return CoachEngine.PROFILE.startDate;
    if (todayStr > CoachEngine.PROFILE.weddingDate) return CoachEngine.PROFILE.weddingDate;
    return todayStr;
  }

  function createInitialState() {
    return {
      updatedAt: 0,
      settings: {
        tennisDay: 4,
        targetWaist: 82.5,
        defaultDietMode: "168"
      },
      logs: {},
      overrides: {},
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

  function saveState(nextState, options) {
    const opts = options || {};
    const touchTime = opts.touchTime !== false;
    const syncGist = opts.syncGist !== false;

    if (touchTime) {
      nextState.updatedAt = Date.now();
    }
    memoryFallbackState = nextState;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (e) {
      console.warn("로컬 저장소 접근 제한으로 메모리 모드로 유지됩니다.", e);
    }

    if (syncGist) {
      scheduleAutoGistSave();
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
      saveState(state, { touchTime: false, syncGist: false });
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

    // 운동 체크박스 없이 순수 안내 항목으로 렌더링
    const workoutUl = el("workoutChecklist");
    workoutUl.className = "timeline-list";
    workoutUl.innerHTML = "";
    currentPlan.workoutItems.forEach(function (item) {
      const li = document.createElement("li");
      li.textContent = item;
      workoutUl.appendChild(li);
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

        lines.push(
          "BEGIN:VEVENT",
          "UID:eve-" + morning + "@weddingfit",
          "DTSTART:" + prevEve + "T213000",
          "DTEND:" + prevEve + "T214000",
          "SUMMARY:[웨딩핏] 내일 아침 체중·복부둘레 측정 준비",
          "DESCRIPTION:세면대 앞에 줄자와 체중계를 미리 꺼내두세요.",
          "END:VEVENT"
        );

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

  function getGistMeta() {
    try {
      const raw = window.localStorage.getItem(GIST_META_KEY);
      if (!raw) return { token: "", gistId: "" };
      const meta = JSON.parse(raw);
      return {
        token: (meta.token || "").trim(),
        gistId: (meta.gistId || "").trim()
      };
    } catch (e) {
      return { token: "", gistId: "" };
    }
  }

  function loadGistMetaToInputs() {
    const meta = getGistMeta();
    if (meta.token) el("gistTokenInput").value = meta.token;
    if (meta.gistId) el("gistIdInput").value = meta.gistId;
  }

  function saveGistMeta(token, gistId) {
    try {
      window.localStorage.setItem(
        GIST_META_KEY,
        JSON.stringify({ token: (token || "").trim(), gistId: (gistId || "").trim() })
      );
    } catch (e) {
      // ignore
    }
  }

  function mergeStatesByTimestamp(localSt, remoteSt) {
    const localTime = Number(localSt.updatedAt || 0);
    const remoteTime = Number(remoteSt.updatedAt || 0);
    const base = remoteTime > localTime ? createInitialState() : Object.assign(createInitialState(), localSt);

    base.settings = Object.assign(
      {},
      remoteTime > localTime ? localSt.settings : remoteSt.settings,
      remoteTime > localTime ? remoteSt.settings : localSt.settings
    );

    const allLogDates = new Set(Object.keys(localSt.logs || {}).concat(Object.keys(remoteSt.logs || {})));
    base.logs = {};
    allLogDates.forEach(function (d) {
      const l1 = localSt.logs && localSt.logs[d];
      const l2 = remoteSt.logs && remoteSt.logs[d];
      if (!l1) {
        base.logs[d] = l2;
      } else if (!l2) {
        base.logs[d] = l1;
      } else {
        const t1 = Date.parse(l1.savedAt || 0) || 0;
        const t2 = Date.parse(l2.savedAt || 0) || 0;
        base.logs[d] = t2 >= t1 ? l2 : l1;
      }
    });

    base.overrides = remoteTime > localTime
      ? Object.assign({}, localSt.overrides || {}, remoteSt.overrides || {})
      : Object.assign({}, remoteSt.overrides || {}, localSt.overrides || {});

    base.chats = remoteTime > localTime
      ? Object.assign({}, localSt.chats || {}, remoteSt.chats || {})
      : Object.assign({}, remoteSt.chats || {}, localSt.chats || {});

    base.updatedAt = Math.max(localTime, remoteTime);
    return base;
  }

  async function saveToGist(options) {
    const opts = options || {};
    const silent = !!opts.silent;
    const token = el("gistTokenInput").value.trim() || getGistMeta().token;
    let gistId = el("gistIdInput").value.trim() || getGistMeta().gistId;

    if (!token) {
      if (!silent) alert("GitHub Personal Access Token(gist 권한)을 먼저 입력해 주세요.");
      return;
    }
    if (isSyncingGist) return;
    isSyncingGist = true;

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
      el("gistIdInput").value