/**
 * 참 잘했어요 일본어 — 메인 애플리케이션 컨트롤러
 * - 2단 표지 진입(TTS 오디오 잠금 해제)
 * - 이중 언어 Web Speech API: 한국어 엄마 구어체(ko-KR, pitch 1.05, rate 0.88) + 일본어 원어민 발음(ja-JP, rate 0.85)
 * - 단원 첫 문제: ko-KR "첫 번째 글자야, 들어봐." → 400ms → ja-JP 발음
 * - Press & Hold '살짝 힌트' (토글 금지, contextmenu/selectstart 차단)
 * - 50음도 10줄 + 10문제 종합 시험 + 50음도 진도 벽보(히라가나/가타카나 탭) + localStorage(goodjob_japanese_v1)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'goodjob_japanese_v1';
  var DATA = window.KanaData;
  var ENGINE = window.StrokeEngine;
  var adManager = window.GoodJobAdManager || null;
  var analytics = window.GoodJobAnalytics.createAnalyticsStore({
    appId: 'goodjob-japanese',
    appTitle: '참 잘했어요 일본어',
    scoringRulesVersion: 'japanese-rules-v1.0',
    scoringRubric: { perfect: 10, order: 7, traced: 5, wrong: 0 }
  });

  // =========================================================
  // 1. 상태 & localStorage 관리
  // =========================================================
  function createDefaultProgress() {
    return {
      chars: {},
      rowBest: { hiragana: {}, katakana: {} },
      rowStamps: { hiragana: {}, katakana: {} },
      examBest: { hiragana: null, katakana: null },
      lastPosition: null,
      showKoPronHint: true
    };
  }

  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress();
      var parsed = JSON.parse(raw);
      return {
        chars: parsed.chars || {},
        rowBest: {
          hiragana: (parsed.rowBest && parsed.rowBest.hiragana) || {},
          katakana: (parsed.rowBest && parsed.rowBest.katakana) || {}
        },
        rowStamps: {
          hiragana: (parsed.rowStamps && parsed.rowStamps.hiragana) || {},
          katakana: (parsed.rowStamps && parsed.rowStamps.katakana) || {}
        },
        examBest: {
          hiragana: parsed.examBest && typeof parsed.examBest.hiragana === 'number' ? parsed.examBest.hiragana : null,
          katakana: parsed.examBest && typeof parsed.examBest.katakana === 'number' ? parsed.examBest.katakana : null
        },
        lastPosition: parsed.lastPosition || null,
        showKoPronHint: typeof parsed.showKoPronHint === 'boolean' ? parsed.showKoPronHint : true
      };
    } catch (e) {
      return createDefaultProgress();
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch (e) {
      // 스토리지 비활성 환경 무시
    }
  }

  var state = {
    view: 'cover',
    boardTab: 'hiragana',
    progress: loadProgress(),
    session: null,
    strokes: [],
    currentStroke: null,
    isDrawing: false,
    activePointerId: null,
    isHintHolding: false,
    isTracingMode: false,
    traceFailCount: 0,
    pendingOrderResult: null,
    isBusy: false,
    speechRunId: 0,
    speakTimers: [],
    autoNextTimer: null,
    toastTimer: null,
    canvasCssSize: 320,
    praiseIndex: 0,
    currentHintCount: 0,
    currentWrongReasons: [],
    speakLog: [],
    audioUnlocked: false,
    lastScore100: 100,
    deferredInstallPrompt: null
  };

  var guideRenderer = ENGINE.createGuideRenderer();

  // =========================================================
  // 2. DOM 참조
  // =========================================================
  var el = {
    views: {
      cover: document.getElementById('view-cover'),
      lobby: document.getElementById('view-lobby'),
      practice: document.getElementById('view-practice'),
      result: document.getElementById('view-result'),
      board: document.getElementById('view-board'),
      dashboard: document.getElementById('view-dashboard')
    },
    coverProgressNote: document.getElementById('cover-progress-note'),
    btnOpenNotebook: document.getElementById('btn-open-notebook'),

    btnBackCover: document.getElementById('btn-back-cover'),
    lobbyTotalBadge: document.getElementById('lobby-total-badge'),
    resumeBanner: document.getElementById('resume-banner'),
    resumeTitle: document.getElementById('resume-title'),
    btnResume: document.getElementById('btn-resume'),
    toggleKoHintLobby: document.getElementById('toggle-ko-hint-lobby'),
    badgeHiragana: document.getElementById('badge-hiragana'),
    badgeKatakana: document.getElementById('badge-katakana'),
    hiraganaRowSelect: document.getElementById('hiragana-row-select'),
    katakanaRowSelect: document.getElementById('katakana-row-select'),
    btnOpenBoard: document.getElementById('btn-open-board'),
    btnOpenDashboard: document.getElementById('btn-open-dashboard'),
    btnVoiceTest: document.getElementById('btn-voice-test'),
    btnResetProgress: document.getElementById('btn-reset-progress'),

    btnGoLobby: document.getElementById('btn-go-lobby'),
    practiceCourseLabel: document.getElementById('practice-course-label'),
    practiceProgressText: document.getElementById('practice-progress-text'),
    practiceProgressBar: document.getElementById('practice-progress-bar'),
    btnSpeak: document.getElementById('btn-speak'),
    btnSpeakSlow: document.getElementById('btn-speak-slow'),
    btnStartChallenge10: document.getElementById('btn-start-challenge10'),
    btnShareResult: document.getElementById('btn-share-result'),
    btnInstallAppResult: document.getElementById('btn-install-app-result'),
    installGuideModal: document.getElementById('install-guide-modal'),
    btnCloseInstallModal: document.getElementById('btn-close-install-modal'),
    btnOkInstallModal: document.getElementById('btn-ok-install-modal'),
    feedbackBanner: document.getElementById('feedback-banner'),
    feedbackBadge: document.getElementById('feedback-badge'),
    feedbackText: document.getElementById('feedback-text'),
    koPronPill: document.getElementById('ko-pron-pill'),
    btnToggleKoHintInline: document.getElementById('btn-toggle-ko-hint-inline'),
    modeChip: document.getElementById('mode-chip'),
    btnHint: document.getElementById('btn-hint'),
    canvasFrame: document.getElementById('canvas-frame'),
    guideCanvas: document.getElementById('guide-canvas'),
    drawCanvas: document.getElementById('draw-canvas'),
    gradeOverlay: document.getElementById('grade-overlay'),
    gradeSvg: document.getElementById('grade-svg'),
    controlsWriting: document.getElementById('controls-writing'),
    controlsOrderReview: document.getElementById('controls-order-review'),
    btnClear: document.getElementById('btn-clear'),
    btnUndo: document.getElementById('btn-undo'),
    btnSubmit: document.getElementById('btn-submit'),
    btnReplayGuide: document.getElementById('btn-replay-guide'),
    btnRetryOrder: document.getElementById('btn-retry-order'),
    btnNextAfterOrder: document.getElementById('btn-next-after-order'),
    traceEscapeRow: document.getElementById('trace-escape-row'),
    btnSkipTrace: document.getElementById('btn-skip-trace'),

    resultCourseName: document.getElementById('result-course-name'),
    resultScoreNum: document.getElementById('result-score-num'),
    resultSummaryText: document.getElementById('result-summary-text'),
    resultMomPraise: document.getElementById('result-mom-praise'),
    resultStamp: document.getElementById('result-stamp'),
    stampLabel: document.getElementById('stamp-label'),
    resultGrid: document.getElementById('result-grid'),
    btnNextCourse: document.getElementById('btn-next-course'),
    btnRetryCourse: document.getElementById('btn-retry-course'),
    btnResultBoard: document.getElementById('btn-result-board'),
    btnResultDashboard: document.getElementById('btn-result-dashboard'),
    btnResultLobby: document.getElementById('btn-result-lobby'),

    btnBoardLobby: document.getElementById('btn-board-lobby'),
    boardCountBadge: document.getElementById('board-count-badge'),
    tabHiragana: document.getElementById('tab-hiragana'),
    tabKatakana: document.getElementById('tab-katakana'),
    tabHiraCount: document.getElementById('tab-hira-count'),
    tabKataCount: document.getElementById('tab-kata-count'),
    boardTableHeading: document.getElementById('board-table-heading'),
    boardGojuonMatrix: document.getElementById('board-gojuon-matrix'),

    btnDashLobby: document.getElementById('btn-dash-lobby'),
    dashRulesBadge: document.getElementById('dash-rules-badge'),
    dashKpiSessions: document.getElementById('dash-kpi-sessions'),
    dashKpiAvg: document.getElementById('dash-kpi-avg'),
    dashKpiHints: document.getElementById('dash-kpi-hints'),
    dashKpiWeak: document.getElementById('dash-kpi-weak'),
    dashTopWrong: document.getElementById('dash-top-wrong'),
    dashReasons: document.getElementById('dash-reasons'),
    dashTrend: document.getElementById('dash-trend'),
    dashShareText: document.getElementById('dash-share-text'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnPrintReport: document.getElementById('btn-print-report'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnImportJson: document.getElementById('btn-import-json'),
    inputImportJson: document.getElementById('input-import-json'),

    toast: document.getElementById('toast')
  };

  var drawCtx = el.drawCanvas.getContext('2d');
  var guideCtx = el.guideCanvas.getContext('2d');

  // =========================================================
  // 3. 이중 언어 Web Speech API (다정한 엄마 ko-KR + 원어민 ja-JP)
  // =========================================================
  var cachedKoVoice = null;
  var cachedJaVoice = null;

  function pickVoiceByLang(langPrefix, preferredKeywords) {
    if (!('speechSynthesis' in window)) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    var filtered = voices.filter(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf(langPrefix) === 0;
    });
    if (filtered.length === 0) return null;
    for (var i = 0; i < preferredKeywords.length; i++) {
      for (var j = 0; j < filtered.length; j++) {
        if (filtered[j].name.toLowerCase().indexOf(preferredKeywords[i]) !== -1) {
          return filtered[j];
        }
      }
    }
    return filtered[0];
  }

  function refreshVoices() {
    cachedKoVoice = pickVoiceByLang('ko', ['sunhi', 'yuna', 'heami', 'sora', 'google', 'female']);
    cachedJaVoice = pickVoiceByLang('ja', ['nanami', 'kyoko', 'haruka', 'ayumi', 'o-ren', 'google', 'female']);
  }

  if ('speechSynthesis' in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function clearSpeakTimers() {
    state.speakTimers.forEach(function (id) { clearTimeout(id); });
    state.speakTimers = [];
  }

  function addSpeakTimer(fn, ms) {
    var id = setTimeout(fn, ms);
    state.speakTimers.push(id);
    return id;
  }

  function stopSpeaking() {
    state.speechRunId += 1;
    clearSpeakTimers();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    el.btnSpeak.classList.remove('speaking');
  }

  function speakUtteranceItem(item, runId, onFinish) {
    if (runId !== state.speechRunId) return;

    var lang = item.lang || 'ko-KR';
    var isJa = lang.toLowerCase().indexOf('ja') === 0;
    var rate = typeof item.rate === 'number' ? item.rate : (isJa ? 0.85 : 0.88);
    var pitch = typeof item.pitch === 'number' ? item.pitch : (isJa ? 1.0 : 1.05);

    state.speakLog.push({
      text: item.text,
      lang: lang,
      rate: rate,
      pitch: pitch,
      at: Date.now()
    });
    if (state.speakLog.length > 300) state.speakLog.shift();

    if (!('speechSynthesis' in window)) {
      if (typeof onFinish === 'function') onFinish();
      return;
    }

    var finished = false;
    function doneOnce() {
      if (finished) return;
      finished = true;
      el.btnSpeak.classList.remove('speaking');
      if (runId === state.speechRunId && typeof onFinish === 'function') {
        onFinish();
      }
    }

    try {
      var utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = lang;
      utter.rate = rate;
      utter.pitch = pitch;

      if (isJa) {
        if (!cachedJaVoice) refreshVoices();
        if (cachedJaVoice) utter.voice = cachedJaVoice;
      } else {
        if (!cachedKoVoice) refreshVoices();
        if (cachedKoVoice) utter.voice = cachedKoVoice;
      }

      var started = false;
      utter.onstart = function () {
        started = true;
        if (runId === state.speechRunId) el.btnSpeak.classList.add('speaking');
        addSpeakTimer(function () {
          if (!finished) doneOnce();
        }, Math.max(2400, item.text.length * 240 + 1600));
      };
      utter.onend = doneOnce;
      utter.onerror = doneOnce;

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);

      // 헤드리스/음성팩 미설치 환경에서도 체인이 멈추지 않도록 안전 폴백
      var voicesNow = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var fallbackMs = voicesNow.length === 0 ? 120 : Math.max(1400, item.text.length * 160 + 900);
      addSpeakTimer(function () {
        if (!started && !finished) doneOnce();
      }, fallbackMs);
    } catch (e) {
      doneOnce();
    }
  }

  function nextPerfectPraise() {
    var list = DATA.MOM_VOICES.perfect;
    var msg = list[state.praiseIndex % list.length];
    state.praiseIndex += 1;
    return msg;
  }

  function speakSequence(steps, initialDelayMs, onAllDone) {
    stopSpeaking();
    var runId = state.speechRunId;
    var delay = typeof initialDelayMs === 'number' ? initialDelayMs : 0;

    function runIndex(idx) {
      if (runId !== state.speechRunId) return;
      if (idx >= steps.length) {
        if (typeof onAllDone === 'function') onAllDone();
        return;
      }
      var step = steps[idx];
      if (step.pauseMs) {
        addSpeakTimer(function () { runIndex(idx + 1); }, step.pauseMs);
      } else {
        speakUtteranceItem(step, runId, function () {
          runIndex(idx + 1);
        });
      }
    }

    if (delay > 0) {
      addSpeakTimer(function () { runIndex(0); }, delay);
    } else {
      runIndex(0);
    }
  }

  function splitBreathChunks(text) {
    var raw = String(text || '').trim();
    if (!raw) return [];
    return raw
      .replace(/,\s*/g, '\n')
      .replace(/([!?])\s+/g, '$1\n')
      .split('\n')
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  function speakKo(text, delayMs, onDone) {
    var chunks = splitBreathChunks(text);
    var steps = [];
    for (var i = 0; i < chunks.length; i++) {
      if (i > 0) steps.push({ pauseMs: 250 });
      steps.push({ lang: 'ko-KR', text: chunks[i], pitch: 1.05, rate: 0.88 });
    }
    speakSequence(steps, delayMs || 0, onDone);
  }

  function speakKoThenProceed(text, minHoldMs, afterPauseMs, nextFn) {
    var startedAt = Date.now();
    var proceeded = false;
    function scheduleNext() {
      if (proceeded) return;
      proceeded = true;
      var elapsed = Date.now() - startedAt;
      var waitMs = Math.max(afterPauseMs, minHoldMs - elapsed);
      state.autoNextTimer = setTimeout(nextFn, waitMs);
    }
    speakKo(text, 0, scheduleNext);
  }

  function unlockMobileAudioOnce() {
    if (state.audioUnlocked) return;
    state.audioUnlocked = true;
    if ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
      try {
        var silent = new window.SpeechSynthesisUtterance('');
        silent.volume = 0;
        window.speechSynthesis.speak(silent);
      } catch (e) {}
    }
  }

  function speakJa(text, delayMs, customRate) {
    var rate = typeof customRate === 'number' ? customRate : 1.0;
    speakSequence([{ lang: 'ja-JP', text: text, pitch: 1.0, rate: rate }], delayMs || 0);
  }

  function speakQuestionPrompt(item, questionIndex) {
    if (questionIndex === 0) {
      // 단원 첫 문제만: ko-KR "첫 글자야." → 350ms 쉼 → ja-JP 발음
      speakSequence([
        { lang: 'ko-KR', text: DATA.MOM_VOICES.firstQuestionIntro || '첫 글자야.', pitch: 1.05, rate: 0.88 },
        { pauseMs: 350 },
        { lang: 'ja-JP', text: item.speech, pitch: 1.0, rate: 0.85 }
      ], 350);
    } else {
      // 이후 문제들은 일본어 원어민 발음만 또렷하게 호명
      speakJa(item.speech, 420);
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.toast.classList.add('hidden');
    }, 2400);
  }

  // =========================================================
  // 4. 한글 발음 안내 토글 동기화
  // =========================================================
  function syncKoPronHintUI() {
    var visible = !!state.progress.showKoPronHint;
    el.toggleKoHintLobby.checked = visible;
    el.btnToggleKoHintInline.setAttribute('aria-pressed', visible ? 'true' : 'false');
    el.btnToggleKoHintInline.textContent = visible ? '발음 안내 숨기기' : '발음 안내 보기';

    var item = getCurrentItem();
    if (visible && item) {
      el.koPronPill.textContent = '💬 ' + item.hintText;
      el.koPronPill.classList.remove('pron-hidden');
    } else {
      el.koPronPill.textContent = '👂 일본어 소리만 듣고 맞춰보기';
      el.koPronPill.classList.add('pron-hidden');
    }
  }

  function setShowKoPronHint(val) {
    state.progress.showKoPronHint = !!val;
    saveProgress();
    syncKoPronHintUI();
  }

  // =========================================================
  // 5. 화면 전환 & 로비 / 벽보 렌더링
  // =========================================================
  function showView(viewName, options) {
    var keepSpeech = options && options.keepSpeech;
    if (!keepSpeech) stopSpeaking();
    guideRenderer.stop();
    state.isHintHolding = false;
    el.btnHint.classList.remove('holding');
    if (state.autoNextTimer) {
      clearTimeout(state.autoNextTimer);
      state.autoNextTimer = null;
    }

    state.view = viewName;
    Object.keys(el.views).forEach(function (key) {
      el.views[key].classList.toggle('view-active', key === viewName);
    });

    if (viewName === 'cover') {
      el.views.cover.classList.remove('cover-opening');
      renderCover();
      if (adManager) adManager.hideBanner();
    } else if (viewName === 'lobby') {
      renderLobby();
      if (adManager) adManager.showBanner('lobby', document.getElementById('ad-slot-lobby'));
    } else if (viewName === 'result') {
      if (adManager) adManager.showBanner('result', document.getElementById('ad-slot-result'));
    } else if (viewName === 'board') {
      renderBoard();
      if (adManager) adManager.hideBanner();
    } else if (viewName === 'dashboard') {
      renderDashboard();
      if (adManager) adManager.hideBanner();
    } else if (viewName === 'practice') {
      if (adManager) adManager.hideBanner();
      requestAnimationFrame(resizeCanvases);
    }
    window.scrollTo(0, 0);
  }

  function countCompletedChars(script) {
    if (!script) return Object.keys(state.progress.chars).length;
    var list = DATA.getAllByScript(script);
    var cnt = 0;
    for (var i = 0; i < list.length; i++) {
      if (state.progress.chars[list[i].char]) cnt++;
    }
    return cnt;
  }

  function renderCover() {
    var done = countCompletedChars();
    el.coverProgressNote.textContent =
      done > 0 ? '지금까지 ' + done + '자나 썼네!' : '우리 아가 첫 일본어 공책';
  }

  function openNotebookFromCover() {
    if (state.view !== 'cover') return;
    var greeting = DATA.pickRandom(DATA.MOM_VOICES.coverOpen);
    speakKo(greeting, 0);
    el.views.cover.classList.add('cover-opening');
    setTimeout(function () {
      el.views.cover.classList.remove('cover-opening');
      showView('lobby', { keepSpeech: true });
    }, 360);
  }

  function populateRowSelect(selectEl, script) {
    var rows = DATA.getRows(script);
    var currentVal = selectEl.value;
    selectEl.innerHTML = '';
    rows.forEach(function (row) {
      var opt = document.createElement('option');
      opt.value = String(row.rowIndex);
      var best = state.progress.rowBest[script][String(row.rowIndex)];
      var countTag = row.items.length + '자';
      opt.textContent =
        (row.rowIndex + 1) + '줄 · ' + row.rowName + ' (' + row.items[0].char + '~' + row.items[row.items.length - 1].char + ', ' + countTag + ')' +
        (typeof best === 'number' ? ' · ' + best + '점' : '');
      selectEl.appendChild(opt);
    });
    if (currentVal !== '' && Number(currentVal) >= 0 && Number(currentVal) < rows.length) {
      selectEl.value = currentVal;
    } else if (
      state.progress.lastPosition &&
      state.progress.lastPosition.script === script &&
      state.progress.lastPosition.mode === 'row'
    ) {
      selectEl.value = String(state.progress.lastPosition.rowIndex || 0);
    }
  }

  function renderLobby() {
    var totalDone = countCompletedChars();
    el.lobbyTotalBadge.textContent = totalDone + ' / 92자 썼어요';

    var hiraRowsDone = Object.keys(state.progress.rowStamps.hiragana).length;
    el.badgeHiragana.textContent = (hiraRowsDone === 10 ? '🏆 ' : hiraRowsDone > 0 ? '🏅 ' : '') + hiraRowsDone + ' / 10줄 완주';
    el.badgeHiragana.classList.toggle('scored', hiraRowsDone > 0);

    var kataRowsDone = Object.keys(state.progress.rowStamps.katakana).length;
    el.badgeKatakana.textContent = (kataRowsDone === 10 ? '🏆 ' : kataRowsDone > 0 ? '🏅 ' : '') + kataRowsDone + ' / 10줄 완주';
    el.badgeKatakana.classList.toggle('scored', kataRowsDone > 0);

    populateRowSelect(el.hiraganaRowSelect, 'hiragana');
    populateRowSelect(el.katakanaRowSelect, 'katakana');
    syncKoPronHintUI();

    var lp = state.progress.lastPosition;
    if (lp) {
      el.resumeBanner.classList.remove('hidden');
      if (lp.mode === 'exam') {
        el.resumeTitle.textContent = (lp.script === 'katakana' ? '2부 가타카나' : '1부 히라가나') + ' · 10문제 종합 시험';
      } else {
        var row = DATA.getRow(lp.script || 'hiragana', lp.rowIndex || 0);
        el.resumeTitle.textContent = row.title;
      }
    } else {
      el.resumeBanner.classList.add('hidden');
    }
  }

  function statusClassOf(char) {
    var rec = state.progress.chars[char];
    if (!rec) return '';
    return rec.status === 'perfect' ? 'st-perfect' : rec.status === 'order' ? 'st-order' : rec.status === 'traced' ? 'st-traced' : '';
  }

  function statusStampOf(char) {
    var rec = state.progress.chars[char];
    if (!rec) return '';
    return rec.status === 'perfect' ? '◎' : rec.status === 'order' ? '△' : rec.status === 'traced' ? '✎' : '';
  }

  function renderBoard() {
    var totalDone = countCompletedChars();
    var hiraDone = countCompletedChars('hiragana');
    var kataDone = countCompletedChars('katakana');
    el.boardCountBadge.textContent = totalDone + ' / 92';
    el.tabHiraCount.textContent = hiraDone + '/46';
    el.tabKataCount.textContent = kataDone + '/46';

    var script = state.boardTab;
    el.tabHiragana.classList.toggle('active', script === 'hiragana');
    el.tabHiragana.setAttribute('aria-selected', script === 'hiragana' ? 'true' : 'false');
    el.tabKatakana.classList.toggle('active', script === 'katakana');
    el.tabKatakana.setAttribute('aria-selected', script === 'katakana' ? 'true' : 'false');

    el.boardTableHeading.textContent =
      script === 'katakana' ? '가타카나 50음도 (10줄 · 46자)' : '히라가나 50음도 (10줄 · 46자)';

    el.boardGojuonMatrix.innerHTML = '';
    var rows = DATA.getRows(script);
    rows.forEach(function (row) {
      var rowBtn = document.createElement('button');
      rowBtn.type = 'button';
      rowBtn.className = 'gojuon-row-btn';
      rowBtn.setAttribute('aria-label', row.title + ' 바로 쓰기');
      rowBtn.addEventListener('click', function () {
        startRowCourse(script, row.rowIndex);
      });

      var labelSpan = document.createElement('span');
      labelSpan.className = 'gojuon-row-label';
      labelSpan.textContent = row.rowName;
      rowBtn.appendChild(labelSpan);

      var slots = DATA.GOJUON_SLOTS[row.rowIndex];
      slots.forEach(function (itemIdx) {
        var cell = document.createElement('span');
        if (itemIdx === null || !row.items[itemIdx]) {
          cell.className = 'gojuon-cell gojuon-cell-empty';
          cell.setAttribute('aria-hidden', 'true');
        } else {
          var it = row.items[itemIdx];
          var stClass = statusClassOf(it.char);
          var stMark = statusStampOf(it.char);
          cell.className = 'gojuon-cell ' + stClass;
          cell.innerHTML =
            '<span class="gojuon-char">' + it.char + '</span>' +
            '<span class="gojuon-ko">' + it.koRead.replace('(조사)', '') + '</span>' +
            (stMark ? '<span class="gojuon-stamp">' + stMark + '</span>' : '');
        }
        rowBtn.appendChild(cell);
      });

      el.boardGojuonMatrix.appendChild(rowBtn);
    });
  }

  function renderDashboard() {
    var sum = analytics.getSummary();
    el.dashRulesBadge.textContent = sum.scoringRulesVersion;
    el.dashKpiSessions.textContent = sum.totalSessions + '회';
    el.dashKpiAvg.textContent = sum.avgScore + '점';
    el.dashKpiHints.textContent = sum.totalHints + '회';
    el.dashKpiWeak.textContent = sum.weakCharCount + '자';

    el.dashTopWrong.innerHTML = '';
    if (sum.topWrongChars.length === 0) {
      el.dashTopWrong.innerHTML = '<p class="dash-empty">아직 틀린 글자 기록이 없어! 한 줄 쓰고 오면 여기에 차곡차곡 쌓여.</p>';
    } else {
      sum.topWrongChars.forEach(function (c, idx) {
        var row = document.createElement('div');
        row.className = 'dash-top-row';
        row.innerHTML =
          '<span class="dash-rank">' + (idx + 1) + '</span>' +
          '<span class="dash-top-char">' + c.char + '</span>' +
          '<div class="dash-top-meta">아쉬움·오답 <strong>' + c.wrongCount + '회</strong> · 힌트 ' + c.hintUses + '회</div>' +
          '<span class="dash-reason-tag">' + c.topReasonLabel + '</span>';
        el.dashTopWrong.appendChild(row);
      });
    }

    el.dashReasons.innerHTML = '';
    sum.reasonBreakdown.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'dash-bar-row';
      row.innerHTML =
        '<div class="dash-bar-head"><span>' + r.label + '</span><strong>' + r.count + '회 (' + r.pct + '%)</strong></div>' +
        '<div class="dash-bar-track"><div class="dash-bar-fill reason-' + r.key + '" style="width:' + r.pct + '%;"></div></div>';
      el.dashReasons.appendChild(row);
    });

    el.dashTrend.innerHTML = '';
    if (sum.recentTrend.length === 0) {
      el.dashTrend.innerHTML = '<p class="dash-empty">아직 끝낸 줄이 없네! 오늘 첫 줄부터 써볼까?</p>';
    } else {
      sum.recentTrend.forEach(function (t) {
        var row = document.createElement('div');
        row.className = 'dash-trend-row';
        row.innerHTML =
          '<div class="dash-trend-top"><span class="dash-trend-title">' + t.courseTitle + '</span><span class="dash-trend-score">' + t.score100 + '점</span></div>' +
          '<div class="dash-bar-track"><div class="dash-bar-fill" style="width:' + Math.max(4, t.score100) + '%;"></div></div>' +
          '<span class="dash-trend-sub">' + t.dateLabel + ' · 힌트 ' + t.hintUses + '회 · 아쉬움·오답 ' + t.wrongTotal + '자</span>';
        el.dashTrend.appendChild(row);
      });
    }

    el.dashShareText.value = analytics.buildShareSummaryText();
  }

  // =========================================================
  // 6. 코스 시작 & 문제 출제
  // =========================================================
  function startRowCourse(script, rowIndex) {
    var safeScript = script === 'katakana' ? 'katakana' : 'hiragana';
    var row = DATA.getRow(safeScript, rowIndex);

    state.session = {
      mode: 'row',
      script: safeScript,
      rowIndex: row.rowIndex,
      title: row.title,
      shortLabel: (safeScript === 'katakana' ? '가타카나' : '히라가나') + ' · ' + row.rowName,
      items: row.items.slice(),
      index: 0,
      results: []
    };

    state.progress.lastPosition = { mode: 'row', script: safeScript, rowIndex: row.rowIndex };
    saveProgress();

    showView('practice');
    loadCurrentQuestion();
  }

  function startChallenge10() {
    var hiraItems = DATA.getExamItems('hiragana', 5);
    var kataItems = DATA.getExamItems('katakana', 5);
    var items = hiraItems.concat(kataItems);

    state.session = {
      mode: 'challenge10',
      script: 'hiragana',
      rowIndex: 0,
      title: '🎯 일본어 받아쓰기 100점 챌린지 (10문제)',
      shortLabel: '10문제 챌린지',
      items: items,
      index: 0,
      results: []
    };

    showView('practice');
    loadCurrentQuestion();
  }

  function startExamCourse(script) {
    var safeScript = script === 'katakana' ? 'katakana' : 'hiragana';
    var items = DATA.getExamItems(safeScript, 10);
    var label = safeScript === 'katakana' ? '2부 가타카나 · 10문제 종합 시험' : '1부 히라가나 · 10문제 종합 시험';

    state.session = {
      mode: 'exam',
      script: safeScript,
      rowIndex: 0,
      title: label,
      shortLabel: (safeScript === 'katakana' ? '가타카나' : '히라가나') + ' 종합 시험',
      items: items,
      index: 0,
      results: []
    };

    state.progress.lastPosition = { mode: 'exam', script: safeScript, rowIndex: 0 };
    saveProgress();

    showView('practice');
    loadCurrentQuestion();
  }

  function getCurrentItem() {
    return state.session ? state.session.items[state.session.index] || null : null;
  }

  function setFeedback(type, badge, message) {
    el.feedbackBanner.className = 'feedback-banner';
    if (type) el.feedbackBanner.classList.add('state-' + type);
    if (badge) {
      el.feedbackBadge.textContent = badge;
      el.feedbackBadge.classList.remove('hidden');
    } else {
      el.feedbackBadge.classList.add('hidden');
    }
    el.feedbackText.textContent = message;
  }

  function loadCurrentQuestion() {
    var item = getCurrentItem();
    if (!item) return;

    state.isBusy = false;
    state.isHintHolding = false;
    state.isTracingMode = false;
    state.traceFailCount = 0;
    state.pendingOrderResult = null;
    state.currentHintCount = 0;
    state.currentWrongReasons = [];
    state.strokes = [];
    state.currentStroke = null;
    guideRenderer.stop();
    hideGradeOverlay();

    var curNum = state.session.index + 1;
    var totalNum = state.session.items.length;
    el.practiceCourseLabel.textContent = state.session.shortLabel;
    el.practiceProgressText.textContent = curNum + ' / ' + totalNum;
    el.practiceProgressBar.style.width = Math.round((curNum / totalNum) * 100) + '%';

    el.modeChip.textContent = '듣고 쓰기';
    el.modeChip.classList.remove('trace-mode');
    el.btnHint.classList.remove('holding');
    el.btnHint.classList.remove('hidden');
    el.controlsWriting.classList.remove('hidden');
    el.controlsOrderReview.classList.add('hidden');
    el.traceEscapeRow.classList.add('hidden');

    syncKoPronHintUI();
    setFeedback('', '', DATA.pickRandom(DATA.MOM_VOICES.writingReady));
    clearDrawCanvas();
    clearGuideCanvas();
    updateActionButtons();

    speakQuestionPrompt(item, state.session.index);
  }

  // =========================================================
  // 7. 고해상도 원고지 먹물 캔버스
  // =========================================================
  function resizeCanvases() {
    var rect = el.canvasFrame.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    var size = Math.max(160, Math.floor(Math.min(rect.width, rect.height || rect.width)));
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var prevSize = state.canvasCssSize;
    state.canvasCssSize = size;

    [el.guideCanvas, el.drawCanvas].forEach(function (cvs) {
      cvs.width = Math.round(size * dpr);
      cvs.height = Math.round(size * dpr);
    });
    guideCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (prevSize && prevSize !== size && state.strokes.length > 0) {
      var ratio = size / prevSize;
      state.strokes.forEach(function (st) {
        st.points.forEach(function (p) { p.x *= ratio; p.y *= ratio; });
      });
    }
    redrawAllStrokes();
    refreshGuideLayer();
  }

  function clearDrawCanvas() {
    drawCtx.clearRect(0, 0, state.canvasCssSize, state.canvasCssSize);
  }

  function clearGuideCanvas() {
    guideCtx.clearRect(0, 0, state.canvasCssSize, state.canvasCssSize);
  }

  function refreshGuideLayer() {
    var item = getCurrentItem();
    if (!item) return;
    clearGuideCanvas();
    if (state.isTracingMode) {
      ENGINE.createGuideRenderer().renderHint(
        guideCtx, state.canvasCssSize, state.canvasCssSize, item.strokes,
        { lineColor: 'rgba(217, 67, 54, 0.22)', badgeColor: 'rgba(217, 67, 54, 0.85)' }
      );
    } else if (state.isHintHolding) {
      guideRenderer.renderHint(guideCtx, state.canvasCssSize, state.canvasCssSize, item.strokes);
    }
  }

  function drawSmoothStroke(ctx, points) {
    if (!points || points.length === 0) return;
    var baseW = Math.max(9, state.canvasCssSize * 0.036);
    ctx.save();
    ctx.strokeStyle = '#1A1A1A';
    ctx.fillStyle = '#1A1A1A';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, baseW * 0.48, 0, Math.PI * 2);
    ctx.fill();
    if (points.length === 1) { ctx.restore(); return; }

    var prevMid = points[0];
    for (var i = 1; i < points.length; i++) {
      var pPrev = points[i - 1], pCurr = points[i];
      var mid = { x: (pPrev.x + pCurr.x) / 2, y: (pPrev.y + pCurr.y) / 2 };
      var dx = pCurr.x - pPrev.x, dy = pCurr.y - pPrev.y;
      var speed = Math.sqrt(dx * dx + dy * dy) / Math.max(1, (pCurr.t || 0) - (pPrev.t || 0));
      ctx.lineWidth = baseW * Math.max(0.84, Math.min(1.12, 1.08 - speed * 0.16));
      ctx.beginPath();
      ctx.moveTo(prevMid.x, prevMid.y);
      ctx.quadraticCurveTo(pPrev.x, pPrev.y, mid.x, mid.y);
      ctx.stroke();
      prevMid = mid;
    }
    var last = points[points.length - 1];
    ctx.lineWidth = baseW * 0.94;
    ctx.beginPath();
    ctx.moveTo(prevMid.x, prevMid.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }

  function redrawAllStrokes() {
    clearDrawCanvas();
    for (var i = 0; i < state.strokes.length; i++) drawSmoothStroke(drawCtx, state.strokes[i].points);
    if (state.currentStroke) drawSmoothStroke(drawCtx, state.currentStroke.points);
  }

  function getLocalPoint(e) {
    var rect = el.drawCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
      t: Date.now()
    };
  }

  function onPointerDown(e) {
    if (state.isBusy || state.pendingOrderResult) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    state.isDrawing = true;
    state.activePointerId = e.pointerId;
    document.body.classList.add('drawing-active');
    if (el.drawCanvas.setPointerCapture) {
      try { el.drawCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    }
    state.currentStroke = { points: [getLocalPoint(e)] };
    redrawAllStrokes();
  }

  function onPointerMove(e) {
    if (!state.isDrawing || e.pointerId !== state.activePointerId) return;
    e.preventDefault();
    var pt = getLocalPoint(e);
    var pts = state.currentStroke.points;
    var last = pts[pts.length - 1];
    var dx = pt.x - last.x, dy = pt.y - last.y;
    if (dx * dx + dy * dy < 2.25) return;
    pts.push(pt);
    redrawAllStrokes();
  }

  function onPointerEnd(e) {
    if (!state.isDrawing || e.pointerId !== state.activePointerId) return;
    e.preventDefault();
    state.isDrawing = false;
    state.activePointerId = null;
    document.body.classList.remove('drawing-active');
    if (state.currentStroke && state.currentStroke.points.length > 0) {
      state.strokes.push(state.currentStroke);
    }
    state.currentStroke = null;
    redrawAllStrokes();
    updateActionButtons();
  }

  function updateActionButtons() {
    var hasStrokes = state.strokes.length > 0;
    el.btnClear.disabled = !hasStrokes || state.isBusy;
    el.btnUndo.disabled = !hasStrokes || state.isBusy;
    el.btnSubmit.disabled = !hasStrokes || state.isBusy;
  }

  function captureThumbnail() {
    var thumb = document.createElement('canvas');
    thumb.width = 128;
    thumb.height = 128;
    var tCtx = thumb.getContext('2d');
    tCtx.fillStyle = '#FFFDF8';
    tCtx.fillRect(0, 0, 128, 128);
    tCtx.strokeStyle = 'rgba(200, 185, 165, 0.45)';
    tCtx.lineWidth = 1;
    tCtx.setLineDash([4, 4]);
    tCtx.beginPath();
    tCtx.moveTo(64, 8); tCtx.lineTo(64, 120);
    tCtx.moveTo(8, 64); tCtx.lineTo(120, 64);
    tCtx.stroke();
    tCtx.setLineDash([]);
    tCtx.drawImage(el.drawCanvas, 0, 0, 128, 128);
    return thumb.toDataURL('image/png');
  }

  // =========================================================
  // 8. 3단계 빨간 색연필 채점 연출
  // =========================================================
  function showGradeOverlay(symbol) {
    if (symbol === '◎') {
      el.gradeSvg.innerHTML =
        '<circle class="grade-stroke" cx="100" cy="100" r="76" />' +
        '<circle class="grade-stroke grade-stroke-inner" cx="100" cy="100" r="54" />';
    } else if (symbol === '△') {
      el.gradeSvg.innerHTML = '<polygon class="grade-stroke" points="100,26 174,162 26,162" />';
    } else {
      el.gradeSvg.innerHTML = '<line class="grade-stroke" x1="158" y1="34" x2="42" y2="166" />';
    }
    el.gradeOverlay.classList.remove('hidden');
  }

  function hideGradeOverlay() {
    el.gradeOverlay.classList.add('hidden');
    el.gradeSvg.innerHTML = '';
  }

  function recordCharProgress(char, status, score) {
    var rank = { traced: 1, order: 2, perfect: 3 };
    var prev = state.progress.chars[char];
    if (!prev || (rank[status] || 0) >= (rank[prev.status] || 0)) {
      state.progress.chars[char] = { status: status, bestScore: Math.max(score, prev ? prev.bestScore : 0) };
    }
    saveProgress();
  }

  function commitQuestionResult(item, gradeStatus, symbol, score, thumbnail) {
    state.session.results.push({
      char: item.char,
      koRead: item.koRead,
      status: gradeStatus,
      symbol: symbol,
      score: score,
      hintUses: state.currentHintCount,
      wrongReasons: state.currentWrongReasons.slice(),
      thumbnail: thumbnail
    });
    if (gradeStatus !== 'wrong') recordCharProgress(item.char, gradeStatus, score);

    if (state.session.index + 1 < state.session.items.length) {
      state.session.index += 1;
      loadCurrentQuestion();
    } else {
      finishSession();
    }
  }

  function playAnimatedGuide(item) {
    guideRenderer.animateGuide(guideCtx, state.canvasCssSize, state.canvasCssSize, item.strokes);
  }

  function handleSubmit() {
    if (state.isBusy || state.strokes.length === 0) return;
    var item = getCurrentItem();
    if (!item) return;

    var evalRes = ENGINE.evaluate(state.strokes, item);
    var thumb = captureThumbnail();

    if (state.isTracingMode) {
      if (evalRes.grade === 'perfect' || evalRes.grade === 'order') {
        state.isBusy = true;
        updateActionButtons();
        var traceMsg = DATA.pickRandom(DATA.MOM_VOICES.traceSuccess);
        if (state.currentWrongReasons.indexOf('retry') === -1) state.currentWrongReasons.push('retry');
        showGradeOverlay('◎');
        setFeedback('perfect', '◎', traceMsg + ' (5점)');
        speakKoThenProceed(traceMsg, 1100, 420, function () {
          commitQuestionResult(item, 'traced', '◎', 5, thumb);
        });
      } else {
        state.traceFailCount += 1;
        var retryMsg = DATA.pickRandom(DATA.MOM_VOICES.traceRetry);
        showGradeOverlay('/');
        setFeedback('wrong', '/', retryMsg);
        speakSequence([
          { lang: 'ko-KR', text: retryMsg, pitch: 1.05, rate: 0.88 },
          { pauseMs: 280 },
          { lang: 'ja-JP', text: item.speech, pitch: 1.0, rate: 0.85 }
        ], 100);
        if (state.traceFailCount >= 2) el.traceEscapeRow.classList.remove('hidden');
        state.isBusy = true;
        setTimeout(function () {
          hideGradeOverlay();
          state.strokes = [];
          clearDrawCanvas();
          state.isBusy = false;
          updateActionButtons();
          playAnimatedGuide(item);
        }, 900);
      }
      return;
    }

    if (evalRes.grade === 'perfect') {
      state.isBusy = true;
      updateActionButtons();
      var praiseMsg = nextPerfectPraise();
      showGradeOverlay('◎');
      setFeedback('perfect', '◎', praiseMsg);
      speakKoThenProceed(praiseMsg, 1100, 420, function () {
        commitQuestionResult(item, 'perfect', '◎', 10, thumb);
      });
    } else if (evalRes.grade === 'order') {
      state.isBusy = true;
      updateActionButtons();
      state.currentWrongReasons.push(analytics.classifyReason('order', evalRes.reason, false));
      var shortOrderMsg = DATA.pickRandom(DATA.MOM_VOICES.order);
      state.pendingOrderResult = { item: item, score: 7, thumbnail: thumb, reason: shortOrderMsg };
      showGradeOverlay('△');
      setFeedback('order', '△', shortOrderMsg);
      speakKo(shortOrderMsg, 0);

      setTimeout(function () {
        hideGradeOverlay();
        state.isBusy = false;
        el.controlsWriting.classList.add('hidden');
        el.controlsOrderReview.classList.remove('hidden');
        el.btnHint.classList.add('hidden');
        el.modeChip.textContent = '엄마 획순 보기 (7점)';
        playAnimatedGuide(item);
      }, 900);
    } else {
      state.isBusy = true;
      updateActionButtons();
      state.currentWrongReasons.push(analytics.classifyReason('wrong', evalRes.reason, false));
      var shortWrongMsg = DATA.pickRandom(DATA.MOM_VOICES.wrong);
      showGradeOverlay('/');
      setFeedback('wrong', '/', shortWrongMsg);
      var wrongChunks = splitBreathChunks(shortWrongMsg);
      var wrongSteps = [];
      for (var wi = 0; wi < wrongChunks.length; wi++) {
        if (wi > 0) wrongSteps.push({ pauseMs: 250 });
        wrongSteps.push({ lang: 'ko-KR', text: wrongChunks[wi], pitch: 1.05, rate: 0.88 });
      }
      wrongSteps.push({ pauseMs: 320 });
      wrongSteps.push({ lang: 'ja-JP', text: item.speech, pitch: 1.0, rate: 0.85 });
      speakSequence(wrongSteps, 0);

      setTimeout(function () {
        hideGradeOverlay();
        state.isBusy = false;
        state.isTracingMode = true;
        state.strokes = [];
        clearDrawCanvas();
        el.modeChip.textContent = '선 따라 쓰기 (+5점)';
        el.modeChip.classList.add('trace-mode');
        el.btnHint.classList.add('hidden');
        setFeedback('wrong', '✎', '선 따라, 천천히 써보자.');
        updateActionButtons();
        playAnimatedGuide(item);
      }, 1050);
    }
  }

  // =========================================================
  // 9. 단원 완료 성적표 & 빨간 한국식 '참 잘했어요' 도장
  // =========================================================
  function finishSession() {
    var s = state.session;
    var maxRaw = s.items.length * 10;
    var sumRaw = 0, countPerfect = 0, countOrder = 0, countTraced = 0;

    s.results.forEach(function (r) {
      sumRaw += r.score;
      if (r.status === 'perfect') countPerfect++;
      else if (r.status === 'order') countOrder++;
      else if (r.status === 'traced') countTraced++;
    });

    var score100 = Math.round((sumRaw / maxRaw) * 100);
    state.lastScore100 = score100;

    if (s.mode === 'challenge10') {
      state.progress.examBest.challenge10 = Math.max(score100, state.progress.examBest.challenge10 || 0);
    } else if (s.mode === 'exam') {
      state.progress.examBest[s.script] = Math.max(score100, state.progress.examBest[s.script] || 0);
      state.progress.lastPosition = { mode: 'exam', script: s.script, rowIndex: 0 };
    } else {
      var rk = String(s.rowIndex);
      state.progress.rowBest[s.script][rk] = Math.max(score100, state.progress.rowBest[s.script][rk] || 0);
      state.progress.rowStamps[s.script][rk] = true;

      var rows = DATA.getRows(s.script);
      if (s.rowIndex + 1 < rows.length) {
        state.progress.lastPosition = { mode: 'row', script: s.script, rowIndex: s.rowIndex + 1 };
      } else if (s.script === 'hiragana') {
        state.progress.lastPosition = { mode: 'row', script: 'katakana', rowIndex: 0 };
      } else {
        state.progress.lastPosition = { mode: 'row', script: 'katakana', rowIndex: s.rowIndex };
      }
    }
    saveProgress();

    analytics.recordSession({
      courseId: s.script + '_' + (s.mode === 'exam' ? 'exam' : 'row_' + s.rowIndex),
      courseTitle: s.title,
      score100: score100,
      items: s.results
    });

    el.resultCourseName.textContent = s.title;
    el.resultScoreNum.textContent = String(score100);
    el.resultSummaryText.textContent =
      '참 잘함 ' + countPerfect + ' · 순서 아까움 ' + countOrder + ' · 따라쓰기 ' + countTraced;

    var finishPraise = s.mode === 'exam'
      ? DATA.pickRandom(DATA.MOM_VOICES.finishExam)
      : DATA.pickRandom(DATA.MOM_VOICES.finishUnit);
    el.resultMomPraise.textContent = '“' + finishPraise + '”';

    el.stampLabel.textContent = '참 잘했어요';
    el.resultStamp.classList.remove('stamped');
    void el.resultStamp.offsetWidth;
    el.resultStamp.classList.add('stamped');

    el.resultGrid.innerHTML = '';
    s.results.forEach(function (r) {
      var cell = document.createElement('div');
      cell.className = 'result-cell';
      var thumbBox = document.createElement('div');
      thumbBox.className = 'result-thumb-box';
      var img = document.createElement('img');
      img.src = r.thumbnail;
      img.alt = '내가 쓴 ' + r.char;
      var mark = document.createElement('span');
      mark.className = 'result-cell-mark';
      mark.textContent = r.symbol;
      thumbBox.appendChild(img);
      thumbBox.appendChild(mark);

      var foot = document.createElement('div');
      foot.className = 'result-cell-foot';
      foot.innerHTML = '<span class="result-cell-char">' + r.char + '</span><span class="result-cell-pts">' + r.score + '점</span>';
      cell.appendChild(thumbBox);
      cell.appendChild(foot);
      el.resultGrid.appendChild(cell);
    });

    // [이어서 다음 줄 쓰기] 자동 연결
    if (s.mode === 'challenge10') {
      el.btnNextCourse.textContent = '🎯 10문제 챌린지 한 번 더 도전하기 →';
      el.btnNextCourse.onclick = function () { startChallenge10(); };
    } else if (s.mode === 'exam') {
      el.btnNextCourse.textContent = '새로운 10문제 종합 시험 다시 보기 →';
      el.btnNextCourse.onclick = function () { startExamCourse(s.script); };
    } else {
      var scriptRows = DATA.getRows(s.script);
      if (s.rowIndex + 1 < scriptRows.length) {
        var nextRow = DATA.getRow(s.script, s.rowIndex + 1);
        el.btnNextCourse.textContent = '이어서 다음 줄 쓰기 · ' + nextRow.rowName + ' (' + nextRow.items[0].char + '~' + nextRow.items[nextRow.items.length - 1].char + ') →';
        el.btnNextCourse.onclick = function () { startRowCourse(s.script, nextRow.rowIndex); };
      } else if (s.script === 'hiragana') {
        el.btnNextCourse.textContent = '이어서 2부 가타카나 · 아행 (ア~オ) 쓰기 →';
        el.btnNextCourse.onclick = function () { startRowCourse('katakana', 0); };
      } else {
        el.btnNextCourse.textContent = '🏆 92자 끝까지 다 썼어! 50음도 벽보 보기';
        el.btnNextCourse.onclick = function () { showView('board'); };
      }
    }

    showView('result');
    speakKo(finishPraise, 420);
  }

  // =========================================================
  // 10. 이벤트 바인딩 & 오프라인 Service Worker 등록
  // =========================================================
  function bindEvents() {
    // 모바일 첫 터치 시 오디오 잠금 자동 해제
    window.addEventListener('pointerdown', unlockMobileAudioOnce, { once: true, passive: true });
    window.addEventListener('touchstart', unlockMobileAudioOnce, { once: true, passive: true });
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.deferredInstallPrompt = e;
    });

    el.btnOpenNotebook.addEventListener('click', openNotebookFromCover);
    el.btnBackCover.addEventListener('click', function () { showView('cover'); });
    if (el.btnStartChallenge10) {
      el.btnStartChallenge10.addEventListener('click', startChallenge10);
    }
    if (el.btnShareResult) {
      el.btnShareResult.addEventListener('click', function () {
        var shareUrl = 'https://cook595200-code.github.io/goodjob-japanese/';
        var shareMsg = '일본어 받아쓰기 100점 만점에 ' + state.lastScore100 + '점 성공! ✨\n한줄 소감: \n👉 ' + shareUrl;
        if (navigator.share) {
          navigator.share({
            title: '참 잘했어요 일본어 — 일본어 받아쓰기 ' + state.lastScore100 + '점 인증!',
            text: shareMsg,
            url: shareUrl
          }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareMsg).then(function () {
            showToast('점수 인증 문구를 복사했어! 카톡에 바로 붙여넣어 보내봐~');
          }).catch(function () {
            showToast('점수 인증: ' + state.lastScore100 + '점!');
          });
        } else {
          showToast('일본어 받아쓰기 ' + state.lastScore100 + '점 성공!');
        }
      });
    }
    if (el.btnInstallAppResult) {
      el.btnInstallAppResult.addEventListener('click', function () {
        if (state.deferredInstallPrompt) {
          state.deferredInstallPrompt.prompt();
          state.deferredInstallPrompt.userChoice.then(function () {
            state.deferredInstallPrompt = null;
          });
        } else if (el.installGuideModal) {
          el.installGuideModal.classList.remove('hidden');
        }
      });
    }
    if (el.btnCloseInstallModal) {
      el.btnCloseInstallModal.addEventListener('click', function () { el.installGuideModal.classList.add('hidden'); });
    }
    if (el.btnOkInstallModal) {
      el.btnOkInstallModal.addEventListener('click', function () { el.installGuideModal.classList.add('hidden'); });
    }

    el.toggleKoHintLobby.addEventListener('change', function () {
      setShowKoPronHint(el.toggleKoHintLobby.checked);
    });

    el.btnToggleKoHintInline.addEventListener('click', function () {
      setShowKoPronHint(!state.progress.showKoPronHint);
    });

    document.querySelectorAll('[data-start-row]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var script = btn.getAttribute('data-start-row');
        var sel = script === 'katakana' ? el.katakanaRowSelect : el.hiraganaRowSelect;
        startRowCourse(script, Number(sel.value) || 0);
      });
    });

    document.querySelectorAll('[data-start-exam]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var script = btn.getAttribute('data-start-exam');
        startExamCourse(script);
      });
    });

    el.btnResume.addEventListener('click', function () {
      var lp = state.progress.lastPosition;
      if (!lp) {
        startRowCourse('hiragana', 0);
      } else if (lp.mode === 'exam') {
        startExamCourse(lp.script || 'hiragana');
      } else {
        startRowCourse(lp.script || 'hiragana', lp.rowIndex || 0);
      }
    });

    el.btnOpenBoard.addEventListener('click', function () { showView('board'); });
    el.btnOpenDashboard.addEventListener('click', function () { showView('dashboard'); });
    el.btnDashLobby.addEventListener('click', function () { showView('lobby'); });

    el.btnCopySummary.addEventListener('click', function () {
      var txt = el.dashShareText.value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          showToast('요약 보고서를 복사했어!');
        }).catch(function () {
          el.dashShareText.select();
          document.execCommand('copy');
          showToast('요약 보고서를 복사했어!');
        });
      } else {
        el.dashShareText.select();
        document.execCommand('copy');
        showToast('요약 보고서를 복사했어!');
      }
    });

    el.btnPrintReport.addEventListener('click', function () {
      if (typeof window.print === 'function') window.print();
    });

    el.btnExportJson.addEventListener('click', function () {
      var stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      analytics.triggerDownload(
        'goodjob-japanese-backup-' + stamp + '.json',
        analytics.buildExportJson(state.progress),
        'application/json;charset=utf-8'
      );
      showToast('JSON 백업 파일을 저장했어!');
    });

    el.btnExportCsv.addEventListener('click', function () {
      var stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      analytics.triggerDownload(
        'goodjob-japanese-report-' + stamp + '.csv',
        analytics.buildExportCsv(),
        'text/csv;charset=utf-8'
      );
      showToast('CSV 표 파일을 저장했어!');
    });

    el.btnImportJson.addEventListener('click', function () {
      el.inputImportJson.value = '';
      el.inputImportJson.click();
    });

    el.inputImportJson.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var res = analytics.importJson(String(reader.result || ''));
        if (!res.ok) {
          showToast(res.error);
          return;
        }
        if (res.progress) {
          try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(res.progress)); } catch (err) {}
          state.progress = loadProgress();
          saveProgress();
        }
        renderDashboard();
        renderLobby();
        showToast('기록을 모두 복원했어! (회차 ' + res.restoredSessions + '건)');
      };
      reader.readAsText(file, 'utf-8');
    });
    el.btnVoiceTest.addEventListener('click', function () {
      speakSequence([
        { lang: 'ko-KR', text: DATA.MOM_VOICES.voiceTestKo, pitch: 1.05, rate: 0.88 },
        { pauseMs: 360 },
        { lang: 'ja-JP', text: DATA.MOM_VOICES.voiceTestJa, pitch: 1.0, rate: 0.85 }
      ], 0);
    });

    el.btnResetProgress.addEventListener('click', function () {
      if (window.confirm('지금까지 써둔 점수와 50음도 벽보 도장, 오답 기록을 모두 깨끗이 지우고 새 공책으로 시작할까?')) {
        var keepHint = state.progress.showKoPronHint;
        state.progress = createDefaultProgress();
        state.progress.showKoPronHint = keepHint;
        saveProgress();
        analytics.resetAll();
        renderLobby();
        showToast('새 공책으로 깨끗하게 비워두었어!');
      }
    });

    el.btnGoLobby.addEventListener('click', function () { showView('lobby'); });
    el.btnSpeak.addEventListener('click', function () {
      var item = getCurrentItem();
      if (item) speakJa(item.speech, 0, 1.0);
    });
    if (el.btnSpeakSlow) {
      el.btnSpeakSlow.addEventListener('click', function () {
        var item = getCurrentItem();
        if (item) speakJa(item.speech, 0, 0.7);
      });
    }

    // [필수] 모바일 실기 완벽 대응 Press & Hold '살짝 힌트' (setPointerCapture + 중복 이벤트 가드)
    var hintPointerId = null;

    function startHoldHint(e) {
      if (e && e.cancelable) e.preventDefault();
      if (state.isTracingMode || state.pendingOrderResult || state.isBusy) return;
      if (e && e.pointerType === 'mouse' && e.button !== 0) return;
      if (state.isHintHolding) return;

      if (el.guideCanvas.width === 0 || el.guideCanvas.height === 0) {
        resizeCanvases();
      }

      state.isHintHolding = true;
      state.currentHintCount += 1;
      if (e && typeof e.pointerId === 'number') {
        hintPointerId = e.pointerId;
        if (el.btnHint.setPointerCapture) {
          try { el.btnHint.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
      el.btnHint.classList.add('holding');
      guideRenderer.stop();
      refreshGuideLayer();
    }

    function endHoldHint(e) {
      if (!state.isHintHolding) return;
      if (e && typeof e.pointerId === 'number' && hintPointerId !== null && e.pointerId !== hintPointerId) {
        return;
      }
      var releaseId = hintPointerId;
      hintPointerId = null;
      state.isHintHolding = false;
      if (releaseId !== null && el.btnHint.releasePointerCapture) {
        try {
          if (!el.btnHint.hasPointerCapture || el.btnHint.hasPointerCapture(releaseId)) {
            el.btnHint.releasePointerCapture(releaseId);
          }
        } catch (err) {}
      }
      el.btnHint.classList.remove('holding');
      refreshGuideLayer();
    }

    if (window.PointerEvent) {
      el.btnHint.addEventListener('pointerdown', startHoldHint, { passive: false });
      el.btnHint.addEventListener('pointerup', endHoldHint);
      el.btnHint.addEventListener('pointercancel', endHoldHint);
      el.btnHint.addEventListener('lostpointercapture', endHoldHint);
      window.addEventListener('pointerup', endHoldHint);
      window.addEventListener('pointercancel', endHoldHint);
    } else {
      el.btnHint.addEventListener('touchstart', startHoldHint, { passive: false });
      el.btnHint.addEventListener('touchend', endHoldHint);
      el.btnHint.addEventListener('touchcancel', endHoldHint);
      el.btnHint.addEventListener('mousedown', startHoldHint);
      window.addEventListener('mouseup', endHoldHint);
    }

    el.btnHint.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.btnHint.addEventListener('selectstart', function (e) { e.preventDefault(); });
    el.btnHint.addEventListener('dragstart', function (e) { e.preventDefault(); });
    el.btnHint.addEventListener('click', function (e) { e.preventDefault(); });
    window.addEventListener('blur', function () { hintPointerId = null; endHoldHint(); });
    document.addEventListener('visibilitychange', function () { hintPointerId = null; endHoldHint(); });

    // 캔버스 포인터 & 모바일 스크롤/롱프레스 메뉴 완전 방지
    el.drawCanvas.addEventListener('pointerdown', onPointerDown, { passive: false });
    el.drawCanvas.addEventListener('pointermove', onPointerMove, { passive: false });
    el.drawCanvas.addEventListener('pointerup', onPointerEnd, { passive: false });
    el.drawCanvas.addEventListener('pointercancel', onPointerEnd, { passive: false });
    el.drawCanvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.canvasFrame.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.canvasFrame.addEventListener('selectstart', function (e) { e.preventDefault(); });
    el.canvasFrame.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(function () {
        if (state.view === 'practice') resizeCanvases();
      }).observe(el.canvasFrame);
    }

    el.btnClear.addEventListener('click', function () {
      if (state.isBusy) return;
      state.strokes = [];
      clearDrawCanvas();
      updateActionButtons();
    });

    el.btnUndo.addEventListener('click', function () {
      if (state.isBusy || state.strokes.length === 0) return;
      state.strokes.pop();
      redrawAllStrokes();
      updateActionButtons();
    });

    el.btnSubmit.addEventListener('click', handleSubmit);

    el.btnReplayGuide.addEventListener('click', function () {
      if (state.pendingOrderResult) playAnimatedGuide(state.pendingOrderResult.item);
    });

    el.btnRetryOrder.addEventListener('click', function () {
      if (!state.pendingOrderResult) return;
      state.pendingOrderResult = null;
      state.strokes = [];
      clearDrawCanvas();
      guideRenderer.stop();
      clearGuideCanvas();
      el.controlsOrderReview.classList.add('hidden');
      el.controlsWriting.classList.remove('hidden');
      el.btnHint.classList.remove('hidden');
      el.modeChip.textContent = '바르게 다시 쓰기';
      setFeedback('', '', '방금 본 빨간 화살표 순서대로 한 번 더 써볼까?');
      updateActionButtons();
    });

    el.btnNextAfterOrder.addEventListener('click', function () {
      if (!state.pendingOrderResult) return;
      var p = state.pendingOrderResult;
      state.pendingOrderResult = null;
      commitQuestionResult(p.item, 'order', '△', p.score, p.thumbnail);
    });

    el.btnSkipTrace.addEventListener('click', function () {
      var item = getCurrentItem();
      if (!item) return;
      commitQuestionResult(item, 'wrong', '/', 0, captureThumbnail());
    });

    el.btnRetryCourse.addEventListener('click', function () {
      if (!state.session) return;
      if (state.session.mode === 'exam') startExamCourse(state.session.script);
      else startRowCourse(state.session.script, state.session.rowIndex);
    });
    el.btnResultBoard.addEventListener('click', function () {
      if (state.session) state.boardTab = state.session.script;
      showView('board');
    });
    el.btnResultDashboard.addEventListener('click', function () { showView('dashboard'); });
    el.btnResultLobby.addEventListener('click', function () { showView('lobby'); });
    el.btnBoardLobby.addEventListener('click', function () { showView('lobby'); });

    document.querySelectorAll('[data-board-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        state.boardTab = tabBtn.getAttribute('data-board-tab') === 'katakana' ? 'katakana' : 'hiragana';
        renderBoard();
      });
    });

    window.addEventListener('resize', function () {
      if (state.view === 'practice') resizeCanvases();
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {
          // 오프라인/로컬 환경 조용히 무시
        });
      });
    }
  }

  // 검증·디버그 안전 훅
  window.GoodJobJapaneseApp = {
    getState: function () { return state; },
    getSpeakLog: function () { return state.speakLog.slice(); },
    getAnalytics: function () { return analytics; },
    getAdManager: function () { return adManager; },
    importBackupJson: function (jsonStr) {
      var res = analytics.importJson(jsonStr);
      if (res.ok && res.progress) {
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(res.progress)); } catch (err) {}
        state.progress = loadProgress();
        saveProgress();
      }
      if (res.ok) {
        renderDashboard();
        renderLobby();
      }
      return res;
    },
    startRowCourse: startRowCourse,
    startExamCourse: startExamCourse,
    startChallenge10: startChallenge10,
    showView: showView,
    openNotebookFromCover: openNotebookFromCover,
    setShowKoPronHint: setShowKoPronHint
  };

  bindEvents();
  renderCover();
  if (adManager) adManager.init();
  analytics.init().then(function () {
    if (state.view === 'dashboard') renderDashboard();
  });
  registerServiceWorker();
})();
