(function () {
  "use strict";

  var STORAGE_KEY = "wedding_fit_coach_v2_state";
  var GIST_META_KEY = "wedding_fit_coach_v2_gist";

  var memoryFallbackState = null;
  var autoSyncTimer = null;
  var isSyncingGist = false;

  function getDefaultTodayStr() {
    var todayStr = CoachEngine.formatDate(new Date());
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
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      return Object.assign(createInitialState(), JSON.parse(raw));
    } catch (e) {
      return memoryFallbackState || createInitialState();
    }
  }

  function saveState(nextState, options) {
    var opts = options || {};
    var touchTime = opts.touchTime !== false;
    var syncGist = opts.syncGist !== false;

    if (touchTime) nextState.updatedAt = Date.now();
    memoryFallbackState = nextState;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (e) {
      // ignore storage errors
    }

    if (syncGist) scheduleAutoGistSave();
  }

  function encodeUtf8Base64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return window.btoa(bin);
  }

  function decodeUtf8Base64(b64) {
    var bin = window.atob(b64.trim());
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      var ta = document.createElement("textarea");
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

  var state = loadState();
  var activeDate = getDefaultTodayStr();
  var currentPlan = null;

  function el(id) {
    return document.getElementById(id);
  }

  function setSegValue(groupId, val) {
    var group = el(groupId);
    if (!group) return;
    var btns = group.querySelectorAll(".seg-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("active", btns[i].getAttribute("data-val") === val);
    }
  }

  function getSegValue(groupId, fallback) {
    var group = el(groupId);
    if (!group) return fallback;
    var active = group.querySelector(".seg-btn.active");
    return active ? active.getAttribute("data-val") : fallback;
  }

  function bindSegGroups() {
    var groups = ["dietStatusGroup", "alcoholStatusGroup", "workoutDoneGroup", "fatigueGroup"];
    for (var i = 0; i < groups.length; i++) {
      (function (gid) {
        var group = el(gid);
        if (!group) return;
        group.addEventListener("click", function (ev) {
          var btn = ev.target.closest(".seg-btn");
          if (!btn) return;
          setSegValue(gid, btn.getAttribute("data-val"));
        });
      })(groups[i]);
    }
  }

  function ensureInitialChat(dateStr, plan) {
    if (!state.chats) state.chats = {};
    if (!state.chats[dateStr] || state.chats[dateStr].length === 0) {
      var alertInfo = CoachEngine.getMeasureAlertInfo(dateStr);
      var greet = "[오늘의 코칭 브리핑]\n" + plan.coachBriefing;
      if (alertInfo.show && alertInfo.type === "tomorrow_eve") {
        greet += "\n\n※ 알림: 내일 아침은 체중·복부 둘레 공식 측정일입니다. 오늘 밤 자기 전 줄자를 미리 챙겨두세요.";
      }
      state.chats[dateStr] = [{ role: "coach", text: greet }];
      saveState(state, { touchTime: false, syncGist: false });
    }
  }

  function appendChatMessage(dateStr, role, text) {
    if (!state.chats) state.chats = {};
    if (!state.chats[dateStr]) state.chats[dateStr] = [];
    state.chats[dateStr].push({ role: role, text: text });
    saveState(state);
    renderChat(dateStr);
  }

  function renderChat(dateStr) {
    var box = el("chatMessages");
    if (!box) return;
    box.innerHTML = "";
    var list = (state.chats && state.chats[dateStr]) || [];
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var div = document.createElement("div");
      div.className = "msg " + (m.role === "user" ? "msg-user" : "msg-coach");
      div.textContent = m.text;
      box.appendChild(div);
    }
    box.scrollTop = box.scrollHeight;
  }

  function renderListItems(ulId, items) {
    var ul = el(ulId);
    if (!ul) return;
    ul.innerHTML = "";
    var arr = items || [];
    for (var i = 0; i < arr.length; i++) {
      var li = document.createElement("li");
      li.textContent = arr[i];
      ul.appendChild(li);
    }
  }

  function renderAll() {
    currentPlan = CoachEngine.generateDailyPlan(activeDate, state);
    var stats = CoachEngine.computeStats(state, activeDate);

    var dDay = currentPlan.dDay;
    el("dDayBadge").textContent = dDay > 0 ? "D-" + dDay : dDay === 0 ? "D-Day" : "D+" + Math.abs(dDay);
    el("phaseBadge").textContent = currentPlan.phase.label;
    el("activeDateDisplay").textContent = CoachEngine.formatDateWithDay(activeDate);

    el("currentStatsSummary").textContent =
      stats.latestWeight.toFixed(2) + "kg (평균 " + stats.avgWeight7d.toFixed(2) + ") / " + stats.latestWaist.toFixed(1) + "cm";
    el("targetStatsSummary").textContent =
      stats.targetWeight.toFixed(1) + "kg / " + stats.targetWaist.toFixed(1) + "cm (WHtR " + stats.targetWhtr + ")";

    var alertInfo = CoachEngine.getMeasureAlertInfo(activeDate);
    var banner = el("measureAlertBanner");
    if (alertInfo.show) {
      banner.classList.remove("hidden");
      el("measureAlertTitle").textContent = alertInfo.title;
      el("measureAlertText").textContent = alertInfo.text;
    } else {
      banner.classList.add("hidden");
    }

    el("btnMode168").classList.toggle("active", currentPlan.mode === "168");
    el("btnMode204").classList.toggle("active", currentPlan.mode === "204");
    el("hydrationPlanText").textContent = currentPlan.hydration;
    el("targetMacroText").textContent =
      "목표 " + currentPlan.targetKcal.toLocaleString() + "kcal · 단백질 " + currentPlan.targetProtein + "g";

    renderListItems("mealPlanList", currentPlan.meals);

    el("workoutTitle").textContent = currentPlan.workoutTitle;
    el("workoutIntensityPill").textContent = currentPlan.workoutIntensity;
    el("workoutReasonShort").textContent = currentPlan.workoutReasonShort;
    renderListItems("workoutChecklist", currentPlan.workoutItems);

    ensureInitialChat(activeDate, currentPlan);
    renderChat(activeDate);

    var savedLog = (state.logs && state.logs[activeDate]) || null;
    el("measureDueHint").textContent = CoachEngine.isOfficialMeasureDay(activeDate) ? "오늘 필수 측정일!" : "월·금 공식 측정";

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

    el("settingTennisDay").value = String(state.settings.tennisDay !== undefined ? state.settings.tennisDay : 4);
    el("settingTargetWaist").value = state.settings.targetWaist || 82.5;
    renderSummaryTable();
  }

  function renderSummaryTable() {
    var container = el("weeklySummaryContainer");
    if (!container) return;
    var keys = Object.keys(state.logs || {}).sort().reverse();
    if (keys.length === 0) {
      container.innerHTML = '<p class="help-text">아직 저장된 일일 기록이 없습니다. 오늘 저녁 첫 기록을 남겨보세요.</p>';
      return;
    }

    var html =
      '<table class="summary-table"><thead><tr><th>날짜</th><th>체중/둘레</th><th>단백질</th><th>식단·음주·운동</th></tr></thead><tbody>';

    for (var i = 0; i < Math.min(keys.length, 14); i++) {
      var d = keys[i];
      var l = state.logs[d];
      var wText = (l.weight ? l.weight + "kg" : "-") + " / " + (l.waist ? l.waist + "cm" : "-");
      var pText = (l.protein || 0) + "g";
      var dietMap = { clean: "클린", moderate: "보통", overeat: "과식" };
      var alcMap = { none: "무음주", light: "선방", heavy: "과음" };
      var woMap = { done: "완수", partial: "일부", skipped: "휴식" };
      var statusText = [dietMap[l.diet] || "-", alcMap[l.alcohol] || "-", woMap[l.workoutDone] || "-"].join(" · ");
      html += "<tr><td>" + d.slice(5) + "</td><td>" + wText + "</td><td>" + pText + "</td><td>" + statusText + "</td></tr>";
    }

    html += "</tbody></table>";
    container.innerHTML = html;
  }

  function handleDietModeSwitch(mode) {
    if (!state.overrides) state.overrides = {};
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
      if (state.overrides) delete state.overrides[activeDate];
      if (state.chats) delete state.chats[activeDate];
      saveState(state);
      renderAll();
      appendChatMessage(activeDate, "coach", "오늘 조정 내역을 취소하고 원래 기본 처방으로 되돌렸습니다.");
      return;
    }

    appendChatMessage(activeDate, "user", labelForUser || queryText);
    var result = CoachEngine.negotiatePlan(queryText, activeDate, currentPlan, state);
    if (result.updatedOverride) {
      if (!state.overrides) state.overrides = {};
      state.overrides[activeDate] = result.updatedOverride;
      saveState(state);
      renderAll();
    }
    appendChatMessage(activeDate, "coach", result.reply);
  }

  function generateIcsCalendar() {
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//WeddingFitCoach//KO",
      "CALSCALE:GREGORIAN"
    ];

    var cursor = CoachEngine.PROFILE.startDate;
    while (cursor <= CoachEngine.PROFILE.weddingDate) {
      if (CoachEngine.isOfficialMeasureDay(cursor)) {
        var prevEve = CoachEngine.addDays(cursor, -1).replace(/-/g, "");
        var morning = cursor.replace(/-/g, "");

        lines.push(
          "BEGIN:VEVENT",
          "UID:eve-" + morning + "@weddingfit",
          "DTSTART:" + prevEve + "T213000",
          "DTEND:" + prevEve + "T214000",
          "SUMMARY:[웨딩핏] 내일 아침 체중·복부둘레 측정 준비",
          "DESCRIPTION:세면대 앞에 줄자와 체중계를 미리 꺼내두세요.",
          "END:VEVENT",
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
    var blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "wedding-fit-measure-alerts.ics";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function getGistMeta() {
    try {
      var raw = window.localStorage.getItem(GIST_META_KEY);
      if (!raw) return { token: "", gistId: "" };
      var meta = JSON.parse(raw);
      return { token: (meta.token || "").trim(), gistId: (meta.gistId || "").trim() };
    } catch (e) {
      return { token: "", gistId: "" };
    }
  }

  function loadGistMetaToInputs() {
    var meta = getGistMeta();
    if (meta.token) el("gistTokenInput").value = meta.token;
    if (meta.gistId) el("gistIdInput").value = meta.gistId;
  }

  function saveGistMeta(token, gistId) {
    try {
      window.localStorage.setItem(
        GIST_META_KEY,
        JSON.stringify({ token: (token || "").trim(), gistId: (gistId || "").trim() })
      );
    } catch (e) {}
  }

  function mergeStatesByTimestamp(localSt, remoteSt) {
    var localTime = Number(localSt.updatedAt || 0);
    var remoteTime = Number(remoteSt.updatedAt || 0);
    var base = remoteTime > localTime ? createInitialState() : Object.assign(createInitialState(), localSt);

    base.settings = Object.assign({}, localSt.settings || {}, remoteSt.settings || {});

    var allDates = Object.keys(localSt.logs || {}).concat(Object.keys(remoteSt.logs || {}));
    base.logs = {};
    for (var i = 0; i < allDates.length; i++) {
      var d = allDates[i];
      var l1 = localSt.logs && localSt.logs[d];
      var l2 = remoteSt.logs && remoteSt.logs[d];
      if (!l1) base.logs[d] = l2;
      else if (!l2) base.logs[d] = l1;
      else {
        var t1 = Date.parse(l1.savedAt || 0) || 0;
        var t2 = Date.parse(l2.savedAt || 0) || 0;
        base.logs[d] = t2 >= t1 ? l2 : l1;
      }
    }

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
    var opts = options || {};
    var silent = !!opts.silent;
    var token = el("gistTokenInput").value.trim() || getGistMeta().token;
    var gistId = el("gistIdInput").value.trim() || getGistMeta().gistId;

    if (!token) {
      if (!silent) alert("GitHub Personal Access Token(gist 권한)을 먼저 입력해 주세요.");
      return;
    }
    if (isSyncingGist) return;
    isSyncingGist = true;

    try {
      var url = gistId ? "https://api.github.com/gists/" + gistId : "https://api.github.com/gists";
      var method = gistId ? "PATCH" : "POST";
      var res = await fetch(url, {
        method: method,
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: "Wedding Fit Adaptive Coach Backup",
          public: false,
          files: { "wedding_fit_state.json": { content: JSON.stringify(state, null, 2) } }
        })
      });
      if (!res.ok) throw new Error("GitHub 응답 오류 (" + res.status + ")");
      var data = await res.json();
      gistId = data.id;
      el("gistIdInput").value = gistId;
      el("gistTokenInput").value = token;
      saveGistMeta(token, gistId);
      if (!silent) alert("비공개 Gist 백업 완료! Gist ID: " + gistId);
    } catch (err) {
      if (!silent) alert("Gist 저장 실패: " + err.message);
    } finally {
      isSyncingGist = false;
    }
  }

  async function loadFromGist(options) {
    var opts = options || {};
    var silent = !!opts.silent;
    var token = el("gistTokenInput").value.trim() || getGistMeta().token;
    var gistId = el("gistIdInput").value.trim() || getGistMeta().gistId;

    if (!token || !gistId) {
      if (!silent) alert("GitHub Token과 Gist ID를 모두 입력해 주세요.");
      return;
    }
    if (isSyncingGist) return;
    isSyncingGist = true;

    try {
      var res = await fetch("https://api.github.com/gists/" + gistId, {
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json"
        }
      });
      if (!res.ok) throw new Error("GitHub 응답 오류 (" + res.status + ")");
      var data = await res.json();
      var fileObj = data.files && data.files["wedding_fit_state.json"];
      if (!fileObj || !fileObj.content) throw new Error("백업 파일을 찾을 수 없습니다.");

      var remoteState = Object.assign(createInitialState(), JSON.parse(fileObj.content));
      state = mergeStatesByTimestamp(state, remoteState);
      saveState(state, { touchTime: false, syncGist: false });
      saveGistMeta(token, gistId);
      renderAll();
      if (!silent) alert("Gist에서 최신 기록을 불러왔습니다.");
    } catch (err) {
      if (!silent) alert("Gist 불러오기 실패: " + err.message);
    } finally {
      isSyncingGist = false;
    }
  }

  function scheduleAutoGistSave() {
    var meta = getGistMeta();
    var token = (el("gistTokenInput") && el("gistTokenInput").value.trim()) || meta.token;
    var gistId = (el("gistIdInput") && el("gistIdInput").value.trim()) || meta.gistId;
    if (!token || !gistId) return;

    if (autoSyncTimer) window.clearTimeout(autoSyncTimer);
    autoSyncTimer = window.setTimeout(function () {
      saveToGist({ silent: true });
    }, 1500);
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

    el("btnMode168").addEventListener("click", function () { handleDietModeSwitch("168"); });
    el("btnMode204").addEventListener("click", function () { handleDietModeSwitch("204"); });

    var qBtns = document.querySelectorAll(".btn-quick");
    for (var i = 0; i < qBtns.length; i++) {
      qBtns[i].addEventListener("click", function () {
        var addVal = Number(this.getAttribute("data-protein") || 0);
        var curVal = Number(el("inputProtein").value || 0);
        el("inputProtein").value = curVal + addVal;
      });
    }

    el("btnResetProtein").addEventListener("click", function () {
      el("inputProtein").value = 0;
    });

    el("quickChips").addEventListener("click", function (ev) {
      var chip = ev.target.closest(".chip");
      if (!chip) return;
      handleNegotiation(chip.getAttribute("data-action"), chip.textContent);
    });

    el("btnSendChat").addEventListener("click", function () {
      var val = el("chatInput").value.trim();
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

    el("btnCopyBriefing").addEventListener("click", async function () {
      var promptText = CoachEngine.buildAiBriefingPrompt(activeDate, currentPlan, state);
      var ok = await copyTextSafe(promptText);
      alert(ok ? "상담 브리핑이 복사되었습니다. Gemini에 붙여넣어 주세요!" : "복사에 실패했습니다.");
    });

    el("btnApplyBridgeJson").addEventListener("click", function () {
      var raw = el("bridgeJsonInput").value.trim();
      if (!raw) return;
      try {
        var cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        var obj = JSON.parse(cleaned);
        var targetDate = obj.dateStr || activeDate;
        if (!state.overrides) state.overrides = {};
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
        appendChatMessage(activeDate, "coach", "외부 AI 처방 코드가 반영되었습니다.");
      } catch (e) {
        alert("JSON 형식이 올바르지 않습니다.");
      }
    });

    el("btnSaveAndAnalyze").addEventListener("click", function () {
      var wRaw = el("inputWeight").value.trim();
      var waistRaw = el("inputWaist").value.trim();

      var logEntry = {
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

      if (!state.logs) state.logs = {};
      state.logs[activeDate] = logEntry;
      var evaluation = CoachEngine.evaluateTodayAndPreviewTomorrow(activeDate, logEntry, state);

      var tomorrowAlerts = CoachEngine.getMeasureAlertInfo(activeDate);
      var eveNotice = "";
      if (tomorrowAlerts.show && tomorrowAlerts.type === "tomorrow_eve") {
        eveNotice = "\n\n※ 자기 전 체크: 내일 아침은 공식 체중·복부 둘레 측정일입니다!";
      }

      appendChatMessage(activeDate, "coach", "[오늘 누적 데이터 평가 완료]\n• " + evaluation.evaluationText + eveNotice);

      if (state.chats) delete state.chats[evaluation.tomorrowStr];
      saveState(state);
      renderAll();
    });

    el("btnDownloadIcs").addEventListener("click", generateIcsCalendar);

    el("btnEnableNotif").addEventListener("click", function () {
      if (!("Notification" in window)) {
        alert("이 브라우저는 웹 알림을 지원하지 않습니다. [.ics 캘린더 등록]을 이용해 주세요.");
        return;
      }
      Notification.requestPermission().then(function (perm) {
        if (perm === "granted") {
          new Notification("웨딩 핏 코치 알림 활성화", { body: "측정일 예고 알림을 띄워드립니다." });
        }
      });
    });

    el("btnSaveSettings").addEventListener("click", function () {
      state.settings.tennisDay = Number(el("settingTennisDay").value);
      state.settings.targetWaist = Number(el("settingTargetWaist").value || 82.5);
      saveState(state);
      renderAll();
      alert("설정이 저장되고 주간 일정이 재정렬되었습니다.");
    });

    el("btnExportCode").addEventListener("click", async function () {
      var code = encodeUtf8Base64(JSON.stringify(state));
      el("syncCodeTextarea").value = code;
      var ok = await copyTextSafe(code);
      alert(ok ? "동기화 코드가 복사되었습니다." : "텍스트 상자의 코드를 직접 복사해 주세요.");
    });

    el("btnImportCode").addEventListener("click", function () {
      var code = el("syncCodeTextarea").value.trim();
      if (!code) return;
      try {
        state = Object.assign(createInitialState(), JSON.parse(decodeUtf8Base64(code)));
        saveState(state);
        renderAll();
        alert("기록 동기화가 완료되었습니다!");
      } catch (e) {
        alert("유효하지 않은 동기화 코드입니다.");
      }
    });

    el("btnGistSave").addEventListener("click", function () { saveToGist({ silent: false }); });
    el("btnGistLoad").addEventListener("click", function () { loadFromGist({ silent: false }); });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") loadFromGist({ silent: true });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadGistMetaToInputs();
    initEvents();
    renderAll();
    loadFromGist({ silent: true });
  });
})();