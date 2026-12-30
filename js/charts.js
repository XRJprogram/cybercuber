/* ============================================================================
 * CHRONO // Crisp Paper & Ink SVG Charts (Trend / Histogram / Phase / Heatmap)
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  function getCssVar(name, fallback) {
    return (getComputedStyle(document.documentElement).getPropertyValue(name) || fallback).trim();
  }

  function renderTrend(stageEl, legendEl, solves, precision, goalMs) {
    stageEl.innerHTML = '';
    legendEl.innerHTML = '';

    var valid = [];
    solves.forEach(function (sv, idx) {
      var ms = Chrono.stats.effectiveMs(sv);
      if (isFinite(ms)) valid.push({ idx: idx, ms: ms, solve: sv });
    });

    if (valid.length < 2) {
      stageEl.innerHTML = '<div style="font-family:Fraktion Mono,monospace;font-size:0.7rem;color:var(--ink-muted);letter-spacing:0.1em;">NEED >= 2 SOLVES</div>';
      return;
    }

    var rolling = Chrono.stats.computeRollingSeries(solves);
    var W = 320, H = 190, pl = 38, pr = 10, pt = 14, pb = 22;
    var cw = W - pl - pr, ch = H - pt - pb;

    var minY = Infinity, maxY = -Infinity;
    valid.forEach(function (d) {
      if (d.ms < minY) minY = d.ms;
      if (d.ms > maxY) maxY = d.ms;
    });
    if (goalMs && goalMs > 0) {
      minY = Math.min(minY, goalMs);
      maxY = Math.max(maxY, goalMs);
    }
    var spanY = Math.max(500, maxY - minY);
    minY = Math.max(0, minY - spanY * 0.1);
    maxY = maxY + spanY * 0.1;

    var xOf = function (idx) {
      return pl + (solves.length <= 1 ? cw / 2 : (idx / (solves.length - 1)) * cw);
    };
    var yOf = function (ms) {
      return pt + (1 - (ms - minY) / (maxY - minY)) * ch;
    };

    var ink = getCssVar('--ink', '#07152b');
    var inkMuted = getCssVar('--ink-muted', 'rgba(7,21,43,0.48)');
    var lineSoft = getCssVar('--line-soft', 'rgba(7,21,43,0.2)');
    var accent = getCssVar('--accent', '#2563eb');
    var signal = getCssVar('--signal-bright', '#ff7a00');

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">');

    // Horizontal gridlines
    for (var g = 0; g <= 4; g++) {
      var gyVal = minY + (maxY - minY) * (g / 4);
      var gy = yOf(gyVal);
      svg.push('<line x1="' + pl + '" y1="' + gy.toFixed(1) + '" x2="' + (W - pr) + '" y2="' + gy.toFixed(1) + '" stroke="' + lineSoft + '" stroke-width="0.8"/>');
      svg.push('<text x="' + (pl - 4) + '" y="' + (gy + 3).toFixed(1) + '" text-anchor="end" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">' + Chrono.stats.formatMs(gyVal, 1) + '</text>');
    }

    // Goal line
    if (goalMs && goalMs > 0) {
      var goalY = yOf(goalMs);
      svg.push('<line x1="' + pl + '" y1="' + goalY.toFixed(1) + '" x2="' + (W - pr) + '" y2="' + goalY.toFixed(1) + '" stroke="' + signal + '" stroke-width="1" stroke-dasharray="4 3"/>');
    }

    // Raw single polyline
    var singlePts = valid.map(function (d) { return xOf(d.idx).toFixed(1) + ',' + yOf(d.ms).toFixed(1); }).join(' ');
    svg.push('<polyline points="' + singlePts + '" fill="none" stroke="' + inkMuted + '" stroke-width="1" opacity="0.55"/>');

    // Rolling AO5
    var buildPath = function (arr) {
      var d = '';
      var penDown = false;
      for (var i = 0; i < arr.length; i++) {
        var v = arr[i];
        if (v === null || !isFinite(v)) { penDown = false; continue; }
        d += (penDown ? ' L ' : 'M ') + xOf(i).toFixed(1) + ' ' + yOf(v).toFixed(1);
        penDown = true;
      }
      return d;
    };

    var ao5Path = buildPath(rolling.ao5);
    if (ao5Path) svg.push('<path d="' + ao5Path + '" fill="none" stroke="' + accent + '" stroke-width="1.6"/>');

    var ao12Path = buildPath(rolling.ao12);
    if (ao12Path) svg.push('<path d="' + ao12Path + '" fill="none" stroke="' + ink + '" stroke-width="1.8"/>');

    // Interactive points
    valid.forEach(function (d) {
      var isPb = rolling.pbFlags[d.idx];
      svg.push('<circle class="chart-pt" data-idx="' + d.idx + '" cx="' + xOf(d.idx).toFixed(1) + '" cy="' + yOf(d.ms).toFixed(1) + '" r="' + (isPb ? 3.2 : 2) + '" fill="' + (isPb ? accent : ink) + '" style="cursor:pointer"/>');
    });

    svg.push('<text x="' + pl + '" y="' + (H - 6) + '" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">#1</text>');
    svg.push('<text x="' + (W - pr) + '" y="' + (H - 6) + '" text-anchor="end" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">#' + solves.length + '</text>');
    svg.push('</svg>');

    stageEl.innerHTML = svg.join('');

    // Hover tooltip
    var tip = document.createElement('div');
    tip.className = 'chart-tooltip';
    tip.hidden = true;
    stageEl.appendChild(tip);

    var pts = stageEl.querySelectorAll('.chart-pt');
    pts.forEach(function (ptEl) {
      ptEl.addEventListener('pointerenter', function () {
        var idx = parseInt(ptEl.getAttribute('data-idx'), 10);
        var sv = solves[idx];
        var txt = '#' + (idx + 1) + '  ' + Chrono.stats.formatSolve(sv, precision);
        if (rolling.ao5[idx] !== null) txt += '\nAO5 ' + Chrono.stats.formatMs(rolling.ao5[idx], precision);
        tip.textContent = txt;
        tip.style.whiteSpace = 'pre';
        tip.hidden = false;
        var sr = stageEl.getBoundingClientRect();
        var pr2 = ptEl.getBoundingClientRect();
        var left = pr2.left - sr.left + 8;
        if (left + 90 > sr.width) left = Math.max(4, pr2.left - sr.left - 96);
        tip.style.left = left + 'px';
        tip.style.top = Math.max(4, pr2.top - sr.top - 34) + 'px';
      });
      ptEl.addEventListener('pointerleave', function () { tip.hidden = true; });
    });

    legendEl.innerHTML =
      '<span class="legend-item"><span class="legend-swatch" style="background:' + inkMuted + '"></span>SINGLE</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="background:' + accent + '"></span>AO5</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="background:' + ink + '"></span>AO12</span>' +
      (goalMs > 0 ? '<span class="legend-item"><span class="legend-swatch" style="background:' + signal + '"></span>GOAL</span>' : '');
  }

  function renderHistogram(stageEl, legendEl, solves, precision, goalMs) {
    stageEl.innerHTML = '';
    legendEl.innerHTML = '';

    var vals = solves.map(Chrono.stats.effectiveMs).filter(isFinite);
    if (vals.length < 3) {
      stageEl.innerHTML = '<div style="font-family:Fraktion Mono,monospace;font-size:0.7rem;color:var(--ink-muted);letter-spacing:0.1em;">NEED >= 3 SOLVES</div>';
      return;
    }

    var min = Math.min.apply(null, vals);
    var max = Math.max.apply(null, vals);
    var bins = Math.min(12, Math.max(5, Math.round(Math.sqrt(vals.length) * 1.4)));
    var range = Math.max(500, max - min);
    var step = range / bins;
    var counts = new Array(bins).fill(0);
    vals.forEach(function (v) {
      var bi = Math.min(bins - 1, Math.floor((v - min) / step));
      counts[bi]++;
    });
    var maxC = Math.max.apply(null, counts) || 1;

    var W = 320, H = 190, pl = 26, pr = 10, pt = 18, pb = 26;
    var cw = W - pl - pr, ch = H - pt - pb;
    var bw = cw / bins;

    var ink = getCssVar('--ink', '#07152b');
    var inkMuted = getCssVar('--ink-muted', 'rgba(7,21,43,0.48)');
    var accent = getCssVar('--accent', '#2563eb');
    var signal = getCssVar('--signal-bright', '#ff7a00');

    var svg = ['<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">'];
    svg.push('<line x1="' + pl + '" y1="' + (pt + ch) + '" x2="' + (W - pr) + '" y2="' + (pt + ch) + '" stroke="' + ink + '" stroke-width="1"/>');

    for (var i = 0; i < bins; i++) {
      var bh = (counts[i] / maxC) * ch;
      var x = pl + i * bw + 1.5;
      var y = pt + ch - bh;
      var bCenter = min + (i + 0.5) * step;
      var underGoal = goalMs > 0 && bCenter < goalMs;
      svg.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(2, bw - 3).toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + (underGoal ? accent : ink) + '" opacity="0.88"/>');
      if (counts[i] > 0) {
        svg.push('<text x="' + (x + (bw - 3) / 2).toFixed(1) + '" y="' + Math.max(10, y - 3).toFixed(1) + '" text-anchor="middle" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">' + counts[i] + '</text>');
      }
    }

    svg.push('<text x="' + pl + '" y="' + (H - 8) + '" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">' + Chrono.stats.formatMs(min, 1) + '</text>');
    svg.push('<text x="' + (pl + cw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">' + Chrono.stats.formatMs((min + max) / 2, 1) + '</text>');
    svg.push('<text x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end" font-family="Fraktion Mono,monospace" font-size="8" fill="' + inkMuted + '">' + Chrono.stats.formatMs(max, 1) + '</text>');

    if (goalMs > 0 && goalMs >= min && goalMs <= max) {
      var gx = pl + ((goalMs - min) / range) * cw;
      svg.push('<line x1="' + gx.toFixed(1) + '" y1="' + pt + '" x2="' + gx.toFixed(1) + '" y2="' + (pt + ch) + '" stroke="' + signal + '" stroke-width="1.2" stroke-dasharray="3 2"/>');
    }

    svg.push('</svg>');
    stageEl.innerHTML = svg.join('');
    legendEl.innerHTML = '<span class="legend-item">N=' + vals.length + ' · STEP ' + Chrono.stats.formatMs(step, 2) + 's</span>';
  }

  function renderPhases(stageEl, legendEl, solves, phaseLabels, precision) {
    stageEl.innerHTML = '';
    legendEl.innerHTML = '';
    var stats = Chrono.stats.computePhaseStats(solves);
    if (!stats) {
      stageEl.innerHTML = '<div style="font-family:Fraktion Mono,monospace;font-size:0.7rem;color:var(--ink-muted);text-align:center;padding:1rem;line-height:1.6;">NO MULTI-PHASE DATA<br>Enable Phases >= 2 in Settings</div>';
      return;
    }
    var labels = (phaseLabels || '').split(',').map(function (s) { return s.trim(); });
    var html = ['<div class="phase-bar-row" style="width:100%;padding:0.4rem;">'];
    stats.items.forEach(function (it) {
      var lbl = labels[it.index] || ('P' + (it.index + 1));
      html.push(
        '<div class="phase-bar-item">' +
          '<span>' + lbl + '</span>' +
          '<div class="phase-bar-track"><div class="phase-bar-fill" style="width:' + it.pct + '%"></div></div>' +
          '<span style="text-align:right">' + Chrono.stats.formatMs(it.avg, precision) + ' (' + it.pct + '%)</span>' +
        '</div>'
      );
    });
    html.push('</div>');
    stageEl.innerHTML = html.join('');
    legendEl.innerHTML = '<span class="legend-item">' + stats.count + ' MULTI-PHASE SOLVES · TOTAL ' + Chrono.stats.formatMs(stats.totalAvg, precision) + '</span>';
  }

  function formatDurationShort(ms) {
    var totalSec = Math.round((ms || 0) / 1000);
    if (totalSec < 60) return totalSec + 's';
    var mins = Math.floor(totalSec / 60);
    var secs = totalSec % 60;
    if (mins < 60) return mins + 'm ' + secs + 's';
    var hrs = Math.floor(mins / 60);
    return hrs + 'h ' + (mins % 60) + 'm';
  }

  function renderHeatmap(container, counts, durations, metric) {
    var useDuration = metric === 'duration';
    var map = useDuration ? (durations || {}) : (counts || {});
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var weeks = 16;
    var start = new Date(today);
    start.setDate(start.getDate() - (weeks - 1) * 7 - today.getDay());

    // Include every day up through and including TODAY (never cut off the current week)
    var maxVal = 0;
    var totalDays = (weeks - 1) * 7 + today.getDay() + 1;
    var cur = new Date(start);
    var dayList = [];
    for (var i = 0; i < totalDays; i++) {
      var key = cur.getFullYear() + '-' + String(cur.getMonth() + 1).padStart(2, '0') + '-' + String(cur.getDate()).padStart(2, '0');
      var val = map[key] || 0;
      if (val > maxVal) maxVal = val;
      dayList.push({ key: key, count: (counts && counts[key]) || 0, dur: (durations && durations[key]) || 0, val: val });
      cur.setDate(cur.getDate() + 1);
    }

    var cells = ['<div class="heatmap-grid">'];
    for (var j = 0; j < dayList.length; j++) {
      var d = dayList[j];
      var hasRecord = d.count > 0 || d.dur > 0;
      var lv = 0;
      if (hasRecord) {
        if (maxVal <= 0 || d.val <= 0) lv = 1;
        else lv = Math.min(4, Math.max(1, Math.ceil((d.val / maxVal) * 4)));
      }
      var title = d.key + ': ' + d.count + ' · ' + formatDurationShort(d.dur);
      cells.push('<span class="hm-cell" data-lv="' + lv + '" title="' + title + '"></span>');
    }
    cells.push('</div>');
    container.innerHTML = cells.join('');
    // Scroll to the most recent week on the right edge
    container.scrollLeft = container.scrollWidth;
  }

  Chrono.charts = {
    renderTrend: renderTrend,
    renderHistogram: renderHistogram,
    renderPhases: renderPhases,
    renderHeatmap: renderHeatmap
  };
})(window);
