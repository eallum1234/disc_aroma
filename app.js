const DISC_TYPES = ["D", "I", "S", "C"];

const COLORS = {
  D: "#cb6b72",
  I: "#e9a93f",
  S: "#6f8f7a",
  C: "#6c92b5"
};

const DISC_PROFILES = {
  D: {
    label: "주도형",
    activity: "능동형",
    orientation: "과업지향",
    strength: "결단력, 추진력, 실행력",
    overState: "압박감, 조급함, 통제 욕구",
    recoveryDirection: "실행력과 자기주도감을 회복하는 방향",
    strengthenOils: ["로즈마리", "사이프러스", "페퍼민트", "레몬"],
    softenOils: ["라벤더", "프랑킨센스", "시더우드", "만다린"]
  },
  I: {
    label: "사교형",
    activity: "능동형",
    orientation: "대인지향",
    strength: "표현력, 낙관성, 관계 확장성",
    overState: "산만함, 감정 과잉, 과도한 외부 자극",
    recoveryDirection: "표현력과 즐거운 관계 에너지를 회복하는 방향",
    strengthenOils: ["오렌지", "만다린", "버가못", "일랑일랑"],
    softenOils: ["프랑킨센스", "티트리", "시더우드"]
  },
  S: {
    label: "안정형",
    activity: "수동형",
    orientation: "대인지향",
    strength: "안정감, 배려, 지속성",
    overState: "변화 회피, 무기력, 지나친 양보",
    recoveryDirection: "안정감과 내면의 리듬을 회복하는 방향",
    strengthenOils: ["라벤더", "시더우드", "프랑킨센스"],
    softenOils: ["레몬그라스", "페퍼민트", "그레이프프룻"]
  },
  C: {
    label: "신중형",
    activity: "수동형",
    orientation: "과업지향",
    strength: "분석력, 정확성, 집중력",
    overState: "과분석, 긴장, 완벽주의",
    recoveryDirection: "정리력과 집중감을 회복하는 방향",
    strengthenOils: ["유칼립투스", "티트리", "레몬", "로즈마리"],
    softenOils: ["오렌지", "만다린", "일랑일랑"]
  }
};

const ENVIRONMENT_NOTES = {
  직장: "직장 환경에서는 역할 수행과 성과 압박 때문에 M 점수가 높아진 에너지를 먼저 살펴봅니다.",
  가정: "가정 환경에서는 회복감과 생활 리듬이 중요하므로 L에서 강하지만 M에서 낮아진 에너지를 함께 봅니다.",
  관계: "관계 환경에서는 표현, 배려, 거리감 조절이 중요하므로 대인지향 에너지의 과사용과 소진을 세밀하게 봅니다.",
  수업: "수업 환경에서는 집중, 발표, 참여 리듬이 중요하므로 과업지향과 능동형 에너지의 균형을 함께 봅니다."
};

const DEFAULT_VALUES = {
  D: { M: 50, L: 50 },
  I: { M: 50, L: 50 },
  S: { M: 50, L: 50 },
  C: { M: 50, L: 50 }
};

const SAMPLE_VALUES = {
  D: { M: 72, L: 55 },
  I: { M: 48, L: 58 },
  S: { M: 38, L: 66 },
  C: { M: 61, L: 52 }
};

const scoreGrid = document.querySelector("#scoreGrid");
const form = document.querySelector("#discForm");
const sampleButton = document.querySelector("#sampleButton");

function createScoreControls() {
  scoreGrid.innerHTML = DISC_TYPES.map((type) => {
    const profile = DISC_PROFILES[type];
    return `
      <article class="score-card">
        <header>
          <div>
            <span class="disc-badge" style="background:${COLORS[type]}">${type}</span>
          </div>
          <small>${profile.label} · ${profile.activity} · ${profile.orientation}</small>
        </header>
        ${createScoreRow(type, "M", "적응")}
        ${createScoreRow(type, "L", "자연")}
      </article>
    `;
  }).join("");
}

function createScoreRow(type, styleKey, label) {
  const id = `${styleKey}_${type}`;
  return `
    <div class="score-row">
      <label for="${id}">${label}</label>
      <input id="${id}_range" data-score="${id}" type="range" min="0" max="100" value="50" />
      <input id="${id}" data-score="${id}" type="number" min="0" max="100" value="50" inputmode="numeric" />
    </div>
  `;
}

function clampScore(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return 0;
  return Math.min(100, Math.max(0, number));
}

function syncScoreInputs(event) {
  const source = event.target;
  const scoreKey = source.dataset.score;
  if (!scoreKey) return;

  const value = clampScore(source.value);
  document.querySelectorAll(`[data-score="${scoreKey}"]`).forEach((input) => {
    input.value = value;
  });
  renderResult();
}

function getScores() {
  return DISC_TYPES.reduce((scores, type) => {
    scores[type] = {
      M: clampScore(document.querySelector(`#M_${type}`).value),
      L: clampScore(document.querySelector(`#L_${type}`).value)
    };
    return scores;
  }, {});
}

function getSelectedEnvironment() {
  return document.querySelector('input[name="environment"]:checked').value;
}

function analyze(scores) {
  const rows = DISC_TYPES.map((type) => ({
    type,
    M: scores[type].M,
    L: scores[type].L,
    gap: scores[type].M - scores[type].L,
    absGap: Math.abs(scores[type].M - scores[type].L)
  }));

  const maxM = maxBy(rows, "M");
  const minM = minBy(rows, "M");
  const maxL = maxBy(rows, "L");
  const largestGap = rows.slice().sort((a, b) => b.absGap - a.absGap || b.M - a.M)[0];

  const states = rows.flatMap((row) => getStates(row, maxM, minM, maxL, largestGap.absGap));
  const primary = states[0] || buildFallbackState(maxM);
  const secondary = states.find((state) => state.type !== primary.type && state.priority <= 3);

  const recommendedOils = unique([
    ...primary.oils,
    ...(secondary ? secondary.oils.slice(0, 2) : [])
  ]).slice(0, 3);

  const avoidOils = unique([
    ...getOppositeOils(primary),
    ...(secondary ? getOppositeOils(secondary).slice(0, 2) : [])
  ]).filter((oil) => !recommendedOils.includes(oil)).slice(0, 4);

  return {
    rows,
    maxM,
    minM,
    maxL,
    largestGap,
    primary,
    secondary,
    recommendedOils,
    avoidOils
  };
}

function getStates(row, maxM, minM, maxL, largestAbsGap) {
  const profile = DISC_PROFILES[row.type];
  const states = [];

  if (largestAbsGap >= 5 && row.absGap === largestAbsGap) {
    states.push(buildState(row, "gapFocus", 1));
  }

  if (row.type === maxM.type && row.gap > 0) {
    states.push({
      type: row.type,
      label: `${row.type} 현재 압박 에너지`,
      direction: "완화 우선",
      meaning: "환경 때문에 과하게 쓰는 힘",
      sentence: `현재 ${row.type} 에너지를 원래보다 많이 사용하고 있어. 이 에너지는 ${profile.strength}으로 작용할 수 있지만, 과해지면 ${profile.overState}로 이어질 수 있어.`,
      oils: profile.softenOils,
      mode: "soften",
      priority: 2
    });
  }

  if (row.type === maxL.type && row.M < row.L) {
    states.push({
      type: row.type,
      label: `${row.type} 회복 필요 에너지`,
      direction: "회복 우선",
      meaning: "본래 리듬에서 멀어진 상태",
      sentence: `본래 ${row.type} 에너지가 강한 편이지만, 현재는 그 힘이 줄어든 상태로 보여. 그래서 ${profile.recoveryDirection}이 필요해.`,
      oils: profile.strengthenOils,
      mode: "strengthen",
      priority: 3
    });
  }

  if (row.type === minM.type && row.M <= 45) {
    states.push({
      type: row.type,
      label: `${row.type} 보완 필요`,
      direction: "필요 시 강화",
      meaning: "현재 약하게 쓰는 에너지",
      sentence: `현재 ${row.type} 에너지가 가장 낮게 나타나서 ${profile.recoveryDirection}을 보완해도 좋아.`,
      oils: profile.strengthenOils,
      mode: "strengthen",
      priority: 4
    });
  }

  if (row.M >= 65 && row.L >= 65) {
    states.push({
      type: row.type,
      label: `${row.type} 핵심 성향`,
      direction: "균형 유지",
      meaning: "익숙하고 강한 에너지",
      sentence: `${row.type} 에너지는 적응 스타일과 자연 스타일 모두에서 높아 핵심 성향으로 보여. 무리하게 더 끌어올리기보다 균형을 유지하는 편이 좋아.`,
      oils: profile.softenOils.slice(0, 2).concat(profile.strengthenOils.slice(0, 1)),
      mode: "balance",
      priority: 5
    });
  }

  return states.sort((a, b) => a.priority - b.priority);
}

function buildState(row, id, priority) {
  const profile = DISC_PROFILES[row.type];

  if (row.gap >= 5) {
    return {
      type: row.type,
      label: `${row.type} 과사용`,
      direction: "완화",
      meaning: "원래보다 많이 쓰는 에너지",
      sentence: `현재 ${row.type} 에너지를 원래보다 많이 사용하고 있어. 이 에너지는 ${profile.strength}으로 작용할 수 있지만, 과해지면 ${profile.overState}로 이어질 수 있어.`,
      oils: profile.softenOils,
      mode: "soften",
      priority
    };
  }

  if (row.gap <= -5) {
    return {
      type: row.type,
      label: `${row.type} 소진/억제`,
      direction: "회복/강화",
      meaning: "원래 에너지가 줄어든 상태",
      sentence: `본래 ${row.type} 에너지가 강한 편이지만, 현재는 그 힘이 줄어든 상태로 보여. 그래서 ${profile.recoveryDirection}이 필요해.`,
      oils: profile.strengthenOils,
      mode: "strengthen",
      priority
    };
  }

  return {
    type: row.type,
    label: `${row.type} 균형권`,
    direction: "균형 유지",
    meaning: "큰 변화 없이 유지되는 에너지",
    sentence: `${row.type} 에너지는 자연 스타일과 적응 스타일의 차이가 크지 않아 현재는 균형권으로 볼 수 있어.`,
    oils: profile.softenOils.slice(0, 2).concat(profile.strengthenOils.slice(0, 1)),
    mode: "balance",
    priority: priority + 4
  };
}

function buildFallbackState(row) {
  const profile = DISC_PROFILES[row.type];
  return {
    type: row.type,
    label: `${row.type} 균형 점검`,
    direction: "균형 유지",
    meaning: "현재 가장 많이 쓰는 에너지",
    sentence: `${row.type} 에너지가 현재 가장 높게 나타나고 있어. ${profile.strength}을 살리되 과하게 밀어붙이지 않는 조합이 좋아.`,
    oils: profile.softenOils.slice(0, 2).concat(profile.strengthenOils.slice(0, 1)),
    mode: "balance",
    priority: 6
  };
}

function getOppositeOils(state) {
  const profile = DISC_PROFILES[state.type];
  if (state.mode === "soften") return profile.strengthenOils;
  if (state.mode === "strengthen") return profile.softenOils;
  return [];
}

function maxBy(items, key) {
  return items.slice().sort((a, b) => b[key] - a[key])[0];
}

function minBy(items, key) {
  return items.slice().sort((a, b) => a[key] - b[key])[0];
}

function unique(items) {
  return [...new Set(items)];
}

function renderResult() {
  const scores = getScores();
  const environment = getSelectedEnvironment();
  const result = analyze(scores);
  const status = [result.primary.label, result.secondary?.label].filter(Boolean).join(" + ");

  document.querySelector("#mainStatus").textContent = status;
  document.querySelector("#scentDirection").textContent = result.primary.direction;
  document.querySelector("#interpretation").textContent = buildInterpretation(result);
  document.querySelector("#environmentNote").textContent = ENVIRONMENT_NOTES[environment];
  renderChips("#recommendedOils", result.recommendedOils);
  renderChips("#avoidOils", result.avoidOils.length ? result.avoidOils : ["과한 단일 방향 사용"]);
  drawChart(result.rows);
}

function buildInterpretation(result) {
  const parts = [result.primary.sentence];
  if (result.secondary) parts.push(result.secondary.sentence);

  const oils = result.recommendedOils.join(", ");
  parts.push(`이번 블렌딩은 ${result.primary.direction} 방향을 중심으로, ${oils} 조합을 추천해.`);
  return parts.join(" ");
}

function renderChips(selector, oils) {
  document.querySelector(selector).innerHTML = oils
    .map((oil) => `<span class="chip">${oil}</span>`)
    .join("");
}

function drawChart(rows) {
  const canvas = document.querySelector("#discChart");
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const chartTop = 36;
  const chartBottom = height - 48;
  const chartHeight = chartBottom - chartTop;
  const groupWidth = width / rows.length;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#d9e2dc";
  ctx.lineWidth = 1;
  ctx.font = "13px Segoe UI, sans-serif";
  ctx.fillStyle = "#52605a";

  [0, 25, 50, 75, 100].forEach((tick) => {
    const y = chartBottom - (tick / 100) * chartHeight;
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(width - 18, y);
    ctx.stroke();
    ctx.fillText(String(tick), 12, y + 4);
  });

  rows.forEach((row, index) => {
    const center = groupWidth * index + groupWidth / 2 + 18;
    const barWidth = 28;
    const mHeight = (row.M / 100) * chartHeight;
    const lHeight = (row.L / 100) * chartHeight;

    ctx.fillStyle = COLORS[row.type];
    ctx.fillRect(center - barWidth - 5, chartBottom - mHeight, barWidth, mHeight);
    ctx.fillStyle = "#cfd9d2";
    ctx.fillRect(center + 5, chartBottom - lHeight, barWidth, lHeight);

    ctx.fillStyle = "#19201d";
    ctx.font = "bold 16px Segoe UI, sans-serif";
    ctx.fillText(row.type, center - 5, height - 18);

    ctx.fillStyle = row.gap >= 0 ? "#405d4b" : "#865055";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.fillText(`Gap ${row.gap > 0 ? "+" : ""}${row.gap}`, center - 26, chartTop - 12);
  });

  ctx.fillStyle = "#52605a";
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.fillText("색상: 적응 스타일 M", width - 180, 20);
  ctx.fillText("회색: 자연 스타일 L", width - 180, 38);
}

function setValues(values) {
  DISC_TYPES.forEach((type) => {
    ["M", "L"].forEach((key) => {
      const scoreKey = `${key}_${type}`;
      const value = values[type][key];
      document.querySelectorAll(`[data-score="${scoreKey}"]`).forEach((input) => {
        input.value = value;
      });
    });
  });
  renderResult();
}

createScoreControls();
scoreGrid.addEventListener("input", syncScoreInputs);
form.addEventListener("change", renderResult);
form.addEventListener("reset", () => {
  window.setTimeout(() => setValues(DEFAULT_VALUES), 0);
});
sampleButton.addEventListener("click", () => setValues(SAMPLE_VALUES));
setValues(DEFAULT_VALUES);
