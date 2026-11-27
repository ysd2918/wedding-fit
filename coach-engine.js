(function (global) {
  "use strict";

  const PROFILE = {
    startDate: "2026-11-27",
    weddingDate: "2027-01-09",
    heightCm: 175,
    initWeight: 69.85,
    initWaist: 88.0,
    targetWeight: 68.0,
    targetWaist: 82.5
  };

  const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];

  const WORKOUT_LIBRARY = {
    upperA: {
      title: "상체 A (가슴·등·어깨 프레임) + 언덕 걷기",
      items: [
        "벤치프레스 4세트 × 8회 (휴식 2분)",
        "랫풀다운 또는 풀업 4세트 × 8~10회",
        "오버헤드프레스(OHP) 3세트 × 10회 (예복 어깨선 핵심)",
        "페이스풀 3세트 × 15회 (라운드숄더 교정)",
        "집 앞 언덕 오르기 15분 (오르막 큰 보폭, 내리막 천천히 걸어서 하강)"
      ]
    },
    lower: {
      title: "하체 + 코어 (대근육·내장지방 타격) + 언덕 걷기",
      items: [
        "바벨 스쿼트 또는 레그프레스 4세트 × 8~10회",
        "루마니안 데드리프트 4세트 × 10회",
        "행잉 레그레이즈 (또는 리버스 크런치) 3세트 × 12회",
        "플랭크 3세트 × 45~60초 (복횡근 수축 유지)",
        "집 앞 언덕 걷기 10분 (내리막 무릎 충격 주의)"
      ]
    },
    upperB: {
      title: "상체 B (등 두께·어깨 측면·팔) + 언덕 걷기",
      items: [
        "바벨 또는 덤벨 로우 4세트 × 8~10회",
        "인클라인 덤벨프레스 4세트 × 10회",
        "사이드 레터럴 레이즈 4세트 × 15회 (휴식 60초)",
        "바벨 컬 + 케이블 푸시다운 슈퍼세트 3세트 × 12회",
        "집 앞 언덕 걷기 15분 (오르막 빠르게, 내리막 천천히)"
      ]
    },
    tennis: {
      title: "테니스 고정 세션 (고강도 인터벌 유산소)",
      items: [
        "경기 전 어깨·고관절·발목 동적 워밍업 10분",
        "테니스 본 세션 수행 (별도 웨이트 휴식)",
        "종료 직후 드링커버리 1포 + 물 500ml로 전해질 즉시 보충"
      ]
    },
    zone2Run: {
      title: "단독 Zone 2 러닝 (지방 산화 극대화)",
      items: [
        "6:00~6:20/km 대화 가능 페이스로 35~40분 러닝 (근손실 간섭 최소화)",
        "컨디션 최상일 때만 5:30/km 페이스로 5km 수행",
        "종료 후 종아리·대퇴사두·장요근 스트레칭 10분"
      ]
    },
    recoveryReset: {
      title: "데미지 컨트롤 회복 유산소 (부기·글리코겐 리셋)",
      items: [
        "평지 빠른 걷기 또는 6:20/km 초저강도 조깅 35분 (탈수·숙취 시 걷기만 수행)",
        "림프 순환 및 복부 팽만 완화 흉추·고관절 스트레칭 10분"
      ]
    },
    peakPump: {
      title: "피크위크 전신 펌핑 컨디셔닝 (부상 방지)",
      items: [
        "평소 중량 60% 수준으로 상체 위주 12~15회 고반복 펌핑 30분 (실패지점 금지)",
        "평지 가벼운 산책 20분으로 수분·피로 관리"
      ]
    },
    rest: {
      title: "능동적 휴식 및 신경계 회복",
      items: [
        "평지 가벼운 산책 30분 (기초 활동대사량 유지)",
        "폼롤러 근막 이완 10분 및 수면 7시간 이상 확보"
      ]
    }
  };

  function parseDate(dateStr) {
    const parts = dateStr.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }

  function formatDate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function addDays(dateStr, days) {
    const dt = parseDate(dateStr);
    dt.setDate(dt.getDate() + days);
    return formatDate(dt);
  }

  function diffDays(fromStr, toStr) {
    const a = parseDate(fromStr).getTime();
    const b = parseDate(toStr).getTime();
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
    const dDay = getDDay(dateStr);
    const elapsed = Math.max(0, diffDays(PROFILE.startDate, dateStr));
    const weekNum = Math.min(6, Math.floor(elapsed / 7) + 1);

    if (dDay <= 7 && dDay >= 0) {
      return {
        weekNum: 6,
        code: "peak",
        label: "6주차 · 피크위크 부기제거",
        intensity: dDay <= 2 ? "완전 회복·컨디셔닝" : "60% 중량 펌핑 (부상방지)"
      };
    }
    if (elapsed < 14) {
      return {
        weekNum: weekNum,
        code: "adapt",
        label: weekNum + "주차 · 신경계 복구기",
        intensity: "RPE 7 (과거 70~75% 중량)"
      };
    }
    if (elapsed < 28) {
      return {
        weekNum: weekNum,
        code: "build",
        label: weekNum + "주차 · 근비대·내장지방 타격",
        intensity: "RPE 8 (과거 85~90% 중량)"
      };
    }
    return {
      weekNum: weekNum,
      code: "cut",
      label: weekNum + "주차 · 연말 방어·컷팅 마무리",
      intensity: "RPE 8 (중량 유지·밀도 향상)"
    };
  }

  function isOfficialMeasureDay(dateStr) {
    const day = getDayIndex(dateStr);
    const dDay = getDDay(dateStr);
    if (dDay <= 14 && dDay >= 0) {
      return day === 1 || day === 3 || day === 5;
    }
    return day === 1 || day === 5;
  }

  function getMeasureAlertInfo(dateStr) {
    const tomorrow = addDays(dateStr, 1);
    if (isOfficialMeasureDay(tomorrow)) {
      return {
        show: true,
        type: "tomorrow_eve",
        title: "내일 아침(" + formatDateWithDay(tomorrow) + ") 공식 체중·복부 둘레 측정 예고",
        text: "오늘 밤 자기 전 줄자와 체중계를 세면대 앞에 꺼내두세요. 내일 기상 직후·배변 후·물 마시기 전 배꼽 높이에서 힘을 빼고 측정합니다."
      };
    }
    if (isOfficialMeasureDay(dateStr)) {
      return {
        show: true,
        type: "today_morning",
        title: "오늘은 공식 체중·복부 둘레 측정일입니다",
        text: "기상 직후 공복 상태에서 측정한 체중과 배꼽 높이 복부 둘레를 아래 기록란에 입력해 주세요."
      };
    }
    return { show: false };
  }

  // 기본 요일별 운동 배치 (테니스 요일 동적 반영)
  function getBaseWorkoutForDay(dateStr, tennisDay) {
    const day = getDayIndex(dateStr);
    const dDay = getDDay(dateStr);

    if (dDay <= 2 && dDay >= 0) return "rest";
    if (dDay <= 7 && dDay > 2) {
      if (day === tennisDay) return "tennis";
      return day % 2 === 1 ? "peakPump" : "recoveryReset";
    }

    if (day === tennisDay) return "tennis";

    // 테니스 요일을 제외한 나머지 6일에 상체A, 하체, 상체B, Zone2러닝 2회, 휴식 1회 균등 배치
    const nonTennisDays = [1, 2, 3, 4, 5, 6, 0].filter(function (d) {
      return d !== tennisDay;
    });
    const slot = nonTennisDays.indexOf(day);
    // 월~일 흐름 기준: 하체(월급여소진) / 러닝 / 상체B / 상체A / 러닝 / 휴식
    const pattern = ["lower", "zone2Run", "upperB", "upperA", "zone2Run", "rest"];
    // 시작일 11/27(금)이 자연스럽게 상체A가 되도록 금요일 보정
    if (dateStr === "2026-11-27" && day !== tennisDay) return "upperA";
    return pattern[slot >= 0 ? slot : 0];
  }

  function getRecentDebtCount(dateStr, logs) {
    let debtDays = 0;
    for (let i = 1; i <= 4; i++) {
      const d = addDays(dateStr, -i);
      const l = logs[d];
      if (l && (l.alcohol === "heavy" || l.diet === "overeat")) {
        debtDays++;
      }
    }
    return debtDays;
  }

  function findMissedStrengthThisWeek(dateStr, logs, tennisDay) {
    const dayIdx = getDayIndex(dateStr);
    const diffToMon = dayIdx === 0 ? 6 : dayIdx - 1;
    for (let i = diffToMon; i >= 1; i--) {
      const pastDate = addDays(dateStr, -i);
      if (pastDate < PROFILE.startDate) continue;
      const base = getBaseWorkoutForDay(pastDate, tennisDay);
      const isStrength = base === "upperA" || base === "lower" || base === "upperB";
      const log = logs[pastDate];
      if (isStrength && log && log.workoutDone === "skipped") {
        return base;
      }
    }
    return null;
  }

  function buildMeals(mode, ctx) {
    if (ctx.isPeakWeek) {
      return [
        "12:30 [1차 무유당·저염] WPI 1.5스쿱(40g) + 바나나 반 개 (유제품·고포드맵 채소 배제)",
        "17:30 [2차 운동 전후] WPI 1스쿱(30g) + 흰쌀밥/떡 소량 (장내 가스 없는 글리코겐 보충)",
        "19:30 [3차 저염 본식] 구운 살코기/흰살생선 220g + 백미/현미 반 공기 + 익힌 애호박·시금치 (국물·찌개·김치 염분 제한)"
      ];
    }

    if (ctx.heavyAlcoholYesterday) {
      return [
        "10:30 [해독 오픈 · 유연 14:10] 달걀 3개(또는 맑은 북엇국 건더기) + 방울토마토 10알 (간 글루타치온 합성 시스테인 + 칼륨 배출)",
        "14:30 [아미노산 보충] 무유당 WPI 1.5스쿱(40g) + 아몬드 10알",
        "18:30 [저염 리셋 본식] 살코기/생선 200g + 시금치·브로콜리·아보카도 등 칼륨 채소 듬뿍 + 잡곡밥 반 공기 (20시 전 마감)"
      ];
    }

    const extraScoopText = ctx.proteinDeficitYesterday
      ? "WPI 1.5~2스쿱(45g, 어제 부족분 보충)"
      : "WPI 1.5스쿱(40g)";

    const carbText = ctx.calorieTrim > 0
      ? "잡곡밥 반 공기(최근 모임 초과열량 -80kcal 미세 차감)"
      : "잡곡밥 2/3공기";

    if (mode === "204") {
      return [
        "18:00 [1차 공복 해제 · 퇴근 직후] 무유당 " + extraScoopText + " + 차전자피 5g(또는 방울토마토 12알) — 혈당 스파이크 억제 및 MPS 점화",
        "19:30 [2차 무유당 본식] 살코기·생선 220g + " + carbText + " + 쌈채소/구운채소 + 올리브오일 1스푼",
        "21:30 [마감 보충] 단백질 부족 시 삶은 달걀 2개 추가 후 식사 창 종료"
      ];
    }

    // 기본값: 평일 간편 16:8 (3회 분할)
    return [
      "12:30 [1차 간편 점심] 무유당 " + extraScoopText + " + 아몬드 한 줌 + 바나나 반 개(또는 삶은 달걀 2개) — 2분 컷 근합성 1차 스위치",
      "18:00 [2차 퇴근 직후] 무유당 WPI 1스쿱(30g) + 차전자피 5g(또는 오이/방울토마토) — 저녁 웨이트 출력 확보 및 폭식 차단",
      "19:45 [3차 무유당 본식] 살코기·목살·생선 200g + " + carbText + " + 채소 듬뿍 (유제품·치즈 배제)"
    ];
  }

  function generateDailyPlan(dateStr, state) {
    const settings = state.settings || {};
    const tennisDay = Number(settings.tennisDay !== undefined ? settings.tennisDay : 4);
    const logs = state.logs || {};
    const override = (state.overrides && state.overrides[dateStr]) || {};

    const dDay = getDDay(dateStr);
    const phase = getPhaseInfo(dateStr);
    const prevDate = addDays(dateStr, -1);
    const prevLog = logs[prevDate] || null;

    const isPeakWeek = dDay <= 7 && dDay >= 0;
    const heavyAlcoholYesterday = !!(prevLog && prevLog.alcohol === "heavy");
    const lightAlcoholYesterday = !!(prevLog && prevLog.alcohol === "light");
    const overeatYesterday = !!(prevLog && prevLog.diet === "overeat");
    const highFatigueYesterday = !!(prevLog && prevLog.fatigue === "high");
    const proteinDeficitYesterday = !!(prevLog && prevLog.protein > 0 && prevLog.protein < 115);
    const recentDebtDays = getRecentDebtCount(dateStr, logs);

    // 1. 기본 운동 결정 및 적응형 재설계
    let workoutKey = getBaseWorkoutForDay(dateStr, tennisDay);
    const reasons = [];

    if (isPeakWeek) {
      reasons.push("결혼식 D-" + dDay + " 피크위크 구간입니다. 근육 미세손상과 염증성 수분 저류를 막기 위해 고중량을 중단하고 부기 배출과 펌핑에만 집중합니다.");
    } else if (heavyAlcoholYesterday) {
      if (workoutKey !== "tennis") {
        workoutKey = highFatigueYesterday ? "recoveryReset" : "lower";
      }
      reasons.push(
        highFatigueYesterday
          ? "어제 과음과 피로 누적이 함께 기록되어 고중량 웨이트 시 부상 및 코르티솔 급증 위험이 큽니다. 오늘은 저강도 회복 유산소로 알코올 부기와 림프 순환만 정상화합니다."
          : "어제 음주·안주로 간과 근육에 잉여 글리코겐이 가득 찬 상태입니다. 굶지 않고 대근육(하체) 세션으로 잉여 에너지를 근합성 연료로 태워 내장지방 전환을 차단합니다."
      );
    } else if (highFatigueYesterday && workoutKey !== "tennis") {
      workoutKey = "recoveryReset";
      reasons.push("전날 수면 부족·피로도가 '높음'으로 기록되었습니다. 3개월 휴식 후 복귀기에는 중추신경계 피로 상태에서 무리한 중량 수행보다 하루 능동적 회복이 주간 근합성 총량에 유리합니다.");
    } else {
      const missedStrength = findMissedStrengthThisWeek(dateStr, logs, tennisDay);
      if (missedStrength && (workoutKey === "zone2Run" || workoutKey === "rest")) {
        workoutKey = missedStrength;
        reasons.push("이번 주 미수행된 근력 세션을 오늘로 자동 당겨 배치했습니다. 정장 핏 프레임 복구는 유산소보다 주 3회 근합성 빈도 사수가 최우선입니다.");
      } else {
        if (workoutKey === "upperA" || workoutKey === "upperB") {
          reasons.push("예복 자켓의 어깨·등 실루엣을 살리는 상체 프레임 세션이며, 직후 15분 언덕 걷기로 유리 지방산 연소를 마무리합니다.");
        } else if (workoutKey === "lower") {
          reasons.push("인체 최대 근육군인 하체·둔근을 동원해 인슐린 민감도를 높이고 복부 내장지방 대사를 강하게 자극하는 날입니다.");
        } else if (workoutKey === "zone2Run") {
          reasons.push("웨이트 없는 날 단독 Zone 2 러닝(6:00/km 전후)을 배치해 근합성 간섭(AMPK-mTOR 충돌) 없이 순수 지방 산화 비율을 높입니다.");
        } else if (workoutKey === "tennis") {
          reasons.push("고정 테니스 날입니다. 코트 위 스프린트가 훌륭한 인터벌 유산소 역할을 하므로 별도 하체·웨이트를 겹치지 않아 관절을 보호합니다.");
        } else {
          reasons.push("근섬유 초과회복이 실제로 일어나는 휴식일입니다. 가벼운 산책으로 활동대사량만 유지하세요.");
        }
      }
    }

    // 2. 식단 모드 및 칼로리/단백질 계산
    let mode = override.mode || settings.defaultDietMode || "168";
    const calorieTrim = (!isPeakWeek && recentDebtDays > 0) ? 80 : 0;
    let targetKcal = 1750 - calorieTrim;
    let targetProtein = proteinDeficitYesterday ? 140 : 135;

    if (workoutKey === "tennis" || workoutKey === "lower") {
      targetKcal += 100;
    }

    // 3. 수분·전해질 처방 분기 (드링커버리 vs 레몬소금물)
    let hydration = "공복 물 + 무가당 레몬즙 + 소금 한 꼬집 (인슐린 자극 0%, 하루 총 수분 2.5L)";
    if (heavyAlcoholYesterday || lightAlcoholYesterday) {
      hydration = "기상 직후 드링커버리 1포 + 물 500ml 최우선 섭취 (SGLT1 수송체 급속 수분 흡수 및 칼륨·마그네슘 보충, 하루 물 2.8L)";
    } else if (workoutKey === "tennis") {
      hydration = "낮 공복엔 레몬+소금물 / 테니스 종료 직후 드링커버리 1포로 발한 전해질 즉시 복구";
    } else if (isPeakWeek) {
      hydration = dDay <= 2
        ? "수분 평소대로 2.2L 분배 섭취 (급격한 단수 금지, 국물·나트륨만 철저히 제한)"
        : "물 3.0L 충분히 섭취해 항이뇨호르몬(알도스테론)을 낮춰 자연스러운 부기 배출 유도";
    }

    // 4. 사용자 수동/채팅 오버라이드 적용
    if (override.workoutKey && WORKOUT_LIBRARY[override.workoutKey]) {
      workoutKey = override.workoutKey;
    }
    const baseLib = WORKOUT_LIBRARY[workoutKey] || WORKOUT_LIBRARY.rest;
    const workoutTitle = override.workoutTitle || baseLib.title;
    const workoutIntensity = override.workoutIntensity || phase.intensity;
    const workoutItems = override.workoutItems || baseLib.items.slice();

    let meals = override.meals || buildMeals(mode, {
      isPeakWeek: isPeakWeek,
      heavyAlcoholYesterday: heavyAlcoholYesterday,
      proteinDeficitYesterday: proteinDeficitYesterday,
      calorieTrim: calorieTrim
    });

    if (override.partyTonight) {
      targetKcal = 1650;
      meals = [
        "12:30 [모임 대비 단백질 선점] 무유당 WPI 1.5스쿱(40g) + 삶은 달걀 2개 (낮 탄수화물·지방 세이빙)",
        "17:30 [출발 1시간 전 방어막] WPI 1스쿱(30g) + 차전자피 5g — 위 배출 지연으로 모임 폭식 방지",
        "저녁 모임 [실전 방어] 주종: 무가당 하이볼·위스키 또는 삿포로 실버컵(저당) 1~2캔 이내 / 안주: 회·수육·목살·소고기 위주, 술 1잔당 물 1잔 필수"
      ];
      hydration = "낮에는 레몬+소금물 / 귀가 직후 자기 전 드링커버리 1포 + 물 500ml 미리 섭취해 내일 숙취·부기 선제 차단";
      reasons.push("오늘 저녁 모임 변수가 반영되어 낮 칼로리를 비우고 단백질을 선점하는 방어 식단으로 전환했습니다.");
    }

    if (override.hydration) hydration = override.hydration;
    if (override.customNote) reasons.push(override.customNote);

    if (overeatYesterday && !heavyAlcoholYesterday) {
      reasons.push("어제 초과 섭취한 열량은 오늘 굶어서 빼지 않고(근손실 방지), 향후 나흘간 저녁 밥 양에서 하루 80kcal씩 티 안 나게 분산 차감합니다.");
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

  // API-Free 대화형 협상 및 즉시 조정 엔진
  function negotiatePlan(inputRaw, dateStr, currentPlan, state) {
    const text = (inputRaw || "").trim();
    const prevOverride = (state.overrides && state.overrides[dateStr]) || {};
    const nextOverride = Object.assign({}, prevOverride);
    let reply = "";

    if (text === "why" || text.indexOf("근거") !== -1 || text.indexOf("왜") !== -1) {
      reply =
        "[오늘 처방의 생리학적 근거]\n" +
        currentPlan.coachBriefing +
        "\n\n• 식단(" + (currentPlan.mode === "168" ? "간편 16:8" : "20:4") + "): 1회 30~45g씩 무유당 WPI로 아미노산을 분할 공급해 근단백 합성(MPS)을 극대화하면서 인슐린 스파이크와 유당 복부팽만을 차단합니다.";
      return { reply: reply, updatedOverride: null };
    }

    if (
      text === "party_tonight" ||
      text.indexOf("술") !== -1 ||
      text.indexOf("회식") !== -1 ||
      text.indexOf("청첩장") !== -1 ||
      text.indexOf("외식") !== -1 ||
      text.indexOf("맥주") !== -1 ||
      text.indexOf("와인") !== -1
    ) {
      nextOverride.partyTonight = true;
      reply =
        "오늘 저녁 모임 방어 모드로 즉시 재설계했습니다.\n" +
        "1) 출발 전 WPI 1스쿱+차전자피로 위장을 먼저 채워 안주 폭식을 막으세요.\n" +
        "2) 주종은 무가당 하이볼/위스키가 최선이며, 맥주가 당기면 삿포로 실버컵(당질 70% 감소) 1~2캔 또는 드라이 와인 1~2잔 이내로 방어하세요.\n" +
        "3) 귀가 후 자기 전 드링커버리 1포를 마시고 자면 내일 복부 수분 저류가 절반 이하로 줄어듭니다.";
      return { reply: reply, updatedOverride: nextOverride };
    }

    if (text === "switch_204" || text.indexOf("20:4") !== -1 || text.indexOf("점심 못") !== -1) {
      nextOverride.mode = "204";
      reply =
        "오늘 식단을 평일 20:4 압축 모드로 변경했습니다. 퇴근 직후 무유당 WPI + 식이섬유(차전자피/방울토마토)를 먼저 드시고 샤워 후 본식을 드셔주시면 소화 부담 없이 근합성 스위치가 켜집니다.";
      return { reply: reply, updatedOverride: nextOverride };
    }

    if (text.indexOf("16:8") !== -1 || text.indexOf("점심 먹") !== -1) {
      nextOverride.mode = "168";
      reply =
        "근합성 효율이 가장 높은 간편 16:8 (3회 단백질 분할) 모드로 복귀했습니다.";
      return { reply: reply, updatedOverride: nextOverride };
    }

    if (
      text === "joint_fatigue" ||
      text.indexOf("피로") !== -1 ||
      text.indexOf("피곤") !== -1 ||
      text.indexOf("무릎") !== -1 ||
      text.indexOf("어깨") !== -1 ||
      text.indexOf("휴식") !== -1 ||
      text.indexOf("쉬고") !== -1
    ) {
      if (text.indexOf("무릎") !== -1) {
        nextOverride.workoutKey = "upperB";
        nextOverride.workoutItems = [
          "바벨/덤벨 로우 4세트 × 10회",
          "인클라인 덤벨프레스 4세트 × 10회",
          "사이드 레터럴 레이즈 4세트 × 15회",
          "평지 가벼운 걷기 20분 (무릎 보호를 위해 언덕 내리막 및 러닝 제외)"
        ];
        nextOverride.workoutTitle = "무릎 보호 상체 세션 + 평지 걷기";
        reply = "무릎 부담을 피하기 위해 하체/언덕 내리막을 제외하고 상체 프레임 세션 + 평지 걷기로 즉시 교체했습니다.";
      } else {
        nextOverride.workoutKey = "rest";
        nextOverride.workoutIntensity = "능동적 회복 (부상 방지)";
        reply =
          "피로 누적 시 무리한 훈련은 코르티솔을 높여 오히려 복부 지방 감량을 방해합니다. 오늘은 과감히 능동적 휴식(산책 30분)으로 전환하고, 빠진 근력 볼륨은 내일 이후 일정에서 자동 보완합니다.";
      }
      return { reply: reply, updatedOverride: nextOverride };
    }

    if (text === "swap_workout" || text.indexOf("바꾸") !== -1 || text.indexOf("웨이트") !== -1 || text.indexOf("러닝") !== -1 || text.indexOf("언덕") !== -1) {
      const isCurrentlyRunOrRest =
        currentPlan.workoutKey === "zone2Run" ||
        currentPlan.workoutKey === "rest" ||
        currentPlan.workoutKey === "recoveryReset";

      if (text.indexOf("러닝") !== -1 && !isCurrentlyRunOrRest) {
        nextOverride.workoutKey = "zone2Run";
        reply = "오늘 운동을 단독 Zone 2 러닝(6:00/km, 35~40분)으로 교체했습니다. 오늘 미룬 웨이트는 이번 주 남은 요일에 자동 재배치됩니다.";
      } else if (text.indexOf("언덕") !== -1) {
        const items = currentPlan.workoutItems.slice();
        items.push("추가 처방: 집 앞 언덕 오르기 +10분 연장 (내리막은 천천히 걸어서 무릎 보호)");
        nextOverride.workoutItems = items;
        reply = "집 앞 언덕 걷기 볼륨을 추가 반영했습니다. 내리막에서는 절대 뛰지 말고 천천히 걸어 내려오세요.";
      } else if (isCurrentlyRunOrRest) {
        nextOverride.workoutKey = "upperA";
        nextOverride.workoutIntensity = "볼륨 85% 조절 수행";
        reply = "오늘 일정을 상체 프레임 웨이트 + 언덕 걷기 15분으로 당겨왔습니다. 컨디션에 맞춰 실패지점 직전 2회 여유를 남기고 수행하세요.";
      } else {
        nextOverride.workoutKey = "zone2Run";
        reply = "오늘 웨이트를 단독 Zone 2 러닝으로 스왑했습니다. 내장지방 산화에 집중하시고 근력 세션은 다음 가용 요일로 이동합니다.";
      }
      return { reply: reply, updatedOverride: nextOverride };
    }

    if (text.indexOf("중량") !== -1) {
      nextOverride.workoutIntensity = "중량 -10% 하향 · 정확한 템포 집중";
      reply = "목표 중량을 10% 낮추고 이완 네거티브 자극에 집중하도록 조정했습니다. 부상 없이 꾸준히 볼륨을 채우는 것이 1월 9일 정장 핏에 훨씬 유리합니다.";
      return { reply: reply, updatedOverride: nextOverride };
    }

    reply =
      "입력하신 내용을 바탕으로 조정하려면 키워드를 포함해 말씀해 주세요.\n" +
      "• 지원 키워드: [술자리/맥주/외식], [웨이트/러닝 바꾸기], [언덕 추가], [피곤/휴식/무릎], [20:4/16:8], [중량 낮춤]\n" +
      "• 복합적인 상담이 필요하면 우측 상단 [AI 심층상담 브리핑 복사]를 눌러 Gemini와 상의 후 JSON 코드를 붙여넣으세요.";
    return { reply: reply, updatedOverride: null };
  }

  // 당일 기록 평가 및 익일 계획 브리핑 생성
  function evaluateTodayAndPreviewTomorrow(dateStr, log, state) {
    const messages = [];

    // 1. 체중/복부 평가
    if (log.weight) {
      const stats = computeStats(state, dateStr);
      const diffAvg = (log.weight - stats.avgWeight7d).toFixed(2);
      if (diffAvg > 0.5 && (log.alcohol !== "none" || log.diet === "overeat")) {
        messages.push("체중이 최근 평균보다 높지만 체지방이 아니라 글리코겐(1g당 물 3g 결합)과 나트륨 수분 저류입니다. 절대 굶지 마세요.");
      } else {
        messages.push("현재 7일 이동평균 체중은 " + stats.avgWeight7d.toFixed(2) + "kg으로 1/9 목표(68.0kg)를 향해 순항 중입니다.");
      }
    }

    if (log.waist) {
      const whtr = (log.waist / PROFILE.heightCm).toFixed(2);
      messages.push("복부 둘레 " + log.waist + "cm (WHtR " + whtr + ") 기록 완료. 목표 82.5cm까지 -" + Math.max(0, log.waist - (state.settings.targetWaist || 82.5)).toFixed(1) + "cm 남았습니다.");
    }

    // 2. 단백질/식단/음주/운동 피드백
    if (log.protein >= 125) {
      messages.push("단백질 " + log.protein + "g 달성! 감량기 근손실 방어선(체중당 1.8g 이상)을 완벽히 지켰습니다.");
    } else {
      messages.push("오늘 단백질(" + log.protein + "g)이 목표보다 약간 부족해 내일 점심/간식 WPI 용량을 +0.5스쿱 자동 상향했습니다.");
    }

    if (log.alcohol === "heavy") {
      messages.push("과음이 기록되어 내일 아침 '드링커버리 급속 수분 보충 + 칼륨 해독 식단 + 글리코겐 소모 운동'으로 데미지 컨트롤 경로를 재탐색했습니다.");
    } else if (log.alcohol === "light") {
      messages.push("모임에서 저당 주종·소량으로 훌륭하게 선방하셨습니다! 내일 오전 수분만 충분히 채우면 내장지방 타격은 거의 없습니다.");
    }

    if (log.workoutDone === "skipped") {
      messages.push("오늘 쉬어간 운동 볼륨은 실패가 아니라 회복으로 처리하고, 이번 주 남은 일정에 우선순위로 자동 재배치했습니다.");
    }

    const tomorrowStr = addDays(dateStr, 1);
    const tomorrowPlan = generateDailyPlan(tomorrowStr, state);
    messages.push(
      "\n[내일(" + formatDateWithDay(tomorrowStr) + ") 자동 설계 완료]\n" +
      "• 운동: " + tomorrowPlan.workoutTitle + "\n" +
      "• 수분: " + tomorrowPlan.hydration
    );

    return {
      tomorrowStr: tomorrowStr,
      evaluationText: messages.join("\n• "),
      tomorrowPlan: tomorrowPlan
    };
  }

  function computeStats(state, upToDateStr) {
    const logs = state.logs || {};
    const dates = Object.keys(logs).sort();
    let latestWeight = PROFILE.initWeight;
    let latestWaist = PROFILE.initWaist;
    const recentWeights = [];

    for (let i = 0; i < dates.length; i++) {
      const d = dates[i];
      if (upToDateStr && d > upToDateStr) continue;
      const entry = logs[d];
      if (entry.weight && Number(entry.weight) > 30) {
        latestWeight = Number(entry.weight);
        recentWeights.push(latestWeight);
      }
      if (entry.waist && Number(entry.waist) > 50) {
        latestWaist = Number(entry.waist);
      }
    }

    const last7 = recentWeights.slice(-7);
    const avgWeight7d = last7.length
      ? last7.reduce(function (a, b) { return a + b; }, 0) / last7.length
      : PROFILE.initWeight;

    const targetWaist = (state.settings && Number(state.settings.targetWaist)) || PROFILE.targetWaist;
    const targetWhtr = (targetWaist / PROFILE.heightCm).toFixed(2);

    return {
      latestWeight: latestWeight,
      avgWeight7d: avgWeight7d,
      latestWaist: latestWaist,
      targetWeight: PROFILE.targetWeight,
      targetWaist: targetWaist,
      targetWhtr: targetWhtr
    };
  }

  function buildAiBriefingPrompt(dateStr, currentPlan, state) {
    const stats = computeStats(state, dateStr);
    const recentLogs = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(dateStr, -i);
      if (state.logs && state.logs[d]) {
        recentLogs.push(d + ": " + JSON.stringify(state.logs[d]));
      }
    }

    return [
      "나는 2027년 1월 9일 결혼식을 앞둔 175cm 남성(시작 69.85kg/88cm -> 목표 68kg/82.5cm, 무유당 WPI 16:8 기본, 주1회 테니스+근력3회+러닝/언덕)이야.",
      "기준일: " + dateStr + " (D-" + currentPlan.dDay + ")",
      "현재 상태: 최근체중 " + stats.latestWeight + "kg (7일평균 " + stats.avgWeight7d.toFixed(2) + "kg), 복부둘레 " + stats.latestWaist + "cm",
      "최근 7일 기록:\n" + (recentLogs.length ? recentLogs.join("\n") : "아직 기록 없음"),
      "오늘 앱 기본 처방: " + currentPlan.workoutTitle + " / 식단모드 " + currentPlan.mode,
      "",
      "[내 질문/고민 작성란]: 여기에 오늘 컨디션이나 고민을 적어주세요.",
      "",
      "답변 마지막에는 내 웹앱에 바로 붙여넣을 수 있게 아래 JSON 코드블록 형식도 함께 출력해줘:",
      '{"dateStr":"' + dateStr + '","mode":"168","workoutTitle":"수정 운동명","workoutIntensity":"강도","workoutItems":["항목1","항목2"],"meals":["1차 식단","2차 식단","3차 식단"],"hydration":"수분가이드","customNote":"AI 코치 조정 사유"}'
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