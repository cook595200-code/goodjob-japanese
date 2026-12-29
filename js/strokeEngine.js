/**
 * 참 잘했어요 일본어 — 일본어 표준 필순 로컬 벡터 채점 엔진 & 빨간 화살표 가이드 렌더러
 * - 히라가나 46자 + 가타카나 46자 = 92자 표준 필순 & 방향 벡터 채점
 * - 핵심 구분: シ(↗) vs ツ(↙), ソ(↙) vs ン(↗) 획 진행 방향 각도 & 점 배치 정밀 검증
 * - 유연 보정: 히라가나 둥근 루프 & 손글씨 연결/분리형(き 3/4획, さ 2/3획 등)
 */
(function (root) {
  'use strict';

  var KanaData = root.KanaData;
  if (!KanaData && typeof require === 'function') {
    KanaData = require('./kanaData.js');
  }

  var CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];

  function pickMom(list) {
    return KanaData && KanaData.pickRandom ? KanaData.pickRandom(list) : list[0];
  }

  // =========================================================
  // 1. 기하 유틸리티 & 비례 정규화
  // =========================================================
  function dist(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function toPointObj(pt) {
    if (Array.isArray(pt)) return { x: pt[0], y: pt[1] };
    return { x: pt.x, y: pt.y, t: pt.t || 0 };
  }

  function extractPoints(stroke) {
    var raw = Array.isArray(stroke) ? stroke : (stroke && stroke.points ? stroke.points : []);
    return raw.map(toPointObj);
  }

  function strokeLength(pts) {
    var len = 0;
    for (var i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
    return len;
  }

  function resamplePoints(pts, count) {
    var n = count || 32;
    if (!pts || pts.length === 0) return [];
    if (pts.length === 1) {
      var single = [];
      for (var k = 0; k < n; k++) single.push({ x: pts[0].x, y: pts[0].y });
      return single;
    }
    var totalLen = strokeLength(pts);
    if (totalLen < 1e-6) {
      var flat = [];
      for (var f = 0; f < n; f++) flat.push({ x: pts[0].x, y: pts[0].y });
      return flat;
    }
    var step = totalLen / (n - 1);
    var res = [{ x: pts[0].x, y: pts[0].y }];
    var accum = 0;
    var src = pts.slice();
    var i = 1;
    while (i < src.length) {
      var d = dist(src[i - 1], src[i]);
      if (accum + d >= step && d > 1e-6) {
        var t = (step - accum) / d;
        var np = {
          x: src[i - 1].x + t * (src[i].x - src[i - 1].x),
          y: src[i - 1].y + t * (src[i].y - src[i - 1].y)
        };
        res.push(np);
        src.splice(i, 0, np);
        accum = 0;
        i++;
      } else {
        accum += d;
        i++;
      }
    }
    while (res.length < n) {
      var last = pts[pts.length - 1];
      res.push({ x: last.x, y: last.y });
    }
    return res.slice(0, n);
  }

  function getBoundingBox(strokesPts) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var s = 0; s < strokesPts.length; s++) {
      var pts = strokesPts[s];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
    if (!isFinite(minX)) {
      return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0, cx: 0, cy: 0 };
    }
    return {
      minX: minX,
      minY: minY,
      maxX: maxX,
      maxY: maxY,
      width: maxX - minX,
      height: maxY - minY,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2
    };
  }

  function normalizeStrokes(rawStrokes, sampleCount) {
    var nPts = sampleCount || 32;
    var strokesPts = rawStrokes.map(extractPoints).filter(function (pts) {
      return pts.length > 0;
    });
    if (strokesPts.length === 0) {
      return { strokes: [], bbox: getBoundingBox([]), rawBbox: getBoundingBox([]) };
    }
    var rawBbox = getBoundingBox(strokesPts);
    var maxDim = Math.max(rawBbox.width, rawBbox.height, 1);
    var scale = 80 / maxDim;
    var offsetX = 50 - (rawBbox.width * scale) / 2;
    var offsetY = 50 - (rawBbox.height * scale) / 2;

    var normalized = strokesPts.map(function (pts) {
      var mapped = pts.map(function (p) {
        return {
          x: (p.x - rawBbox.minX) * scale + offsetX,
          y: (p.y - rawBbox.minY) * scale + offsetY
        };
      });
      return resamplePoints(mapped, nPts);
    });

    return {
      strokes: normalized,
      bbox: getBoundingBox(normalized),
      rawBbox: rawBbox
    };
  }

  function angleDeg(from, to) {
    return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  }

  function normalizeAngleDiff(deg) {
    var d = deg;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  function angleInRange(deg, center, tolerance) {
    return Math.abs(normalizeAngleDiff(deg - center)) <= tolerance;
  }

  function strokeCenter(pts) {
    var sx = 0, sy = 0;
    for (var i = 0; i < pts.length; i++) {
      sx += pts[i].x;
      sy += pts[i].y;
    }
    return { x: sx / pts.length, y: sy / pts.length };
  }

  // =========================================================
  // 2. 방향성 단일 획 유사도 (위치 + 접선 방향 + 시작/끝 벡터)
  // =========================================================
  function computeStrokeMetrics(userPts, tmplPts) {
    var n = Math.min(userPts.length, tmplPts.length);
    if (n < 2) return { posDist: 100, dirCos: -1, chordDiff: 180, score: 0 };

    var posSum = 0;
    for (var i = 0; i < n; i++) {
      posSum += dist(userPts[i], tmplPts[i]);
    }
    var posDist = posSum / n;

    // 접선 벡터 코사인 유사도 (4스텝 단위 스무딩으로 손떨림 완화)
    var step = Math.max(1, Math.floor(n / 8));
    var cosSum = 0;
    var cosCount = 0;
    for (var j = 0; j + step < n; j += step) {
      var ux = userPts[j + step].x - userPts[j].x;
      var uy = userPts[j + step].y - userPts[j].y;
      var tx = tmplPts[j + step].x - tmplPts[j].x;
      var ty = tmplPts[j + step].y - tmplPts[j].y;
      var uLen = Math.sqrt(ux * ux + uy * uy);
      var tLen = Math.sqrt(tx * tx + ty * ty);
      if (uLen > 0.5 && tLen > 0.5) {
        cosSum += (ux * tx + uy * ty) / (uLen * tLen);
        cosCount++;
      }
    }
    var dirCos = cosCount > 0 ? cosSum / cosCount : 0;

    // 전체 시작→끝 벡터 각도 차이 (짧은 루프는 시작/끝이 가까우므로 가중치 조절)
    var uChord = dist(userPts[0], userPts[n - 1]);
    var tChord = dist(tmplPts[0], tmplPts[n - 1]);
    var chordDiff = 0;
    if (uChord > 8 && tChord > 8) {
      var uAng = angleDeg(userPts[0], userPts[n - 1]);
      var tAng = angleDeg(tmplPts[0], tmplPts[n - 1]);
      chordDiff = Math.abs(normalizeAngleDiff(uAng - tAng));
    } else if (tChord > 14 && uChord <= 8) {
      chordDiff = 90;
    }

    var posScore = Math.max(0, 1 - posDist / 34);
    var dirScore = (dirCos + 1) / 2; // 0..1
    var chordScore = Math.max(0, 1 - chordDiff / 120);

    var combined = posScore * 0.54 + dirScore * 0.34 + chordScore * 0.12;
    return {
      posDist: posDist,
      dirCos: dirCos,
      chordDiff: chordDiff,
      posScore: posScore,
      dirScore: dirScore,
      score: combined
    };
  }

  function reversePts(pts) {
    return pts.slice().reverse();
  }

  function getPermutations(n) {
    var result = [];
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    function permute(a, l) {
      if (l === a.length - 1) {
        result.push(a.slice());
        return;
      }
      for (var k = l; k < a.length; k++) {
        var tmp = a[l]; a[l] = a[k]; a[k] = tmp;
        permute(a, l + 1);
        tmp = a[l]; a[l] = a[k]; a[k] = tmp;
      }
    }
    permute(arr, 0);
    return result;
  }

  // 비순서 점구름(Chamfer) 유사도 — 손글씨 획 분할/합침 보조 판정 및 문자 간 교차 검증용
  function pointCloudSimilarity(strokesA, strokesB) {
    var ptsA = [];
    var ptsB = [];
    strokesA.forEach(function (st) {
      for (var i = 0; i < st.length; i += 2) ptsA.push(st[i]);
    });
    strokesB.forEach(function (st) {
      for (var i = 0; i < st.length; i += 2) ptsB.push(st[i]);
    });
    if (ptsA.length === 0 || ptsB.length === 0) return 0;

    function avgNearest(from, to) {
      var sum = 0;
      for (var i = 0; i < from.length; i++) {
        var best = Infinity;
        for (var j = 0; j < to.length; j++) {
          var d = dist(from[i], to[j]);
          if (d < best) best = d;
        }
        sum += best;
      }
      return sum / from.length;
    }

    var dAB = avgNearest(ptsA, ptsB);
    var dBA = avgNearest(ptsB, ptsA);
    var symDist = (dAB + dBA) / 2;
    return Math.max(0, 1 - symDist / 26);
  }

  // =========================================================
  // 3. 핵심 혼동 문자(シ/ツ, ソ/ン) 방향 벡터 전용 검증기
  // =========================================================
  function checkDirectionRule(userNormStrokes, item) {
    var rule = item.directionRule;
    if (!rule) return null;

    var n = userNormStrokes.length;
    var expectedCount = item.strokes.length;
    if (n !== expectedCount) return null;

    // 가장 긴 획(긴 빗금) 찾기
    var longestIdx = 0;
    var longestLen = -1;
    for (var i = 0; i < n; i++) {
      var len = strokeLength(userNormStrokes[i]);
      if (len > longestLen) {
        longestLen = len;
        longestIdx = i;
      }
    }

    var sweep = userNormStrokes[longestIdx];
    var sweepAngle = angleDeg(sweep[0], sweep[sweep.length - 1]);
    var isUpRight = angleInRange(sweepAngle, -35, 52);      // ↗ 아래→위 치켜올림
    var isDownLeft = angleInRange(sweepAngle, 132, 52);     // ↙ 위→아래 내려그음

    // 점 배치 분석 (シ: 세로 정렬 vs ツ: 가로 정렬)
    var dotCenters = [];
    for (var k = 0; k < n; k++) {
      if (k !== longestIdx) dotCenters.push(strokeCenter(userNormStrokes[k]));
    }

    var dotsAreVertical = false;
    var dotsAreHorizontal = false;
    if (dotCenters.length === 2) {
      var dxDots = Math.abs(dotCenters[1].x - dotCenters[0].x);
      var dyDots = Math.abs(dotCenters[1].y - dotCenters[0].y);
      dotsAreVertical = dyDots >= dxDots * 0.95;
      dotsAreHorizontal = dxDots > dyDots * 1.15;
    }

    if (rule.expectedSweep === 'up_right') {
      // 시(シ), 응(ン) — 반드시 ↗ (아래에서 오른쪽 위로) 올려 그어야 함
      if (isDownLeft) {
        // ツ 또는 ソ 방향으로 내려 그은 경우!
        if (rule.kind === 'shi' && dotsAreHorizontal) {
          return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
        }
        if (rule.kind === 'n') {
          // ソ와 동일하게 위에서 내려 그으면 혼동 오답 처리
          return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
        }
        // 시(シ)의 점은 세로인데 마지막 획만 반대로 내려 그은 경우 → 친절한 △
        return { grade: 'order', score: 7, reason: rule.reverseSweepMsg };
      }
      if (!isUpRight) {
        return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
      }
      if (rule.kind === 'shi' && dotsAreHorizontal) {
        // 점 2개를 ツ처럼 가로로 찍은 경우
        return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
      }
      if (longestIdx !== rule.sweepIndex) {
        return {
          grade: 'order',
          score: 7,
          reason: pickMom(KanaData.MOM_VOICES.order)
        };
      }
    } else if (rule.expectedSweep === 'down_left') {
      // 츠(ツ), 소(ソ) — 반드시 ↙ (위에서 왼쪽 아래로) 내려 그어야 함
      if (isUpRight) {
        if (rule.kind === 'tsu' && dotsAreVertical) {
          return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
        }
        if (rule.kind === 'so') {
          return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
        }
        // 츠(ツ)의 점은 가로인데 마지막 획만 반대로 올려 그은 경우 → 친절한 △
        return { grade: 'order', score: 7, reason: rule.reverseSweepMsg };
      }
      if (!isDownLeft) {
        return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
      }
      if (rule.kind === 'tsu' && dotsAreVertical) {
        // 점 2개를 シ처럼 세로로 찍은 경우
        return { grade: 'wrong', score: 0, reason: rule.wrongTwinMsg };
      }
      if (longestIdx !== rule.sweepIndex) {
        return {
          grade: 'order',
          score: 7,
          reason: pickMom(KanaData.MOM_VOICES.order)
        };
      }
    }

    return null;
  }

  // =========================================================
  // 4. 템플릿 매칭 (정순 / 역방향 / 획순 바뀜)
  // =========================================================
  function evaluateAgainstTemplate(userNormStrokes, tmplRawStrokes, loopFriendly) {
    var tmplNorm = normalizeStrokes(tmplRawStrokes).strokes;
    var n = tmplNorm.length;
    if (userNormStrokes.length !== n) {
      return { matched: false, grade: 'wrong', score: 0 };
    }

    var minStrokeScore = loopFriendly ? 0.56 : 0.62;
    var minAvgScore = loopFriendly ? 0.64 : 0.69;
    var maxMeanPosDist = loopFriendly ? 20 : 17;
    var minDirCos = loopFriendly ? 0.25 : 0.38;

    // 4-1. 정순 & 정방향 평가
    var inOrderScores = [];
    var allForwardOk = true;
    var reversedCount = 0;
    var shapeOkWithReverse = true;

    for (var i = 0; i < n; i++) {
      var fwd = computeStrokeMetrics(userNormStrokes[i], tmplNorm[i]);
      var rev = computeStrokeMetrics(userNormStrokes[i], reversePts(tmplNorm[i]));
      inOrderScores.push(fwd);

      var fwdGood = fwd.score >= minStrokeScore && fwd.posDist <= maxMeanPosDist && fwd.dirCos >= minDirCos;
      if (!fwdGood) {
        allForwardOk = false;
        var revGood = rev.score >= minStrokeScore && rev.posDist <= maxMeanPosDist && rev.dirCos >= 0.35;
        if (revGood && rev.score > fwd.score + 0.14) {
          reversedCount++;
        } else {
          shapeOkWithReverse = false;
        }
      }
    }

    var avgFwd = inOrderScores.reduce(function (s, m) { return s + m.score; }, 0) / n;
    if (allForwardOk && avgFwd >= minAvgScore) {
      return { matched: true, grade: 'perfect', avgScore: avgFwd, kind: 'perfect' };
    }

    // 4-2. 같은 순서인데 일부 획을 거꾸로 그은 경우 → △
    if (shapeOkWithReverse && reversedCount > 0) {
      return {
        matched: true,
        grade: 'order',
        avgScore: avgFwd,
        kind: 'reversed',
        reason: '아깝다! 획을 긋는 방향이 반대가 됐어. 빨간 화살표 방향대로 그어볼까?'
      };
    }

    // 4-3. 획순 바뀜(Permutation) 탐색 (N <= 4, 최대 24가지)
    if (n >= 2 && n <= 4) {
      var perms = getPermutations(n);
      var bestPermAvg = -1;
      var bestPermOk = false;
      for (var p = 0; p < perms.length; p++) {
        var perm = perms[p];
        var isIdentity = true;
        for (var idx = 0; idx < n; idx++) {
          if (perm[idx] !== idx) { isIdentity = false; break; }
        }
        if (isIdentity) continue;

        var pAllOk = true;
        var pSum = 0;
        for (var sIdx = 0; sIdx < n; sIdx++) {
          var mf = computeStrokeMetrics(userNormStrokes[sIdx], tmplNorm[perm[sIdx]]);
          var mr = computeStrokeMetrics(userNormStrokes[sIdx], reversePts(tmplNorm[perm[sIdx]]));
          var bestM = mf.score >= mr.score ? mf : mr;
          if (bestM.score < minStrokeScore - 0.03 || bestM.posDist > maxMeanPosDist + 2) {
            pAllOk = false;
            break;
          }
          pSum += bestM.score;
        }
        if (pAllOk) {
          var pAvg = pSum / n;
          if (pAvg >= minAvgScore - 0.03 && pAvg > bestPermAvg) {
            bestPermAvg = pAvg;
            bestPermOk = true;
          }
        }
      }
      if (bestPermOk) {
        return {
          matched: true,
          grade: 'order',
          avgScore: bestPermAvg,
          kind: 'reordered',
          reason: pickMom(KanaData.MOM_VOICES.order)
        };
      }
    }

    return { matched: false, grade: 'wrong', avgScore: avgFwd, kind: 'none' };
  }

  // =========================================================
  // 5. 동일 문자군(히라가나/가타카나) 교차 혼동 방지 검사
  // =========================================================
  function isConfusedWithOtherChar(userNormStrokes, targetItem, targetTemplateScore, overrideTargetStrokes) {
    var siblings = KanaData.getAllByScript(targetItem.script);
    var targetNorm = normalizeStrokes(overrideTargetStrokes || targetItem.strokes).strokes;
    var targetCloud = pointCloudSimilarity(userNormStrokes, targetNorm);

    var bestOtherCloud = 0;
    var bestOtherDirScore = 0;
    for (var i = 0; i < siblings.length; i++) {
      var cand = siblings[i];
      if (cand.char === targetItem.char) continue;
      var candNorm = normalizeStrokes(cand.strokes).strokes;
      var cloud = pointCloudSimilarity(userNormStrokes, candNorm);
      if (cloud > bestOtherCloud) bestOtherCloud = cloud;

      if (candNorm.length === userNormStrokes.length) {
        var dirSum = 0;
        for (var s = 0; s < candNorm.length; s++) {
          dirSum += computeStrokeMetrics(userNormStrokes[s], candNorm[s]).score;
        }
        var dirAvg = dirSum / candNorm.length;
        if (dirAvg > bestOtherDirScore) bestOtherDirScore = dirAvg;
      }
    }

    // 다른 글자의 방향성 유사도가 목표 글자보다 뚜렷이 높다면 오답(다른 글자 작성)
    if (bestOtherDirScore > targetTemplateScore + 0.08 && bestOtherDirScore >= 0.78) {
      return true;
    }
    if (bestOtherCloud > targetCloud + 0.12 && bestOtherCloud >= 0.80) {
      return true;
    }
    return false;
  }

  // =========================================================
  // 6. 메인 채점 진입점
  // =========================================================
  function evaluate(rawStrokes, targetItem) {
    var cleaned = (Array.isArray(rawStrokes) ? rawStrokes : [])
      .map(function (st) { return { points: extractPoints(st) }; })
      .filter(function (st) { return st.points.length > 0; });

    if (cleaned.length === 0) {
      return { grade: 'wrong', symbol: '/', score: 0, reason: '칸 안에 글씨부터 천천히 써볼까?' };
    }

    var norm = normalizeStrokes(cleaned);
    if (Math.max(norm.rawBbox.width, norm.rawBbox.height) < 16) {
      return { grade: 'wrong', symbol: '/', score: 0, reason: '글씨가 너무 작네! 칸에 큼직하게 써볼까?' };
    }

    var userStrokes = norm.strokes;

    // 1) シ/ツ, ソ/ン 핵심 방향 벡터 우선 검사
    if (targetItem.directionRule) {
      var dirRuleRes = checkDirectionRule(userStrokes, targetItem);
      if (dirRuleRes) {
        dirRuleRes.symbol = dirRuleRes.grade === 'perfect' ? '◎' : dirRuleRes.grade === 'order' ? '△' : '/';
        return dirRuleRes;
      }
    }

    // 2) 표준 필순 템플릿 검사
    var stdRes = evaluateAgainstTemplate(userStrokes, targetItem.strokes, targetItem.loopFriendly);
    if (stdRes.matched) {
      if (!isConfusedWithOtherChar(userStrokes, targetItem, stdRes.avgScore)) {
        if (stdRes.grade === 'perfect') {
          return {
            grade: 'perfect',
            symbol: '◎',
            score: 10,
            reason: pickMom(KanaData.MOM_VOICES.perfect)
          };
        }
        return {
          grade: 'order',
          symbol: '△',
          score: 7,
          reason: stdRes.reason || pickMom(KanaData.MOM_VOICES.order)
        };
      }
    }

    // 3) 손글씨 변형 템플릿 검사 (き 3획, さ 2획, り 1획, そ 2획, ふ 3획, ヲ 2획 등)
    var variants = targetItem.variants || [];
    for (var v = 0; v < variants.length; v++) {
      var varRes = evaluateAgainstTemplate(userStrokes, variants[v].strokes, true);
      if (varRes.matched && !isConfusedWithOtherChar(userStrokes, targetItem, varRes.avgScore, variants[v].strokes)) {
        if (varRes.grade === 'perfect') {
          return {
            grade: 'perfect',
            symbol: '◎',
            score: 10,
            variantUsed: variants[v].label,
            reason: pickMom(KanaData.MOM_VOICES.perfect)
          };
        }
        return {
          grade: 'order',
          symbol: '△',
          score: 7,
          variantUsed: variants[v].label,
          reason: pickMom(KanaData.MOM_VOICES.order)
        };
      }
    }

    // 4) 획수가 1~2획 다르지만 전체 모양(점구름)이 목표 글자와 매우 유사하면 친절한 △ 유도
    //    (단, シ/ツ/ソ/ン 등 방향 민감 문자는 엄격히 제외)
    if (!targetItem.directionRule) {
      var strokeDiff = Math.abs(userStrokes.length - targetItem.strokes.length);
      if (strokeDiff <= 1) {
        var targetNorm = normalizeStrokes(targetItem.strokes).strokes;
        var targetCloud = pointCloudSimilarity(userStrokes, targetNorm);
        var minCloud = targetItem.loopFriendly ? 0.68 : 0.72;
        if (targetCloud >= minCloud && !isConfusedWithOtherChar(userStrokes, targetItem, targetCloud)) {
          return {
            grade: 'order',
            symbol: '△',
            score: 7,
            reason: '모양은 잘 그렸는데, 획을 나누는 순서가 살짝 달랐어. 요 화살표 순서대로 쓰면 훨씬 예뻐진다.'
          };
        }
      }
    }

    // 5) 오답
    return {
      grade: 'wrong',
      symbol: '/',
      score: 0,
      reason: pickMom(KanaData.MOM_VOICES.wrong)
    };
  }

  // =========================================================
  // 7. 정적 힌트(Press & Hold) & 빨간 점선 화살표 가이드 렌더러
  // =========================================================
  function createGuideRenderer() {
    var rafId = null;

    function stop() {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
    }

    function toCanvasPt(pt, width, height) {
      var pad = Math.min(width, height) * 0.1;
      var span = Math.min(width, height) - pad * 2;
      return { x: pad + (pt[0] / 100) * span, y: pad + (pt[1] / 100) * span };
    }

    function drawArrowHead(ctx, from, to, size, color) {
      var ang = Math.atan2(to.y - from.y, to.x - from.x);
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(to.x, to.y);
      ctx.lineTo(to.x - size * Math.cos(ang - Math.PI / 6), to.y - size * Math.sin(ang - Math.PI / 6));
      ctx.lineTo(to.x - size * Math.cos(ang + Math.PI / 6), to.y - size * Math.sin(ang + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawNumberBadge(ctx, x, y, index, bgColor) {
      ctx.save();
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(index + 1), x, y + 0.5);
      ctx.restore();
    }

    function drawSmoothGuidePath(ctx, pts) {
      if (pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 2) {
        ctx.lineTo(pts[1].x, pts[1].y);
      } else {
        for (var i = 1; i < pts.length - 1; i++) {
          var midX = (pts[i].x + pts[i + 1].x) / 2;
          var midY = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      }
      ctx.stroke();
    }

    function renderHint(ctx, width, height, templateStrokes, options) {
      var opts = options || {};
      var lineColor = opts.lineColor || 'rgba(130, 120, 110, 0.28)';
      var badgeColor = opts.badgeColor || 'rgba(185, 86, 70, 0.80)';
      var lineWidth = opts.lineWidth || Math.max(8, width * 0.036);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      templateStrokes.forEach(function (st) {
        var pts = st.points.map(function (p) { return toCanvasPt(p, width, height); });
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = lineWidth;
        drawSmoothGuidePath(ctx, pts);
      });
      templateStrokes.forEach(function (st, idx) {
        var pts = st.points.map(function (p) { return toCanvasPt(p, width, height); });
        if (pts.length > 0) drawNumberBadge(ctx, pts[0].x, pts[0].y, idx, badgeColor);
      });
      ctx.restore();
    }

    function animateGuide(ctx, width, height, templateStrokes, onComplete) {
      stop();
      var sampledStrokes = templateStrokes.map(function (st) {
        return resamplePoints(st.points.map(function (p) { return toCanvasPt(p, width, height); }), 36);
      });
      var strokeDuration = 760;
      var pauseBetween = 200;
      var totalDuration = sampledStrokes.length * (strokeDuration + pauseBetween);
      var startTime = null;
      var dashOffset = 0;

      function frame(ts) {
        if (!startTime) startTime = ts;
        var elapsed = ts - startTime;
        dashOffset -= 0.7;

        ctx.clearRect(0, 0, width, height);
        renderHint(ctx, width, height, templateStrokes, {
          lineColor: 'rgba(217, 67, 54, 0.14)',
          badgeColor: 'rgba(217, 67, 54, 0.30)'
        });

        for (var s = 0; s < sampledStrokes.length; s++) {
          var sStart = s * (strokeDuration + pauseBetween);
          if (elapsed < sStart) break;
          var progress = Math.min(1, (elapsed - sStart) / strokeDuration);
          var pts = sampledStrokes[s];
          var maxIdx = Math.max(1, Math.floor(progress * (pts.length - 1)));

          ctx.save();
          ctx.strokeStyle = '#D94336';
          ctx.lineWidth = Math.max(4, width * 0.015);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = dashOffset;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (var i = 1; i <= maxIdx; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
          ctx.restore();

          var prevPt = pts[Math.max(0, maxIdx - 2)];
          var tipPt = pts[maxIdx];
          if (dist(prevPt, tipPt) > 0.5) drawArrowHead(ctx, prevPt, tipPt, 11, '#D94336');
          drawNumberBadge(ctx, pts[0].x, pts[0].y, s, '#D94336');
        }

        if (elapsed < totalDuration + 420) {
          rafId = requestAnimationFrame(frame);
        } else {
          rafId = null;
          if (typeof onComplete === 'function') onComplete();
        }
      }

      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(frame);
      } else {
        renderHint(ctx, width, height, templateStrokes);
        if (typeof onComplete === 'function') onComplete();
      }
    }

    return { renderHint: renderHint, animateGuide: animateGuide, stop: stop };
  }

  var StrokeEngine = {
    CIRCLED_NUMS: CIRCLED_NUMS,
    normalizeStrokes: normalizeStrokes,
    resamplePoints: resamplePoints,
    computeStrokeMetrics: computeStrokeMetrics,
    pointCloudSimilarity: pointCloudSimilarity,
    evaluate: evaluate,
    createGuideRenderer: createGuideRenderer
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = StrokeEngine;
  } else {
    root.StrokeEngine = StrokeEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
