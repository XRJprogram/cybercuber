/* ============================================================================
 * CHRONO // WCA-Accurate Statistics, BPA/WPA, Streaks & Report Builder
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  function effectiveMs(solve) {
    if (!solve || solve.penalty === -1) return Infinity;
    return solve.rawMs + (solve.penalty === 2000 ? 2000 : 0);
  }

  function formatMs(ms, precision) {
    if (ms === null || ms === undefined || Number.isNaN(ms)) return '—';
    if (!isFinite(ms)) return 'DNF';
    var p = precision !== undefined ? precision : 2;
    var factor = Math.pow(10, p);
    var rounded = Math.round(ms / (1000 / factor)) / factor;
    if (rounded >= 60) {
      var mins = Math.floor(rounded / 60);
      var secs = rounded - mins * 60;
      var secStr = secs.toFixed(p);
      if (secs < 10) secStr = '0' + secStr;
      return mins + ':' + secStr;
    }
    return rounded.toFixed(p);
  }

  function formatSolve(solve, precision) {
    if (!solve) return '—';
    if (solve.penalty === -1) return 'DNF';
    var base = formatMs(solve.rawMs + (solve.penalty === 2000 ? 2000 : 0), precision);
    return solve.penalty === 2000 ? base + '+' : base;
  }

  // WCA trimmed average of N: trim ceil(N * 0.05) from top and bottom (min 1 for N>=5)
  function trimCount(n) {
    if (n < 5) return 0;
    return Math.ceil(n * 0.05);
  }

  function calcAverage(slice) {
    var n = slice.length;
    if (n === 0) return null;
    var trim = trimCount(n);
    var vals = slice.map(effectiveMs).sort(function (a, b) { return a - b; });
    var dnfs = 0;
    for (var i = 0; i < n; i++) if (!isFinite(vals[i])) dnfs++;
    if (dnfs > trim) return Infinity;
    var used = vals.slice(trim, n - trim);
    if (used.length === 0) return null;
    var sum = 0;
    for (var j = 0; j < used.length; j++) sum += used[j];
    return sum / used.length;
  }

  function calcAo(solves, n, endIdx) {
    var end = endIdx !== undefined ? endIdx : solves.length - 1;
    if (end + 1 < n) return null;
    return calcAverage(solves.slice(end - n + 1, end + 1));
  }

  function calcMo3(solves, endIdx) {
    var end = endIdx !== undefined ? endIdx : solves.length - 1;
    if (end + 1 < 3) return null;
    var s = solves.slice(end - 2, end + 1);
    var sum = 0;
    for (var i = 0; i < 3; i++) {
      var v = effectiveMs(s[i]);
      if (!isFinite(v)) return Infinity;
      sum += v;
    }
    return sum / 3;
  }

  function calcBestAo(solves, n) {
    if (solves.length < n) return { value: null, endIdx: -1 };
    var best = null;
    var bestEnd = -1;
    for (var i = n - 1; i < solves.length; i++) {
      var v = calcAo(solves, n, i);
      if (v !== null && (best === null || v < best)) {
        best = v;
        bestEnd = i;
      }
    }
    return { value: best, endIdx: bestEnd };
  }

  function calcBestMo3(solves) {
    if (solves.length < 3) return { value: null, endIdx: -1 };
    var best = null;
    var bestEnd = -1;
    for (var i = 2; i < solves.length; i++) {
      var v = calcMo3(solves, i);
      if (v !== null && (best === null || v < best)) {
        best = v;
        bestEnd = i;
      }
    }
    return { value: best, endIdx: bestEnd };
  }

  // BPA (Best Possible Average of 5) & WPA (Worst Possible Average of 5)
  // Computed over the last 4 solves assuming next solve is 0ms (best) or DNF (worst)
  function calcBpaWpa(solves) {
    if (solves.length < 4) return { bpa: null, wpa: null };
    var last4 = solves.slice(-4).map(effectiveMs).sort(function (a, b) { return a - b; });
    var dnfs = last4.filter(function (v) { return !isFinite(v); }).length;

    // Best possible: next solve beats best -> drop last4[3] and new 0ms -> average last4[0..2]
    var bpa = (dnfs >= 2) ? Infinity : (last4[0] + last4[1] + last4[2]) / 3;
    // Worst possible: next solve is DNF -> drop new DNF and last4[0] -> average last4[1..3]
    var wpa = (dnfs >= 1) ? Infinity : (last4[1] + last4[2] + last4[3]) / 3;
    return { bpa: bpa, wpa: wpa };
  }

  function computeSummary(solves, goalMs) {
    var total = solves.length;
    var validVals = [];
    var plus2Count = 0;
    var dnfCount = 0;
    var bestIdx = -1;
    var bestVal = null;
    var worstVal = null;

    solves.forEach(function (sv, idx) {
      if (sv.penalty === 2000) plus2Count++;
      if (sv.penalty === -1) {
        dnfCount++;
        return;
      }
      var v = effectiveMs(sv);
      validVals.push(v);
      if (bestVal === null || v < bestVal) {
        bestVal = v;
        bestIdx = idx;
      }
      if (worstVal === null || v > worstVal) {
        worstVal = v;
      }
    });

    var mean = null;
    var stdDev = null;
    var median = null;
    var trimmedMean = null;

    if (validVals.length > 0) {
      var sum = validVals.reduce(function (a, b) { return a + b; }, 0);
      mean = sum / validVals.length;
      if (validVals.length >= 2) {
        var sq = validVals.reduce(function (acc, v) { return acc + Math.pow(v - mean, 2); }, 0);
        stdDev = Math.sqrt(sq / validVals.length);
      }
      var sorted = validVals.slice().sort(function (a, b) { return a - b; });
      var mid = Math.floor(sorted.length / 2);
      median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      if (sorted.length >= 5) {
        var t = Math.ceil(sorted.length * 0.05);
        var slice = sorted.slice(t, sorted.length - t);
        trimmedMean = slice.reduce(function (a, b) { return a + b; }, 0) / slice.length;
      }
    }

    var bw = calcBpaWpa(solves);

    var goalHits = 0;
    var goalStreak = 0;
    if (goalMs && goalMs > 0) {
      solves.forEach(function (sv) {
        var v = effectiveMs(sv);
        if (isFinite(v) && v < goalMs) {
          goalHits++;
          goalStreak++;
        } else {
          goalStreak = 0;
        }
      });
    }

    return {
      total: total,
      valid: validVals.length,
      plus2Count: plus2Count,
      dnfCount: dnfCount,
      best: bestVal,
      bestIdx: bestIdx,
      worst: worstVal,
      mean: mean,
      trimmedMean: trimmedMean,
      median: median,
      stdDev: stdDev,
      mo3: calcMo3(solves),
      ao5: calcAo(solves, 5),
      ao12: calcAo(solves, 12),
      ao25: calcAo(solves, 25),
      ao50: calcAo(solves, 50),
      ao100: calcAo(solves, 100),
      ao500: calcAo(solves, 500),
      ao1000: calcAo(solves, 1000),
      bMo3: calcBestMo3(solves),
      bAo5: calcBestAo(solves, 5),
      bAo12: calcBestAo(solves, 12),
      bAo25: calcBestAo(solves, 25),
      bAo50: calcBestAo(solves, 50),
      bAo100: calcBestAo(solves, 100),
      bpa: bw.bpa,
      wpa: bw.wpa,
      goalHits: goalHits,
      goalPct: total > 0 ? Math.round((goalHits / total) * 100) : 0,
      goalStreak: goalStreak
    };
  }

  function computeRollingSeries(solves) {
    var ao5 = [];
    var ao12 = [];
    var ao100 = [];
    var pbFlags = [];
    var curBest = Infinity;
    for (var i = 0; i < solves.length; i++) {
      var v = effectiveMs(solves[i]);
      if (isFinite(v) && v < curBest) {
        curBest = v;
        pbFlags.push(true);
      } else {
        pbFlags.push(false);
      }
      ao5.push(i >= 4 ? calcAo(solves, 5, i) : null);
      ao12.push(i >= 11 ? calcAo(solves, 12, i) : null);
      ao100.push(i >= 99 ? calcAo(solves, 100, i) : null);
    }
    return { ao5: ao5, ao12: ao12, ao100: ao100, pbFlags: pbFlags };
  }

  function computePhaseStats(solves) {
    var phaseSolves = solves.filter(function (s) { return Array.isArray(s.phases) && s.phases.length > 1; });
    if (phaseSolves.length === 0) return null;
    var count = phaseSolves[phaseSolves.length - 1].phases.length;
    var sums = new Array(count).fill(0);
    var bests = new Array(count).fill(Infinity);
    var used = 0;
    phaseSolves.forEach(function (sv) {
      if (sv.phases.length !== count || sv.penalty === -1) return;
      used++;
      for (var i = 0; i < count; i++) {
        sums[i] += sv.phases[i];
        if (sv.phases[i] < bests[i]) bests[i] = sv.phases[i];
      }
    });
    if (used === 0) return null;
    var totalAvg = sums.reduce(function (a, b) { return a + b; }, 0) / used;
    var items = [];
    for (var j = 0; j < count; j++) {
      var avg = sums[j] / used;
      items.push({
        index: j,
        avg: avg,
        best: bests[j],
        pct: totalAvg > 0 ? Math.round((avg / totalAvg) * 100) : 0
      });
    }
    return { count: used, totalAvg: totalAvg, items: items };
  }

  // Format a WCA-style text report for a slice of solves (highlighting best & worst trimmed)
  function formatWindowReport(label, solves, startIdx, n, precision) {
    var slice = solves.slice(startIdx, startIdx + n);
    if (slice.length === 0) return '';
    var trim = trimCount(slice.length);
    var avg = calcAverage(slice);

    var indexed = slice.map(function (s, i) { return { i: i, v: effectiveMs(s) }; });
    indexed.sort(function (a, b) { return a.v - b.v; });
    var trimLow = new Set();
    var trimHigh = new Set();
    for (var t = 0; t < trim; t++) {
      trimLow.add(indexed[t].i);
      trimHigh.add(indexed[indexed.length - 1 - t].i);
    }

    var lines = [];
    lines.push(label + ': ' + formatMs(avg, precision));
    lines.push('');
    lines.push('Time List:');
    slice.forEach(function (sv, i) {
      var str = formatSolve(sv, precision);
      if (trimLow.has(i) || trimHigh.has(i)) str = '(' + str + ')';
      lines.push((i + 1) + '. ' + str + '   ' + (sv.scramble || '').replace(/\n/g, ' / ') + (sv.comment ? ' [' + sv.comment + ']' : ''));
    });
    return lines.join('\n');
  }

  function parseManualTime(raw) {
    var s = String(raw || '').trim().toUpperCase();
    if (!s) return null;
    if (s === 'DNF') return { rawMs: 0, penalty: -1 };
    var penalty = 0;
    if (s.endsWith('+')) {
      penalty = 2000;
      s = s.slice(0, -1).trim();
    }
    var ms = 0;
    if (s.indexOf(':') !== -1) {
      var parts = s.split(':');
      if (parts.length !== 2) return null;
      var m = parseInt(parts[0], 10);
      var sec = parseFloat(parts[1]);
      if (Number.isNaN(m) || Number.isNaN(sec) || m < 0 || sec < 0) return null;
      ms = Math.round((m * 60 + sec) * 1000);
    } else if (s.indexOf('.') !== -1) {
      var v = parseFloat(s);
      if (Number.isNaN(v) || v <= 0) return null;
      ms = Math.round(v * 1000);
    } else if (/^\d+$/.test(s)) {
      // csTimer typing shorthand: 1234 -> 12.34, 10234 -> 1:02.34
      var num = s;
      if (num.length <= 4) {
        ms = parseInt(num, 10) * 10;
      } else {
        var csec = parseInt(num.slice(-2), 10);
        var secs = parseInt(num.slice(-4, -2), 10);
        var mins = parseInt(num.slice(0, -4), 10);
        ms = (mins * 60 + secs) * 1000 + csec * 10;
      }
      if (ms <= 0) return null;
    } else {
      return null;
    }
    return { rawMs: ms, penalty: penalty };
  }

  function computeDailyStats(sessions) {
    var counts = {};
    var durations = {};
    var total = 0;
    var totalMs = 0;
    sessions.forEach(function (sess) {
      (sess.solves || []).forEach(function (sv) {
        total++;
        var dur = Number(sv.rawMs) || 0;
        if (dur > 0) totalMs += dur;
        var ts = Number(sv.timestamp);
        var d = ts > 0 ? new Date(ts > 1e12 ? ts : ts * 1000) : new Date();
        if (Number.isNaN(d.getTime())) d = new Date();
        var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        counts[key] = (counts[key] || 0) + 1;
        durations[key] = (durations[key] || 0) + Math.max(0, dur);
      });
    });

    var dayKey = function (d) {
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    };

    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var todayCount = counts[dayKey(today)] || 0;

    var weekCount = 0;
    for (var w = 0; w < 7; w++) {
      var dw = new Date(today);
      dw.setDate(dw.getDate() - w);
      weekCount += counts[dayKey(dw)] || 0;
    }

    var streak = 0;
    var cursor = new Date(today);
    if (!counts[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    while (counts[dayKey(cursor)] > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { counts: counts, durations: durations, today: todayCount, week: weekCount, total: total, totalMs: totalMs, streak: streak };
  }

  Chrono.stats = {
    effectiveMs: effectiveMs,
    formatMs: formatMs,
    formatSolve: formatSolve,
    calcAverage: calcAverage,
    calcAo: calcAo,
    calcMo3: calcMo3,
    calcBestAo: calcBestAo,
    calcBpaWpa: calcBpaWpa,
    computeSummary: computeSummary,
    computeRollingSeries: computeRollingSeries,
    computePhaseStats: computePhaseStats,
    formatWindowReport: formatWindowReport,
    parseManualTime: parseManualTime,
    computeDailyStats: computeDailyStats
  };
})(window);
