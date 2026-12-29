/**
 * 참 잘했어요 시리즈 — 온디바이스 기록·오답 분석·백업/복원 엔진
 * IndexedDB 주 저장소 + localStorage 백업 미러 (외부 AI·서버 호출 0건)
 * 순수 Vanilla JS (window.GoodJobAnalytics / Node.js module.exports 겸용)
 */
(function (root) {
  'use strict';

  var REASON_LABELS = {
    strokeCount: '획수·순서',
    direction: '긋는 방향',
    position: '줄·위치',
    retry: '재도전(따라쓰기)'
  };

  function createAnalyticsStore(config) {
    var appId = (config && config.appId) || 'goodjob-app';
    var appTitle = (config && config.appTitle) || '참 잘했어요';
    var scoringRulesVersion = (config && config.scoringRulesVersion) || 'rules-v1.0';
    var scoringRubric = (config && config.scoringRubric) || {
      perfect: 10,
      order: 7,
      traced: 5,
      wrong: 0
    };

    var MIRROR_KEY = 'goodjob_analytics_mirror_' + appId;
    var IDB_NAME = 'goodjob_analytics_db_' + appId;
    var IDB_STORE = 'kv';
    var IDB_KEY = 'analytics_v1';

    function createEmptyData() {
      return {
        schemaVersion: 1,
        appId: appId,
        appTitle: appTitle,
        scoringRulesVersion: scoringRulesVersion,
        scoringRubric: Object.assign({}, scoringRubric),
        updatedAt: null,
        sessions: [],
        charStats: {}
      };
    }

    function sanitizeData(raw) {
      var base = createEmptyData();
      if (!raw || typeof raw !== 'object') return base;
      base.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
      base.sessions = Array.isArray(raw.sessions) ? raw.sessions.slice(-120) : [];
      base.charStats = raw.charStats && typeof raw.charStats === 'object' ? raw.charStats : {};
      return base;
    }

    function readMirror() {
      try {
        if (typeof root.localStorage === 'undefined') return null;
        var str = root.localStorage.getItem(MIRROR_KEY);
        if (!str) return null;
        return sanitizeData(JSON.parse(str));
      } catch (e) {
        return null;
      }
    }

    function writeMirror(data) {
      try {
        if (typeof root.localStorage === 'undefined') return;
        root.localStorage.setItem(MIRROR_KEY, JSON.stringify(data));
      } catch (e) {
        // 스토리지 용량/권한 예외 무시
      }
    }

    function openIdb() {
      return new Promise(function (resolve, reject) {
        if (typeof root.indexedDB === 'undefined') {
          reject(new Error('IndexedDB unavailable'));
          return;
        }
        try {
          var req = root.indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = function (ev) {
            var db = ev.target.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE);
            }
          };
          req.onsuccess = function () { resolve(req.result); };
          req.onerror = function () { reject(req.error || new Error('IDB open failed')); };
        } catch (err) {
          reject(err);
        }
      });
    }

    function readIdb() {
      return openIdb().then(function (db) {
        return new Promise(function (resolve, reject) {
          try {
            var tx = db.transaction(IDB_STORE, 'readonly');
            var store = tx.objectStore(IDB_STORE);
            var req = store.get(IDB_KEY);
            req.onsuccess = function () {
              db.close();
              resolve(req.result ? sanitizeData(req.result) : null);
            };
            req.onerror = function () {
              db.close();
              reject(req.error);
            };
          } catch (err) {
            db.close();
            reject(err);
          }
        });
      }).catch(function () {
        return null;
      });
    }

    function writeIdb(data) {
      return openIdb().then(function (db) {
        return new Promise(function (resolve, reject) {
          try {
            var tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(data, IDB_KEY);
            tx.oncomplete = function () { db.close(); resolve(true); };
            tx.onerror = function () { db.close(); reject(tx.error); };
          } catch (err) {
            db.close();
            reject(err);
          }
        });
      }).catch(function () {
        return false;
      });
    }

    // 초기 동기 상태는 localStorage 미러에서 즉시 복원
    var memData = readMirror() || createEmptyData();
    var idbReadyPromise = null;

    function init() {
      if (idbReadyPromise) return idbReadyPromise;
      idbReadyPromise = readIdb().then(function (idbData) {
        var mirrorData = readMirror();
        var idbTime = idbData && idbData.updatedAt ? Date.parse(idbData.updatedAt) : 0;
        var mirTime = mirrorData && mirrorData.updatedAt ? Date.parse(mirrorData.updatedAt) : 0;
        if (idbData && idbTime >= mirTime) {
          memData = idbData;
          writeMirror(memData);
        } else if (mirrorData && mirTime > idbTime) {
          memData = mirrorData;
          writeIdb(memData);
        }
        return memData;
      });
      return idbReadyPromise;
    }

    function persist() {
      memData.updatedAt = new Date().toISOString();
      memData.scoringRulesVersion = scoringRulesVersion;
      writeMirror(memData);
      return writeIdb(memData);
    }

    /**
     * 틀린 원인 자동 분류 (획수·순서 / 긋는 방향 / 줄·위치 / 재도전)
     */
    function classifyReason(grade, reasonText, isRetry) {
      var t = String(reasonText || '');
      if (isRetry) return 'retry';
      if (t.indexOf('줄') !== -1 || t.indexOf('기준선') !== -1 || t.indexOf('꼬리') !== -1 ||
          t.indexOf('위치') !== -1 || t.indexOf('작네') !== -1 || t.indexOf('거울') !== -1 ||
          t.indexOf('붙여') !== -1) {
        return 'position';
      }
      if (t.indexOf('방향') !== -1 || t.indexOf('반시계') !== -1 || t.indexOf('둥글게') !== -1 ||
          t.indexOf('올려') !== -1 || t.indexOf('내려') !== -1 || t.indexOf('오른쪽') !== -1 ||
          t.indexOf('왼쪽에서') !== -1 || t.indexOf('위에서 아래') !== -1 || t.indexOf('돌려') !== -1) {
        return 'direction';
      }
      if (t.indexOf('획') !== -1 || t.indexOf('순서') !== -1 || t.indexOf('먼저') !== -1 ||
          t.indexOf('차례') !== -1 || t.indexOf('점') !== -1) {
        return 'strokeCount';
      }
      return grade === 'order' ? 'strokeCount' : 'retry';
    }

    function ensureCharStat(ch) {
      if (!memData.charStats[ch]) {
        memData.charStats[ch] = {
          attempts: 0,
          perfect: 0,
          order: 0,
          traced: 0,
          wrong: 0,
          wrongCount: 0,
          hintUses: 0,
          reasons: { strokeCount: 0, direction: 0, position: 0, retry: 0 },
          lastUpdated: null
        };
      }
      return memData.charStats[ch];
    }

    /**
     * 한 단원(회차) 완료 기록 저장
     * @param {Object} sessionLog - { courseId, courseTitle, score100, items: [{ char, status, score, hintUses, wrongReasons: [] }] }
     */
    function recordSession(sessionLog) {
      var items = Array.isArray(sessionLog.items) ? sessionLog.items : [];
      var perfectCount = 0;
      var orderCount = 0;
      var tracedCount = 0;
      var wrongCount = 0;
      var totalHintUses = 0;
      var nowIso = new Date().toISOString();

      var compactItems = items.map(function (it) {
        var st = ensureCharStat(it.char);
        var hints = Number(it.hintUses) || 0;
        var reasons = Array.isArray(it.wrongReasons) ? it.wrongReasons.slice() : [];

        st.attempts += 1;
        st.hintUses += hints;
        totalHintUses += hints;

        if (it.status === 'perfect') {
          st.perfect += 1;
          perfectCount += 1;
        } else if (it.status === 'order') {
          st.order += 1;
          st.wrongCount += 1;
          orderCount += 1;
        } else if (it.status === 'traced') {
          st.traced += 1;
          st.wrongCount += 1;
          tracedCount += 1;
        } else {
          st.wrong += 1;
          st.wrongCount += 1;
          wrongCount += 1;
        }

        reasons.forEach(function (rKey) {
          if (st.reasons && typeof st.reasons[rKey] === 'number') {
            st.reasons[rKey] += 1;
          }
        });
        st.lastUpdated = nowIso;

        return {
          char: it.char,
          status: it.status,
          score: Number(it.score) || 0,
          hintUses: hints,
          wrongReasons: reasons
        };
      });

      var entry = {
        id: 's_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        dateIso: nowIso,
        courseId: sessionLog.courseId || 'default',
        courseTitle: sessionLog.courseTitle || '받아쓰기 단원',
        totalItems: compactItems.length,
        score100: Number(sessionLog.score100) || 0,
        perfectCount: perfectCount,
        orderCount: orderCount,
        tracedCount: tracedCount,
        wrongCount: wrongCount,
        hintUses: totalHintUses,
        scoringRulesVersion: scoringRulesVersion,
        items: compactItems
      };

      memData.sessions.push(entry);
      if (memData.sessions.length > 120) {
        memData.sessions = memData.sessions.slice(-120);
      }
      persist();
      return entry;
    }

    function getSummary() {
      var sessions = memData.sessions;
      var totalSessions = sessions.length;
      var sumScore = 0;
      var totalHints = 0;
      var reasonTotals = { strokeCount: 0, direction: 0, position: 0, retry: 0 };

      for (var i = 0; i < sessions.length; i++) {
        sumScore += sessions[i].score100 || 0;
        totalHints += sessions[i].hintUses || 0;
      }

      var charList = [];
      Object.keys(memData.charStats).forEach(function (ch) {
        var st = memData.charStats[ch];
        var rs = st.reasons || {};
        reasonTotals.strokeCount += rs.strokeCount || 0;
        reasonTotals.direction += rs.direction || 0;
        reasonTotals.position += rs.position || 0;
        reasonTotals.retry += rs.retry || 0;

        if ((st.wrongCount || 0) > 0) {
          var topReasonKey = 'strokeCount';
          var topReasonVal = -1;
          ['strokeCount', 'direction', 'position', 'retry'].forEach(function (k) {
            if ((rs[k] || 0) > topReasonVal) {
              topReasonVal = rs[k] || 0;
              topReasonKey = k;
            }
          });
          charList.push({
            char: ch,
            wrongCount: st.wrongCount || 0,
            attempts: st.attempts || 0,
            hintUses: st.hintUses || 0,
            topReasonKey: topReasonKey,
            topReasonLabel: REASON_LABELS[topReasonKey]
          });
        }
      });

      charList.sort(function (a, b) {
        if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
        return b.hintUses - a.hintUses;
      });

      var totalReasons =
        reasonTotals.strokeCount + reasonTotals.direction + reasonTotals.position + reasonTotals.retry;

      var reasonBreakdown = ['strokeCount', 'direction', 'position', 'retry'].map(function (k) {
        var cnt = reasonTotals[k] || 0;
        return {
          key: k,
          label: REASON_LABELS[k],
          count: cnt,
          pct: totalReasons > 0 ? Math.round((cnt / totalReasons) * 100) : 0
        };
      });

      var recentTrend = sessions.slice(-10).reverse().map(function (s) {
        var d = s.dateIso ? s.dateIso.slice(5, 16).replace('T', ' ') : '';
        return {
          id: s.id,
          dateLabel: d,
          courseTitle: s.courseTitle,
          score100: s.score100,
          hintUses: s.hintUses,
          wrongTotal: (s.orderCount || 0) + (s.tracedCount || 0) + (s.wrongCount || 0)
        };
      });

      return {
        appId: appId,
        appTitle: appTitle,
        scoringRulesVersion: scoringRulesVersion,
        scoringRubric: scoringRubric,
        totalSessions: totalSessions,
        avgScore: totalSessions > 0 ? Math.round(sumScore / totalSessions) : 0,
        totalHints: totalHints,
        weakCharCount: charList.length,
        topWrongChars: charList.slice(0, 10),
        reasonBreakdown: reasonBreakdown,
        recentTrend: recentTrend
      };
    }

    function buildShareSummaryText() {
      var s = getSummary();
      var today = new Date().toISOString().slice(0, 10);
      var lines = [
        '[' + s.appTitle + ' · 받아쓰기 성장 보고서]',
        '- 작성일: ' + today,
        '- 채점 기준 버전: ' + s.scoringRulesVersion + ' (◎10 / △7 / 따라쓰기5 / 오답0)',
        '- 총 풀이 회차: ' + s.totalSessions + '회 · 평균 점수: ' + s.avgScore + '점 · 힌트 사용: ' + s.totalHints + '회'
      ];

      if (s.topWrongChars.length > 0) {
        lines.push('');
        lines.push('[다시 연습하면 좋은 글자 TOP ' + Math.min(5, s.topWrongChars.length) + ']');
        s.topWrongChars.slice(0, 5).forEach(function (c, idx) {
          lines.push(
            (idx + 1) + '. ' + c.char + ' — 아쉬움·오답 ' + c.wrongCount + '회 (주요 원인: ' + c.topReasonLabel + ', 힌트 ' + c.hintUses + '회)'
          );
        });
      } else {
        lines.push('');
        lines.push('[다시 연습하면 좋은 글자] 아직 오답 기록이 없어요! 정말 잘하고 있어요.');
      }

      lines.push('');
      lines.push('[틀린 원인별 분류]');
      s.reasonBreakdown.forEach(function (r) {
        lines.push('- ' + r.label + ': ' + r.count + '회 (' + r.pct + '%)');
      });

      if (s.recentTrend.length > 0) {
        lines.push('');
        lines.push('[최근 단원별 점수 추이]');
        s.recentTrend.slice(0, 5).forEach(function (t) {
          lines.push('- ' + t.dateLabel + ' | ' + t.courseTitle + ' : ' + t.score100 + '점 (힌트 ' + t.hintUses + '회)');
        });
      }

      return lines.join('\n');
    }

    function buildExportJson(progressSnapshot) {
      var payload = {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        appId: appId,
        appTitle: appTitle,
        scoringRulesVersion: scoringRulesVersion,
        scoringRubric: scoringRubric,
        progress: progressSnapshot || null,
        analytics: memData
      };
      return JSON.stringify(payload, null, 2);
    }

    function csvEscape(val) {
      var s = String(val === undefined || val === null ? '' : val);
      if (s.indexOf(',') !== -1 || s.indexOf('"') !== -1 || s.indexOf('\n') !== -1) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    }

    function buildExportCsv() {
      var rows = [];
      rows.push(['구분', '일시', '단원명', '글자', '점수', '오답·아쉬움횟수', '힌트횟수', '획수·순서', '긋는방향', '줄·위치', '재도전', '채점기준버전'].map(csvEscape).join(','));

      memData.sessions.forEach(function (s) {
        rows.push([
          '회차기록',
          s.dateIso,
          s.courseTitle,
          '-',
          s.score100,
          (s.orderCount || 0) + (s.tracedCount || 0) + (s.wrongCount || 0),
          s.hintUses || 0,
          '', '', '', '',
          s.scoringRulesVersion || scoringRulesVersion
        ].map(csvEscape).join(','));
      });

      Object.keys(memData.charStats).forEach(function (ch) {
        var st = memData.charStats[ch];
        var rs = st.reasons || {};
        rows.push([
          '글자통계',
          st.lastUpdated || '',
          '-',
          ch,
          st.perfect * 10 + st.order * 7 + st.traced * 5,
          st.wrongCount || 0,
          st.hintUses || 0,
          rs.strokeCount || 0,
          rs.direction || 0,
          rs.position || 0,
          rs.retry || 0,
          scoringRulesVersion
        ].map(csvEscape).join(','));
      });

      // UTF-8 BOM 포함으로 엑셀·스마트폰 한글 깨짐 방지
      return '\uFEFF' + rows.join('\r\n');
    }

    function importJson(jsonString) {
      var parsed;
      try {
        parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
      } catch (e) {
        return { ok: false, error: '올바른 JSON 백업 파일이 아니에요.' };
      }
      if (!parsed || typeof parsed !== 'object' || !parsed.analytics) {
        return { ok: false, error: '백업 데이터 형식을 찾을 수 없어요.' };
      }
      if (parsed.appId && parsed.appId !== appId) {
        return {
          ok: false,
          error: '다른 과목(' + (parsed.appTitle || parsed.appId) + ') 백업 파일이에요. ' + appTitle + ' 백업 파일을 골라주세요.'
        };
      }
      memData = sanitizeData(parsed.analytics);
      persist();
      return {
        ok: true,
        progress: parsed.progress || null,
        analytics: memData,
        restoredSessions: memData.sessions.length,
        restoredChars: Object.keys(memData.charStats).length
      };
    }

    function resetAll() {
      memData = createEmptyData();
      persist();
    }

    function triggerDownload(filename, content, mimeType) {
      if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
      var blob = new Blob([content], { type: mimeType });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 250);
      return true;
    }

    return {
      REASON_LABELS: REASON_LABELS,
      scoringRulesVersion: scoringRulesVersion,
      init: init,
      classifyReason: classifyReason,
      recordSession: recordSession,
      getSummary: getSummary,
      getRawData: function () { return memData; },
      buildShareSummaryText: buildShareSummaryText,
      buildExportJson: buildExportJson,
      buildExportCsv: buildExportCsv,
      importJson: importJson,
      resetAll: resetAll,
      triggerDownload: triggerDownload
    };
  }

  var GoodJobAnalytics = {
    REASON_LABELS: REASON_LABELS,
    createAnalyticsStore: createAnalyticsStore
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GoodJobAnalytics;
  } else {
    root.GoodJobAnalytics = GoodJobAnalytics;
  }
})(typeof window !== 'undefined' ? window : globalThis);
