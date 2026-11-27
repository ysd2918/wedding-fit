(function (global) {
  "use strict";

  var PROFILE = {
    startDate: "2026-11-27",
    weddingDate: "2027-01-09",
    heightCm: 175,
    initWeight: 69.85,
    initWaist: 88.0,
    targetWeight: 68.0,
    targetWaist: 82.5
  };

  var DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];

  var WORKOUT_LIBRARY = {
    upperA: {
      title: "상체 A (가슴·등·어깨 프레임) + 언덕 걷기",
      items: [
        "벤치프레스 4세트 x 8회 (휴식 2분)",
        "랫풀다운 또는 풀업 4세트 x 8~10회",
        "오버헤드프레스(OHP) 3세트 x 10회 (예복 어깨선 핵심)",
        "페이스풀 3세트 x 15회 (라운드숄더 교정)",
        "집 앞 언덕 오르기 15분 (오르막 큰 보폭, 내리막 천천히 걸어서 하강)"
      ]
    },
    lower: {
      title: "하체 + 코어 (대근육·내장지방 타격) + 언덕 걷기",
      items: [
        "바벨 스쿼트 또는 레그프레스 4세트 x 8~10회",
        "루마니안 데드리프트 4세트 x 10회",
        "행잉 레그레이즈 3세트 x 12회",
        "플랭크 3세트 x 45~60초",
        "집 앞 언덕 걷기 10분 (내리막 천천히 하강)"
      ]
    },
    upperB: {
      title: "상체 B (등 두께·어깨 측면·팔) + 언덕 걷기",
      items: [
        "바벨 또는 덤벨 로우 4세트 x 8~10회",
        "인클라인 덤벨프레스 4세트 x 10회",
        "사이드 레터럴 레이즈 4세트 x 15회",
        "이두·삼두 슈퍼세트 3세트 x 12회",
        "집 앞 언덕 걷기 15분"
      ]
    },
    tennis: {
      title: "테니스 고정 세션 (고강도 인터벌 유산소)",
      items: [
        "경기 전 워밍업 10분",
        "테니스 본 세션 수행 (별도 웨이트 휴식)",
        "종료 직후 드링커버리 1포 + 물 500ml 보충"
      ]
    },
    zone2Run: {
      title: "단독 Zone 2 러닝 (지방 산화 극대화)",
      items: [
        "6:00~6:20/km 대화 가능 페이스로 35~40분 러닝",
        "컨디션 최상 시 5:30/km 페이스로 5km 수행",
        "종료 후 하체·고관절 스트레칭 10분"
      ]
    },
    recoveryReset: {
      title: "데미지 컨트롤 회복 유산소 (부기·글리코겐 리셋)",
      items: [
        "평지 빠른 걷기 또는 6:20/km 초저강도 조깅 35분",
        "림프 순환 및 복부 팽만 완화 스트레칭 10분"
      ]
    },
    peakPump: {
      title: "피크위크 전신 펌핑 컨디셔닝",
      items: [
        "평소 중량 60% 수준으로 상체 위주 12~15회 펌핑 30분",
        "평지 가벼운 산책 20분"
      ]
    },
    rest: {
      title: "능동적 휴식 및 신경계 회복",
      items: [
        "평지 가벼운 산책 30분",
        "스트레칭 10분 및 수면 7시간 이상 확보"
      ]
    }
  };

  function parseDate(dateStr) {
    var parts = dateStr.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }

  function formatDate(dateObj) {
    var y = dateObj.getFullYear();
    var m = String(dateObj.getMonth() + 1).padStart(2, "0");
    var d = String(dateObj.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function addDays(dateStr, days) {
    var dt = parseDate(dateStr);
    dt.setDate(dt.getDate() + days);
    return formatDate(dt);
  }

  function diffDays(fromStr, toStr) {
    var a = parseDate(fromStr).getTime();
    var b = parseDate(toStr).getTime();
    return Math.round((b - a) / 86400000);
  }

  function getDayIndex(dateStr) {
    return parseDate(dateStr).getDay();
  }

  function formatDateWithDay(dateStr) {
    return dateStr + " (" + DAY_NAMES[getDayIndex(dateStr)] + ")";
  }

  function getDDay(dateStr) {
    return diffDays(dateStr, PROFILE.weddingDate);
  }

  function getPhaseInfo(dateStr) {
    var dDay = getDDay(dateStr);
    var elapsed = Math.max(0, diffDays(PROFILE.startDate, dateStr));
    var weekNum = Math.min(6, Math.floor(elapsed / 7) + 1);

    if (dDay <= 7 && dDay >= 0) {
      return { weekNum: 6, code: "peak", label: "6주차 · 피크위크 부기제거", intensity: "60% 중량 펌핑" };
    }
    if (elapsed < 14) {
      return { weekNum: weekNum, code: "adapt", label: weekNum + "주차 · 신경계 복구기", intensity: "RPE 7 (70% 중량)" };
    }
    if (elapsed < 28) {
      return { weekNum: weekNum, code: "build", label: weekNum + "주차 · 근비대·내장지방 타격", intensity: "RPE 8 (85~90% 중량)" };
    }
    return { weekNum: weekNum, code: "cut", label: weekNum + "주차 · 컷팅 마무리", intensity: "RPE 8 (중량 유지)" };
  }

  function isOfficialMeasureDay(dateStr) {
    var day = getDayIndex(dateStr);
    var dDay = getDDay(dateStr);
    if (dDay <= 14 && dDay >= 0) return day === 1 || day === 3 || day === 5;
    return day === 1 || day === 5;
  }

  function getMeasureAlertInfo(dateStr) {
    var tomorrow = addDays(dateStr, 1);
    if (isOfficialMeasureDay(tomorrow)) {
      return {
        show: true,
        type: "tomorrow_eve",
        title: "내일 아침(" + formatDateWithDay(tomorrow) + ") 공식 체중·복부 둘레 측정 예고",
        text: "오늘 밤 자기 전 줄자와 체중계를 세면대 앞에 꺼내두세요. 기상 직후·배변 후·물 마시기 전 측정합니다."
      };
    }
    if (isOfficialMeasureDay(dateStr)) {
      return {
        show: true,
        type: "today_morning",
        title: "오늘은 공식 체중·복부 둘레 측정일입니다",
        text: "기상 직후 공복 상태에서 측정한 체중과 배꼽 높이 복부 둘레를 아래에 입력하세요."
      };
    }
    return { show: false };
  }

  function getBaseWorkoutForDay(dateStr, tennisDay) {
    var day = getDayIndex(dateStr);
    var dDay = getDDay(dateStr);
    if (dDay <= 2 && dDay >= 0) return "rest";
    if (dDay <= 7 && dDay > 2) {
      if (day === tennisDay) return "tennis";
      return day % 2 === 1 ? "peakPump" : "recoveryReset";
    }
    if (day === tennisDay) return "tennis";
    if (dateStr === "2026-11-27" && day !== tennisDay) return "upperA";

    var nonTennisDays = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return d !== tennisDay; });
    var slot = nonTennisDays.indexOf(day);
    var pattern = ["lower", "zone2Run", "upperB", "upperA", "zone2Run", "rest"];
    return pattern[slot >= 0 ? slot : 0];
  }

  function getRecentDebtCount(dateStr, logs) {
    var debtDays = 0;
    for (var i = 1; i <= 4; i++) {
      var l = logs[addDays(dateStr, -i)];
      if (l && (l.alcohol === "heavy" || l.diet === "overeat")) debtDays++;
    }
    return debtDays;
  }

  function findMissedStrengthThisWeek(dateStr, logs, tennisDay) {
    var dayIdx = getDayIndex(dateStr);
    var diffToMon = dayIdx === 0 ? 6 : dayIdx - 1;
    for (var i = diffToMon; i >= 1; i--) {
      var pastDate = addDays(dateStr, -i);
      if (pastDate < PROFILE.startDate) continue;
      var base = getBaseWorkoutForDay(pastDate, tennisDay);
      var isStrength = base === "upperA" || base === "lower" || base === "upperB";
      var log = logs[pastDate];
      if (isStrength && log && log.workoutDone === "skipped") return base;
    }
    return null;
  }

  function buildMeals(mode, ctx) {
    if (ctx.isPeakWeek) {
      return [
        "12:30 [1차 무유당·저염] WPI 1.5스쿱(40g) + 바나나 반 개",
        "17:30 [2차 운동 전후] WPI 1스쿱(30g) + 흰쌀밥/떡 소량",
        "19:30 [3차 저염 본식] 구운 살코기/흰살생선 220g + 백미/현미 반 공기 + 익힌 채소"
      ];
    }
    if (ctx.heavyAlcoholYesterday) {
      return [
        "10:30 [해독 오픈] 달걀 3개(또는 북엇국 건더기) + 방울토마토 10알",
        "14:30 [아미노산 보충] 무유당 WPI 1.5스쿱(40g) + 아몬드 10알",
        "18:30 [저염 리셋 본식] 살코기/생선 200g + 칼륨 채소(시금치·브로콜리·아보카도) + 잡곡밥 반 공기"
      ];
    }
    var extraScoopText = ctx.proteinDeficitYesterday ? "WPI 1.5~2스쿱(45g, 부족분 보충)" : "WPI 1.5스쿱(40g)";
    var carbText = ctx.calorieTrim > 0 ? "잡곡밥 반 공기(-80kcal 차감)" : "잡곡밥 2/3공기";

    if (mode === "204") {
      return [
        "18:00 [1차 공복 해제] 무유당 " + extraScoopText + " + 차전자피 5g(또는 방울토마토 12알)",
        "19:30 [2차 무유당 본식] 살코기·생선 220g + " + carbText + " + 채소 + 올리브오일 1스푼",
        "21:30 [마감 보충] 단백질 부족 시 삶은 달걀 2개 추가"
      ];
    }
    return [
      "12:30 [1차 간편 점심] 무유당 " + extraScoopText + " + 아몬드 한 줌 + 바나나 반 개(또는 달걀 2개)",
      "18:00 [2차 퇴근 직후] 무유당 WPI 1스쿱(30g) + 차전자피 5g(또는 오이/방울토마토)",
      "19:45 [3차 무유당 본식] 살코기·목살·생선 200g + " + carbText + " + 채소 듬뿍 (유제품 배제)"
    ];
  }

  function generateDailyPlan(dateStr, state) {
    var settings = state.settings || {};
    var tennisDay = Number(settings.tennisDay !== undefined ? settings.tennisDay : 4);
    var logs = state.logs || {};
    var override = (state.overrides && state.overrides[dateStr]) || {};

    var dDay = getDDay(dateStr);
    var phase = getPhaseInfo(dateStr);
    var prevLog = logs[addDays(dateStr, -1)] || null;

    var isPeakWeek = dDay <= 7 && dDay >= 0;
    var heavyAlcoholYesterday = !!(prevLog && prevLog.alcohol === "heavy");
    var lightAlcoholYesterday = !!(prevLog && prevLog.alcohol === "light");
    var overeatYesterday = !!(prevLog && prevLog.diet === "overeat");
    var highFatigueYesterday = !!(prevLog && prevLog.fatigue === "high");
    var proteinDeficitYesterday = !!(prevLog && prevLog.protein > 0 && prevLog.protein < 115);
    var recentDebtDays = getRecentDebtCount(dateStr, logs);

    var workoutKey = getBaseWorkoutForDay(dateStr, tennisDay);
    var reasons = [];

    if (isPeakWeek) {
      reasons.push("결혼식 D-" + dDay + " 피크위크입니다. 고중량 대신 펌핑과 부기 배출에 집중합니다.");
    } else if (heavyAlcoholYesterday) {
      if (workoutKey !== "tennis") workoutKey = highFatigueYesterday ? "recoveryReset" : "lower";
      reasons.push("어제 음주 리셋을 위해 수분 보충과 글리코겐 소모/회복 위주로 경로를 재설계했습니다.");
    } else if (highFatigueYesterday && workoutKey !== "tennis") {
      workoutKey = "recoveryReset";
      reasons.push("전날 피로도가 높아 과부하 대신 회복 유산소로 조절했습니다.");
    } else {
      var missedStrength = findMissedStrengthThisWeek(dateStr, logs, tennisDay);
      if (missedStrength && (workoutKey === "zone2Run" || workoutKey === "rest")) {
        workoutKey = missedStrength;
        reasons.push("이번 주 미수행 근력 세션을 오늘로 당겨 주 3회 근합성 빈도를 맞춥니다.");
      } else if (workoutKey === "upperA" || workoutKey === "upperB") {
        reasons.push("3개월 휴식 후 복귀 1주차이므로 RPE 7(70% 중량)로 신경계를 깨우고, 직후 15분 언덕 걷기로 내장지방 연소를 더합니다.");
      } else if (workoutKey === "lower") {
        reasons.push("대근육 하체·코어 동원으로 내장지방 대사와 인슐린 민감도를 높입니다.");
      } else if (workoutKey === "zone2Run") {
        reasons.push("웨이트 없는 날 단독 Zone 2 러닝으로 근합성 간섭 없이 지방 산화를 노립니다.");
      } else if (workoutKey === "tennis") {
        reasons.push("고정 테니스 날입니다. 코트 스프린트가 인터벌 유산소 역할을 하므로 별도 웨이트를 겹치지 않습니다.");
      } else {
        reasons.push("근육 초과회복을 위한 휴식일입니다. 가벼운 산책으로 활동대사량만 유지하세요.");
      }
    }

    var mode = override.mode || settings.defaultDietMode || "168";
    var calorieTrim = (!isPeakWeek && recentDebtDays > 0) ? 80 : 0;
    var targetKcal = 1750 - calorieTrim;
    var targetProtein = proteinDeficitYesterday ? 140 : 135;
    if (workoutKey === "tennis" || workoutKey === "lower") targetKcal += 100;

    var hydration = "공복 물 + 무가당 레몬즙 + 소금 한 꼬집 (하루 총 수분 2.5L)";
    if (heavyAlcoholYesterday || lightAlcoholYesterday) {
      hydration = "기상 직후 드링커버리 1포 + 물 500ml 최우선 섭취 (하루 물 2.8L)";
    } else if (workoutKey === "tennis") {
      hydration = "낮 공복 레몬+소금물 / 테니스 직후 드링커버리 1포 보충";
    }

    if (override.workoutKey && WORKOUT_LIBRARY[override.workoutKey]) workoutKey = override.workoutKey;
    var baseLib = WORKOUT_LIBRARY[workoutKey] || WORKOUT_LIBRARY.rest;
    var workoutTitle = override.workoutTitle || baseLib.title;
    var workoutIntensity = override.workoutIntensity || phase.intensity;
    var workoutItems = override.workoutItems || baseLib.items.slice();

    var meals = override.meals || buildMeals(mode, {
      isPeakWeek: isPeakWeek,
      heavyAlcoholYesterday: heavyAlcoholYesterday,
      proteinDeficitYesterday: proteinDeficitYesterday,
      calorieTrim: calorieTrim
    });

    if (override.partyTonight) {
      targetKcal = 1650;
      meals = [
        "12:30 [단백질 선점] 무유당 WPI 1.5스쿱(40g) + 달걀 2개",
        "17:30 [출발 1시간 전] WPI 1스쿱(30g) + 차전자피 5g",
        "저녁 모임 [방어] 무가당 하이볼/위스키 또는 삿포로 실버컵 1~2캔 / 회·수육·구이 위주"
      ];
      hydration = "귀가 전후 드링커버리 1포 + 물 500ml 섭취";
      reasons.push("오늘 저녁 모임에 맞춰 낮 칼로리를 비우고 단백질을 선점하는 방어 식단으로 전환했습니다.");
    }

    if (override.hydration) hydration = override.hydration;
    if (override.customNote) reasons.push(override.customNote);
    if (overeatYesterday && !heavyAlcoholYesterday) {
      reasons.push("어제 과식 열량은 굶지 않고 향후 나흘간 저녁 밥에서 하루 80kcal씩 분산 차감합니다.");
    }

    return {
      dateStr: dateStr,
      dDay: dDay,
      phase: phase,
      mode: mode,
      hydration: hydration,
      targetKcal: targetKcal,
      targetProtein: targetProtein,
      meals: meals,
      workoutKey: workoutKey,
      workoutTitle: workoutTitle,
      workoutIntensity: workoutIntensity,
      workoutReasonShort: reasons[0] || "",
      workoutItems: workoutItems,
      coachBriefing: reasons.join("\n\n")
    };
  }

  function negotiatePlan(inputRaw, dateStr, currentPlan, state) {
    var text = (inputRaw || "").trim();
    var prevOverride = (state.overrides && state.overrides[dateStr]) || {};
    var nextOverride = Object.assign({}, prevOverride);

    if (text === "why" || text.indexOf("근거") !== -1 || text.indexOf("왜") !== -1) {
      return {
        reply: "[오늘 처방 근거]\n" + currentPlan.coachBriefing + "\n• 식단(" + (currentPlan.mode === "168" ? "간편 16:8" : "20:4") + "): 무유당 WPI 분할 섭취로 근단백 합성 효율과 복부 팽만 방어를 동시에 노립니다.",
        updatedOverride: null
      };
    }
    if (text === "party_tonight" || text.indexOf("술") !== -1 || text.indexOf("회식") !== -1 || text.indexOf("청첩장") !== -1 || text.indexOf("맥주") !== -1 || text.indexOf("외식") !== -1) {
      nextOverride.partyTonight = true;
      return {
        reply: "오늘 저녁 모임 방어 모드로 변경했습니다. 출발 전 단백질·식이섬유 선점, 저당 주종 1~2잔 이내, 술 한 잔당 물 한 잔을 권장합니다.",
        updatedOverride: nextOverride
      };
    }
    if (text === "switch_204" || text.indexOf("20:4") !== -1) {
      nextOverride.mode = "204";
      return { reply: "오늘 식단을 20:4 압축 모드로 전환했습니다.", updatedOverride: nextOverride };
    }
    if (text.indexOf("16:8") !== -1) {
      nextOverride.mode = "168";
      return { reply: "오늘 식단을 간편 16:8 모드로 전환했습니다.", updatedOverride: nextOverride };
    }
    if (text === "joint_fatigue" || text.indexOf("피로") !== -1 || text.indexOf("휴식") !== -1 || text.indexOf("무릎") !== -1) {
      if (text.indexOf("무릎") !== -1) {
        nextOverride.workoutKey = "upperB";
        nextOverride.workoutTitle = "무릎 보호 상체 세션 + 평지 걷기";
        nextOverride.workoutItems = ["바벨/덤벨 로우 4세트 x 10회", "인클라인 덤벨프레스 4세트 x 10회", "사이드 레터럴 레이즈 4세트 x 15회", "평지 가벼운 걷기 20분"];
        return { reply: "무릎 보호를 위해 하체·언덕을 빼고 상체 위주 + 평지 걷기로 바꿨습니다.", updatedOverride: nextOverride };
      }
      nextOverride.workoutKey = "rest";
      nextOverride.workoutIntensity = "능동적 회복";
      return { reply: "피로 누적 방지를 위해 오늘 운동을 휴식(산책 30분)으로 전환했습니다.", updatedOverride: nextOverride };
    }
    if (text === "swap_workout" || text.indexOf("바꾸") !== -1 || text.indexOf("러닝") !== -1 || text.indexOf("언덕") !== -1) {
      if (text.indexOf("언덕") !== -1) {
        var items = currentPlan.workoutItems.slice();
        items.push("추가 처방: 집 앞 언덕 오르기 +10분 연장");
        nextOverride.workoutItems = items;
        return { reply: "언덕 걷기 +10분을 추가했습니다.", updatedOverride: nextOverride };
      }
      var isRunOrRest = currentPlan.workoutKey === "zone2Run" || currentPlan.workoutKey === "rest" || currentPlan.workoutKey === "recoveryReset";
      nextOverride.workoutKey = isRunOrRest ? "upperA" : "zone2Run";
      return {
        reply: isRunOrRest ? "오늘 일정을 상체 A 웨이트 + 언덕 걷기로 변경했습니다." : "오늘 일정을 단독 Zone 2 러닝으로 변경했습니다.",
        updatedOverride: nextOverride
      };
    }

    return {
      reply: "지원 키워드: [술자리/맥주/외식], [웨이트/러닝 바꾸기], [언덕], [피곤/휴식/무릎], [20:4/16:8], [취소]",
      updatedOverride: null
    };
  }

  function evaluateTodayAndPreviewTomorrow(dateStr, log, state) {
    var notes = [];
    if (log.weight) notes.push("체중 " + log.weight + "kg 기록 반영");
    if (log.waist) notes.push("복부 둘레 " + log.waist + "cm (WHtR " + (log.waist / PROFILE.heightCm).toFixed(2) + ") 기록 반영");
    notes.push("단백질 " + (log.protein || 0) + "g 기록");
    if (log.alcohol === "heavy") notes.push("과음 반영: 내일 드링커버리 수분 보충 및 리셋 식단/운동 자동 적용");
    else if (log.alcohol === "light") notes.push("저당·소량 음주 선방!");
    if (log.workoutDone === "skipped") notes.push("운동 휴식 반영: 남은 주간 일정에 근력 우선순위 재배치");

    var tomorrowStr = addDays(dateStr, 1);
    var tomorrowPlan = generateDailyPlan(tomorrowStr, state);
    notes.push("내일(" + formatDateWithDay(tomorrowStr) + ") 예정: " + tomorrowPlan.workoutTitle);

    return { tomorrowStr: tomorrowStr, evaluationText: notes.join(" · "), tomorrowPlan: tomorrowPlan };
  }

  function computeStats(state, upToDateStr) {
    var logs = state.logs || {};
    var dates = Object.keys(logs).sort();
    var latestWeight = PROFILE.initWeight;
    var latestWaist = PROFILE.initWaist;
    var recentWeights = [];

    for (var i = 0; i < dates.length; i++) {
      var d = dates[i];
      if (upToDateStr && d > upToDateStr) continue;
      var entry = logs[d];
      if (entry.weight && Number(entry.weight) > 30) {
        latestWeight = Number(entry.weight);
        recentWeights.push(latestWeight);
      }
      if (entry.waist && Number(entry.waist) > 50) {
        latestWaist = Number(entry.waist);
      }
    }

    var last7 = recentWeights.slice(-7);
    var avgWeight7d = last7.length ? last7.reduce(function (a, b) { return a + b; }, 0) / last7.length : PROFILE.initWeight;
    var targetWaist = (state.settings && Number(state.settings.targetWaist)) || PROFILE.targetWaist;

    return {
      latestWeight: latestWeight,
      avgWeight7d: avgWeight7d,
      latestWaist: latestWaist,
      targetWeight: PROFILE.targetWeight,
      targetWaist: targetWaist,
      targetWhtr: (targetWaist / PROFILE.heightCm).toFixed(2)
    };
  }

  function buildAiBriefingPrompt(dateStr, currentPlan, state) {
    var stats = computeStats(state, dateStr);
    return [
      "결혼식 1/9 목표(175cm, 68kg/82.5cm, 무유당 WPI 16:8 기본, 주1회 테니스+근력3회+러닝/언덕)",
      "기준일: " + dateStr + " (D-" + currentPlan.dDay + ")",
      "현재: " + stats.latestWeight + "kg (7일평균 " + stats.avgWeight7d.toFixed(2) + "kg), 복부 " + stats.latestWaist + "cm",
      "오늘 처방: " + currentPlan.workoutTitle + " (" + currentPlan.mode + ")",
      "답변 끝에 아래 JSON만 포함해줘:",
      '{"dateStr":"' + dateStr + '","mode":"168","workoutTitle":"운동명","workoutIntensity":"강도","workoutItems":["항목1"],"meals":["1차","2차","3차"],"hydration":"수분","customNote":"사유"}'
    ].join("\n");
  }

  global.CoachEngine = {
    PROFILE: PROFILE,
    parseDate: parseDate,
    formatDate: formatDate,
    addDays: addDays,
    formatDateWithDay: formatDateWithDay,
    getDDay: getDDay,
    isOfficialMeasureDay: isOfficialMeasureDay,
    getMeasureAlertInfo: getMeasureAlertInfo,
    generateDailyPlan: generateDailyPlan,
    negotiatePlan: negotiatePlan,
    evaluateTodayAndPreviewTomorrow: evaluateTodayAndPreviewTomorrow,
    computeStats: computeStats,
    buildAiBriefingPrompt: buildAiBriefingPrompt
  };
})(window);
})();
