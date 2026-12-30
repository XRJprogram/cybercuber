/* ============================================================================
 * CHRONO // Main Application Controller
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};
  var t = Chrono.i18n.t;
  var $ = function (id) { return document.getElementById(id); };

  var settings = Chrono.storage.loadSettings();
  var data = Chrono.storage.loadData();

  // Scramble state
  var scrambleHistory = [];
  var scrambleIdx = -1;
  var scrambleLocked = false;
  var view3D = false;
  var currentCubeObj = null;
  var chartMode = 'trend';
  var algSet = 'pll';
  var undoStack = [];
  var editingSolveId = null;
  var lastDisplayedSolveId = null;
  var lastReportText = '';
  var toastTimer = null;
  var capturingShortcutId = null;

  var SHORTCUT_ROWS = [
    { id: 'start', i18n: 'hk_space', singleKey: true },
    { pair: ['dualLeft', 'dualRight'], i18n: 'hk_dual', singleKey: true },
    { fixed: 'Esc', i18n: 'hk_esc' },
    { id: 'nextScramble', i18n: 'hk_next' },
    { id: 'prevScramble', i18n: 'hk_prev' },
    { id: 'lockScramble', i18n: 'hk_lock' },
    { id: 'plus2', i18n: 'hk_plus2' },
    { id: 'dnf', i18n: 'hk_dnf' },
    { id: 'deleteLast', i18n: 'hk_del' },
    { id: 'undo', i18n: 'hk_undo' },
    { id: 'inspection', i18n: 'hk_insp' },
    { id: 'metronome', i18n: 'hk_metro' },
    { id: 'theme', i18n: 'hk_theme' },
    { id: 'zen', i18n: 'hk_zen' },
    { id: 'help', i18n: 'hk_help' }
  ];

  function activeShortcuts() {
    if (!settings.shortcuts || typeof settings.shortcuts !== 'object') {
      settings.shortcuts = Object.assign({}, Chrono.storage.DEFAULT_SHORTCUTS);
    }
    return settings.shortcuts;
  }

  function formatKeyCode(code) {
    if (!code) return '';
    if (code === 'ControlLeft') return 'L-Ctrl';
    if (code === 'ControlRight') return 'R-Ctrl';
    if (code === 'ShiftLeft') return 'L-Shift';
    if (code === 'ShiftRight') return 'R-Shift';
    if (code === 'AltLeft') return 'L-Alt';
    if (code === 'AltRight') return 'R-Alt';
    if (code === 'Space') return 'Space';
    if (code === 'Delete') return 'Del';
    if (code === 'Slash') return '/';
    if (code === 'Minus') return '-';
    if (code === 'Equal') return '=';
    if (code === 'BracketLeft') return '[';
    if (code === 'BracketRight') return ']';
    if (code === 'Backslash') return '\\';
    if (code === 'Semicolon') return ';';
    if (code === 'Quote') return "'";
    if (code === 'Comma') return ',';
    if (code === 'Period') return '.';
    if (code === 'Backquote') return '`';
    if (code.indexOf('Key') === 0) return code.slice(3);
    if (code.indexOf('Digit') === 0) return code.slice(5);
    return code;
  }

  function formatCombo(combo) {
    if (!combo) return '—';
    if (combo === 'Shift+Slash') return '?';
    return combo.split('+').map(formatKeyCode).join(' + ');
  }

  function eventToCombo(e, singleKeyOnly) {
    var code = e.code;
    if (!code || code === 'Unidentified') return null;
    if (singleKeyOnly) {
      if (code === 'Escape' || code === 'MetaLeft' || code === 'MetaRight') return null;
      return code;
    }
    var isMod = code === 'ControlLeft' || code === 'ControlRight' ||
      code === 'ShiftLeft' || code === 'ShiftRight' ||
      code === 'AltLeft' || code === 'AltRight' ||
      code === 'MetaLeft' || code === 'MetaRight';
    if (isMod) return null;
    var parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    parts.push(code);
    return parts.join('+');
  }

  function matchesCombo(e, combo) {
    if (!combo) return false;
    var parts = combo.split('+');
    var targetCode = parts[parts.length - 1];
    var needCtrl = parts.indexOf('Ctrl') !== -1;
    var needAlt = parts.indexOf('Alt') !== -1;
    var needShift = parts.indexOf('Shift') !== -1;
    if (targetCode === 'Space' && !needCtrl && !needAlt && !needShift) {
      return (e.code === 'Space' || e.key === ' ') && !e.ctrlKey && !e.altKey && !e.metaKey;
    }
    return e.code === targetCode &&
      !!e.ctrlKey === needCtrl &&
      !!e.altKey === needAlt &&
      !!e.shiftKey === needShift &&
      !e.metaKey;
  }

  function isShortcutConflict(id, combo) {
    if (!combo || combo === 'Escape') return true;
    var map = activeShortcuts();
    return Object.keys(map).some(function (k) {
      return k !== id && map[k] === combo;
    });
  }

  function renderShortcutsTable() {
    var tbody = $('shortcutsTableBody');
    if (!tbody) return;
    var map = activeShortcuts();
    var makeBtn = function (id) {
      var listening = capturingShortcutId === id;
      return '<button type="button" class="keycap-btn' + (listening ? ' is-listening' : '') + '" data-shortcut-id="' + id + '">' +
        (listening ? '...' : escapeHtml(formatCombo(map[id]))) +
      '</button>';
    };
    tbody.innerHTML = SHORTCUT_ROWS.map(function (row) {
      var keyHtml;
      if (row.fixed) {
        keyHtml = '<kbd>' + escapeHtml(row.fixed) + '</kbd>';
      } else if (row.pair) {
        keyHtml = '<span class="keycap-pair">' + makeBtn(row.pair[0]) + '<span>+</span>' + makeBtn(row.pair[1]) + '</span>';
      } else {
        keyHtml = makeBtn(row.id);
      }
      return '<tr><td>' + keyHtml + '</td><td>' + escapeHtml(t(row.i18n)) + '</td></tr>';
    }).join('');
  }

  function openHelpModal() {
    capturingShortcutId = null;
    renderShortcutsTable();
    $('dlgHelp').showModal();
  }

  function activeSession() {
    var found = data.sessions.find(function (s) { return s.id === data.activeSessionId; });
    if (!found) {
      found = data.sessions[0];
      data.activeSessionId = found.id;
    }
    return found;
  }

  function currentScramble() {
    if (scrambleIdx >= 0 && scrambleIdx < scrambleHistory.length) {
      return scrambleHistory[scrambleIdx];
    }
    return null;
  }

  function persistData() {
    Chrono.storage.saveData(data);
  }

  function persistSettings() {
    Chrono.storage.saveSettings(settings);
  }

  function showToast(msg) {
    var region = $('toastRegion');
    if (!region) return;
    region.innerHTML = '';
    var el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = msg;
    region.appendChild(el);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(t('toast_copied'));
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(t('toast_copied')); } catch (_) {}
    document.body.removeChild(ta);
  }

  // ---------- Native Dialog Light-Dismiss Fallback (Safari) ----------
  function setupDialogs() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      var outside = function (e, dialog) {
        var r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      document.querySelectorAll('dialog[closedby="any"]').forEach(function (dialog) {
        var pressedOutside = false;
        dialog.addEventListener('pointerdown', function (e) { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', function (e) { if (pressedOutside && outside(e, dialog)) dialog.close(); });
      });
    }

    document.querySelectorAll('[data-close-dialog]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dlg = btn.closest('dialog');
        if (dlg) dlg.close();
      });
    });

    document.querySelectorAll('dialog').forEach(function (dlg) {
      dlg.addEventListener('close', function () {
        // Reset returnValue to prevent stale values across opens
        dlg._lastReturn = dlg.returnValue;
        dlg.returnValue = '';
      });
    });
  }

  function confirmDialog(message) {
    return new Promise(function (resolve) {
      var dlg = $('dlgConfirm');
      $('dlgConfirmMsg').textContent = message;
      var onClose = function () {
        dlg.removeEventListener('close', onClose);
        resolve(dlg._lastReturn === 'confirm');
      };
      dlg.addEventListener('close', onClose);
      dlg.showModal();
    });
  }

  // ---------- Theme & Layout Application ----------
  function resolveTheme(mode) {
    if (mode === 'auto') {
      return (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) ? 'void' : 'paper';
    }
    return mode === 'void' ? 'void' : 'paper';
  }

  function applyTheme() {
    var resolved = resolveTheme(settings.theme);
    document.documentElement.setAttribute('data-theme', resolved);
    var meta = $('metaThemeColor');
    if (meta) meta.setAttribute('content', resolved === 'void' ? '#07101e' : '#fcfdfd');
    Chrono.background.refreshColors();
    if (view3D && currentCubeObj) Chrono.visualizer.draw3D();
    if (settings.activeTool === 'charts') renderActiveChart();
  }

  function applyScalesAndPanels() {
    document.documentElement.style.setProperty('--timer-scale', String(settings.timerScale || 1));
    document.documentElement.style.setProperty('--scramble-scale', String(settings.scrambleScale || 1));
    document.body.classList.toggle('hide-left', !!settings.hideLeft);
    document.body.classList.toggle('hide-right', !!settings.hideRight);
    Chrono.background.setEnabled(!!settings.bgWaves);
    Chrono.audio.setEnabled(!!settings.sound);

    $('inspQuickLabel').textContent = settings.inspection ? 'ON' : 'OFF';
    $('soundQuickLabel').textContent = settings.sound ? 'ON' : 'OFF';
    $('modeQuickLabel').textContent = settings.inputMode.toUpperCase();
    $('bottomTelemetry').textContent =
      (Chrono.timer.getState().toUpperCase()) + ' // ' +
      (settings.precision === 0 ? '1S' : (0.1 / Math.pow(10, settings.precision - 1)).toFixed(settings.precision) + 'S');

    // Toggle input mode UI
    var isTyping = settings.inputMode === 'typing';
    $('typingForm').hidden = !isTyping;
    $('dualPadRow').hidden = settings.inputMode !== 'dual';
    $('stageHint').textContent = isTyping ? t('hint_typing') : (settings.inputMode === 'dual' ? t('hint_dual') : t('hint_timer'));

    // Update phase pills
    renderPhaseStrip([]);

    Chrono.timer.configure({
      inputMode: settings.inputMode,
      holdDelay: Number(settings.holdDelay),
      inspection: !!settings.inspection,
      voice: !!settings.voice,
      phases: Number(settings.phases) || 1,
      minTime: Number(settings.minTime) || 0,
      precision: Number(settings.precision),
      updateMode: settings.updateMode,
      lang: settings.lang
    });
  }

  // ---------- Dropdowns ----------
  function populateEventSelects() {
    var html = [];
    var groups = ['WCA', 'TRAIN', 'SUBSET', 'OTHER'];
    groups.forEach(function (g) {
      html.push('<optgroup label="' + g + '">');
      Chrono.scrambles.EVENTS.filter(function (e) { return e.group === g; }).forEach(function (ev) {
        html.push('<option value="' + ev.id + '">' + ev.label + '</option>');
      });
      html.push('</optgroup>');
    });
    $('eventSelect').innerHTML = html.join('');
    $('newSessionEvent').innerHTML = html.join('');
  }

  function refreshSessionSelect() {
    var sel = $('sessionSelect');
    sel.innerHTML = data.sessions.map(function (s) {
      return '<option value="' + s.id + '">' + escapeHtml(s.name) + ' (' + s.solves.length + ')</option>';
    }).join('');
    sel.value = activeSession().id;
    $('eventSelect').value = activeSession().event;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Scramble Management ----------
  function generateNextScramble(forceNew) {
    if (scrambleLocked && !forceNew) return;
    var ev = activeSession().event;
    var scr = Chrono.scrambles.generate(ev);
    if (scrambleIdx < scrambleHistory.length - 1) {
      scrambleHistory = scrambleHistory.slice(0, scrambleIdx + 1);
    }
    scrambleHistory.push(scr);
    if (scrambleHistory.length > 60) scrambleHistory.shift();
    scrambleIdx = scrambleHistory.length - 1;
    renderScramble();
  }

  function setCustomScramble(text, caseMeta, evOverride) {
    var ev = evOverride || activeSession().event;
    var scr = { text: text.trim(), event: ev, caseMeta: caseMeta || null };
    scrambleHistory.push(scr);
    scrambleIdx = scrambleHistory.length - 1;
    renderScramble();
  }

  function renderScramble() {
    var scr = currentScramble();
    if (!scr) return;
    var el = $('scrambleText');
    if (scr.text.indexOf('\n') !== -1) {
      el.innerHTML = scr.text.split('\n').map(function (line) {
        return '<span class="scr-line">' + escapeHtml(line) + '</span>';
      }).join('');
    } else {
      el.textContent = scr.text;
    }

    $('scrambleEventTag').textContent = Chrono.scrambles.getEventLabel(scr.event);
    $('scrambleMovesTag').textContent = Chrono.scrambles.countMoves(scr.text) + ' MOVES';

    var caseTag = $('scrambleCaseTag');
    if (scr.caseMeta) {
      caseTag.textContent = scr.caseMeta.set + ' ' + scr.caseMeta.id + ' · ' + scr.caseMeta.name;
      caseTag.hidden = false;
    } else {
      caseTag.hidden = true;
    }

    $('scrambleLockTag').hidden = !scrambleLocked;
    $('btnLockScramble').textContent = scrambleLocked ? t('btn_unlock') : t('btn_lock');
    $('btnPrevScramble').disabled = scrambleIdx <= 0;

    // Render 2D / 3D visualizer
    currentCubeObj = Chrono.visualizer.render2D($('visualizer2D'), scr.event, scr.text);
    var has3D = !!currentCubeObj;
    $('btnView3D').disabled = !has3D;
    if (!has3D && view3D) {
      view3D = false;
    }
    updateVisualizerMode();
  }

  function updateVisualizerMode() {
    var has3D = !!currentCubeObj;
    var show3D = view3D && has3D;
    $('visualizerFrame').classList.toggle('is-3d-active', show3D);
    $('visualizer2D').hidden = show3D;
    $('visualizer3D').hidden = !show3D;
    $('btnView2D').classList.toggle('is-active', !show3D);
    $('btnView3D').classList.toggle('is-active', show3D);
    $('btnReset3D').hidden = !show3D;
    $('sepReset3D').hidden = !show3D;
    $('previewLabel').textContent = show3D ? '3D ORBIT' : '2D NET';
    $('previewFootNote').textContent = show3D
      ? t('note_preview_3d')
      : (has3D ? t('note_preview_2d') : t('note_preview_no3d'));
    if (show3D && currentCubeObj) {
      Chrono.visualizer.set3DCube(currentCubeObj);
    }
  }

  // ---------- Undo Stack ----------
  function pushUndo(label, solvesSnapshot) {
    undoStack.push({
      sessionId: activeSession().id,
      label: label,
      solves: JSON.parse(JSON.stringify(solvesSnapshot))
    });
    if (undoStack.length > 20) undoStack.shift();
    $('btnUndoAction').disabled = false;
  }

  function performUndo() {
    if (undoStack.length === 0) return;
    var item = undoStack.pop();
    var target = data.sessions.find(function (s) { return s.id === item.sessionId; });
    if (target) {
      target.solves = item.solves;
      persistData();
      renderAll();
      showToast(t('toast_undone'));
    }
    $('btnUndoAction').disabled = undoStack.length === 0;
  }

  // ---------- Stats & Solve Table Rendering ----------
  function renderStatsAndTable() {
    var sess = activeSession();
    var solves = sess.solves;
    var p = settings.precision;
    var sum = Chrono.stats.computeSummary(solves, sess.goalMs);
    var rolling = Chrono.stats.computeRollingSeries(solves);

    $('solveCountBadge').textContent = sum.valid + '/' + sum.total;
    $('statBest').textContent = Chrono.stats.formatMs(sum.best, p);
    $('statAo5').textContent = Chrono.stats.formatMs(sum.ao5, p);
    $('statAo12').textContent = Chrono.stats.formatMs(sum.ao12, p);
    $('statMean').textContent = Chrono.stats.formatMs(sum.mean, p);
    $('statBestAo5').textContent = Chrono.stats.formatMs(sum.bAo5.value, p);
    $('statBestAo12').textContent = Chrono.stats.formatMs(sum.bAo12.value, p);
    $('statAo50').textContent = Chrono.stats.formatMs(sum.ao50, p);
    $('statAo100').textContent = Chrono.stats.formatMs(sum.ao100, p);

    $('statBpa').textContent = Chrono.stats.formatMs(sum.bpa, p);
    $('statWpa').textContent = Chrono.stats.formatMs(sum.wpa, p);
    $('statStd').textContent = sum.stdDev !== null ? Chrono.stats.formatMs(sum.stdDev, p) : '—';

    // Stage quick stats
    $('stageMo3').textContent = Chrono.stats.formatMs(sum.mo3, p);
    $('stageAo5').textContent = Chrono.stats.formatMs(sum.ao5, p);
    $('stageAo12').textContent = Chrono.stats.formatMs(sum.ao12, p);
    $('stageAo25').textContent = Chrono.stats.formatMs(sum.ao25, p);

    // Goal row
    var goalRow = $('goalRow');
    if (sess.goalMs && sess.goalMs > 0) {
      goalRow.hidden = false;
      $('goalLabel').textContent = 'SUB-' + Chrono.stats.formatMs(sess.goalMs, 2);
      $('goalBarFill').style.width = sum.goalPct + '%';
      $('goalPct').textContent = sum.goalPct + '%' + (sum.goalStreak >= 2 ? ' ×' + sum.goalStreak : '');
    } else {
      goalRow.hidden = true;
    }

    // Last solve actions
    var last = solves.length > 0 ? solves[solves.length - 1] : null;
    ['btnLastOk', 'btnLastPlus2', 'btnLastDnf', 'btnLastNote', 'btnLastDelete'].forEach(function (id) {
      $(id).disabled = !last;
    });
    if (last) {
      $('btnLastOk').classList.toggle('is-selected', last.penalty === 0);
      $('btnLastPlus2').classList.toggle('is-selected', last.penalty === 2000);
      $('btnLastDnf').classList.toggle('is-selected', last.penalty === -1);
    } else {
      ['btnLastOk', 'btnLastPlus2', 'btnLastDnf'].forEach(function (id) { $(id).classList.remove('is-selected'); });
    }

    // Filtered solve table (newest first)
    var query = ($('solveSearchInput').value || '').trim().toLowerCase();
    var penFilter = $('solveFilterPenalty').value;
    var rowsHtml = [];
    for (var i = solves.length - 1; i >= 0; i--) {
      var sv = solves[i];
      if (penFilter === 'ok' && sv.penalty !== 0) continue;
      if (penFilter === '+2' && sv.penalty !== 2000) continue;
      if (penFilter === 'dnf' && sv.penalty !== -1) continue;
      if (penFilter === 'comment' && !sv.comment) continue;
      if (query) {
        var hay = ((sv.comment || '') + ' ' + (sv.scramble || '') + ' ' + Chrono.stats.formatSolve(sv, p)).toLowerCase();
        if (hay.indexOf(query) === -1) continue;
      }
      var cls = [];
      if (sv.penalty === -1) cls.push('is-dnf');
      else if (sv.penalty === 2000) cls.push('is-plus2');
      if (rolling.pbFlags[i]) cls.push('is-pb');
      var noteMark = sv.comment ? '*' : (sv.phases && sv.phases.length > 1 ? 'P' : '');
      var isBestAo5 = (sum.bAo5.endIdx === i && sum.bAo5.value !== null && isFinite(sum.bAo5.value));
      var isBestAo12 = (sum.bAo12.endIdx === i && sum.bAo12.value !== null && isFinite(sum.bAo12.value));
      rowsHtml.push(
        '<tr data-solve-id="' + sv.id + '" class="' + cls.join(' ') + '">' +
          '<td>' + (i + 1) + '</td>' +
          '<td class="cell-time">' + Chrono.stats.formatSolve(sv, p) + '</td>' +
          '<td class="cell-ao' + (isBestAo5 ? ' is-best-ao' : '') + '">' + Chrono.stats.formatMs(rolling.ao5[i], p) + '</td>' +
          '<td class="cell-ao' + (isBestAo12 ? ' is-best-ao' : '') + '">' + Chrono.stats.formatMs(rolling.ao12[i], p) + '</td>' +
          '<td class="cell-note">' + noteMark + '</td>' +
        '</tr>'
      );
    }

    $('solveTableBody').innerHTML = rowsHtml.join('');
    $('solveEmptyState').hidden = solves.length > 0;
  }

  function renderPhaseStrip(splits, activeIdx) {
    var count = Number(settings.phases) || 1;
    var strip = $('phaseStrip');
    if (count <= 1) {
      strip.hidden = true;
      return;
    }
    strip.hidden = false;
    var labels = (settings.phaseLabels || '').split(',').map(function (s) { return s.trim(); });
    var html = [];
    for (var i = 0; i < count; i++) {
      var lbl = labels[i] || ('P' + (i + 1));
      var val = splits && splits[i] !== undefined ? Chrono.stats.formatMs(splits[i], settings.precision) : '—';
      var cls = 'phase-pill';
      if (activeIdx === i) cls += ' is-active';
      else if (splits && splits[i] !== undefined) cls += ' is-done';
      html.push('<span class="' + cls + '">' + escapeHtml(lbl) + ' ' + val + '</span>');
    }
    strip.innerHTML = html.join('');
  }

  function showLastSolveOnStage(sv, isPb, prevMean) {
    var disp = $('timerDisplay');
    disp.classList.remove('state-holding', 'state-ready', 'state-inspection', 'state-inspection-warn', 'is-hidden-pulse', 'state-dnf', 'state-pb');
    if (!sv) {
      disp.textContent = Chrono.stats.formatMs(0, settings.precision);
      $('timerDelta').textContent = '';
      $('pbBadge').hidden = true;
      $('stageStar').classList.remove('is-pb');
      return;
    }
    lastDisplayedSolveId = sv.id;
    disp.textContent = Chrono.stats.formatSolve(sv, settings.precision);
    if (sv.penalty === -1) disp.classList.add('state-dnf');
    else if (isPb && settings.pbFx) disp.classList.add('state-pb');

    $('pbBadge').hidden = !(isPb && settings.pbFx);
    $('stageStar').classList.toggle('is-pb', !!(isPb && settings.pbFx));

    var deltaEl = $('timerDelta');
    deltaEl.classList.remove('is-faster', 'is-slower');
    var eff = Chrono.stats.effectiveMs(sv);
    if (isFinite(eff) && prevMean !== null && isFinite(prevMean)) {
      var diff = eff - prevMean;
      var sign = diff <= 0 ? '-' : '+';
      deltaEl.textContent = sign + Chrono.stats.formatMs(Math.abs(diff), settings.precision) + ' vs MEAN';
      deltaEl.classList.add(diff <= 0 ? 'is-faster' : 'is-slower');
    } else {
      deltaEl.textContent = '';
    }

    if (sv.phases && sv.phases.length > 1) {
      renderPhaseStrip(sv.phases, -1);
    } else {
      renderPhaseStrip([], -1);
    }
  }

  function recordNewSolve(rawMs, penalty, phases) {
    var sess = activeSession();
    var prevSum = Chrono.stats.computeSummary(sess.solves, sess.goalMs);
    var scr = currentScramble();
    var sv = {
      id: Chrono.storage.uid('sv'),
      rawMs: rawMs,
      penalty: penalty || 0,
      scramble: scr ? scr.text : '',
      comment: scr && scr.caseMeta ? (scr.caseMeta.set + ':' + scr.caseMeta.id) : '',
      timestamp: Math.floor(Date.now() / 1000)
    };
    if (phases && phases.length > 1) sv.phases = phases;

    pushUndo('add', sess.solves);
    sess.solves.push(sv);
    persistData();

    var eff = Chrono.stats.effectiveMs(sv);
    var isPb = isFinite(eff) && (prevSum.best === null || eff < prevSum.best) && sess.solves.length > 1;
    if (isPb && settings.pbFx) {
      Chrono.audio.playPb();
      Chrono.background.pulseCenter();
    }

    showLastSolveOnStage(sv, isPb, prevSum.mean);
    generateNextScramble(false);
    renderAll();
  }

  function setLastPenalty(pen) {
    var sess = activeSession();
    if (sess.solves.length === 0) return;
    pushUndo('penalty', sess.solves);
    var last = sess.solves[sess.solves.length - 1];
    last.penalty = (last.penalty === pen && pen !== 0) ? 0 : pen;
    persistData();
    showLastSolveOnStage(last, false, null);
    renderAll();
  }

  // ---------- Right Panel Tools ----------
  function switchTool(toolName) {
    settings.activeTool = toolName;
    persistSettings();
    document.querySelectorAll('.tool-tab').forEach(function (tab) {
      var active = tab.getAttribute('data-tool') === toolName;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('[data-tool-pane]').forEach(function (pane) {
      var active = pane.getAttribute('data-tool-pane') === toolName;
      pane.hidden = !active;
      pane.classList.toggle('is-active', active);
    });
    if (toolName === 'preview') updateVisualizerMode();
    if (toolName === 'charts') renderActiveChart();
    if (toolName === 'trainer') renderTrainerList();
    if (toolName === 'daily') renderDailyLog();
  }

  function renderActiveChart() {
    var sess = activeSession();
    var stage = $('chartStage');
    var legend = $('chartLegend');
    document.querySelectorAll('[data-chart-mode]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-chart-mode') === chartMode);
    });
    if (chartMode === 'trend') {
      Chrono.charts.renderTrend(stage, legend, sess.solves, settings.precision, sess.goalMs);
    } else if (chartMode === 'hist') {
      Chrono.charts.renderHistogram(stage, legend, sess.solves, settings.precision, sess.goalMs);
    } else {
      Chrono.charts.renderPhases(stage, legend, sess.solves, settings.phaseLabels, settings.precision);
    }
  }

  function renderTrainerList() {
    var q = ($('algSearchInput').value || '').trim().toLowerCase();
    var list = algSet === 'oll' ? Chrono.scrambles.OLL_CASES
      : (algSet === 'sq1' ? Chrono.scrambles.SQ1_CASES
      : (algSet === 'other' ? Chrono.scrambles.OTHER_CASES : Chrono.scrambles.PLL_CASES));
    var filtered = list.filter(function (c) {
      if (!q) return true;
      return (c.id + ' ' + c.name + ' ' + c.cat + ' ' + c.alg).toLowerCase().indexOf(q) !== -1;
    });
    var html = filtered.map(function (c) {
      var icon = Chrono.visualizer.renderCaseIcon(algSet, c.alg, c.cat);
      return '<div class="alg-card">' +
        icon +
        '<div>' +
          '<div class="alg-card__head">' +
            '<span class="alg-card__name">' + escapeHtml(c.id + ' · ' + c.name) + '</span>' +
            '<span class="alg-card__cat">' + escapeHtml(c.cat) + '</span>' +
          '</div>' +
          '<div class="alg-card__alg">' + escapeHtml(c.alg) + '</div>' +
          '<div class="alg-card__actions">' +
            '<button type="button" class="arch-btn arch-btn--xs" data-practice-alg="' + escapeHtml(c.id) + '">' + t('btn_practice') + '</button>' +
            '<button type="button" class="nav-link nav-link--xs" data-copy-alg="' + escapeHtml(c.alg) + '">' + t('btn_copy') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    $('algList').innerHTML = html;
  }

  function renderMetroDots(activeBeat) {
    var accent = Number(settings.metroAccent) || 0;
    var count = accent > 0 ? accent : 4;
    var html = [];
    for (var i = 0; i < count; i++) {
      var cls = 'metro-dot';
      if (accent > 0 && i === 0) cls += ' is-accent';
      if (i === activeBeat) cls += ' is-active';
      html.push('<span class="' + cls + '"></span>');
    }
    $('metroBeats').innerHTML = html.join('');
  }

  function toggleMetronome() {
    if (Chrono.audio.metro.isRunning()) {
      Chrono.audio.metro.stop();
      $('btnMetroToggle').textContent = t('btn_start_metro');
      $('metroStatusLabel').textContent = 'STOPPED';
      renderMetroDots(-1);
    } else {
      Chrono.audio.metro.setBpm(settings.metroBpm);
      Chrono.audio.metro.setAccent(settings.metroAccent);
      Chrono.audio.metro.start(function (beatIdx) {
        renderMetroDots(beatIdx);
      });
      $('btnMetroToggle').textContent = t('btn_stop_metro');
      $('metroStatusLabel').textContent = 'RUNNING';
    }
  }

  function renderDailyLog() {
    var ds = Chrono.stats.computeDailyStats(data.sessions);
    $('dailyTodayCount').textContent = ds.today;
    $('dailyWeekCount').textContent = ds.week;
    $('dailyTotalCount').textContent = ds.total;
    $('dailyStreakBadge').textContent = ds.streak + ' DAY';
    Chrono.charts.renderHeatmap($('heatmapWrap'), ds.counts, ds.durations, settings.heatmapMetric || 'count');

    var xsHtml = data.sessions.map(function (s) {
      var sum = Chrono.stats.computeSummary(s.solves, s.goalMs);
      var isCur = s.id === data.activeSessionId;
      return '<button type="button" class="xs-row' + (isCur ? ' is-current' : '') + '" data-switch-session="' + s.id + '">' +
        '<span class="xs-row__name">' + escapeHtml(s.name) + '</span>' +
        '<span class="xs-row__meta">' + s.solves.length + ' · ' + Chrono.stats.formatMs(sum.ao5, settings.precision) + '</span>' +
      '</button>';
    }).join('');
    $('crossSessionList').innerHTML = xsHtml;
  }

  // ---------- Modals ----------
  function openSettingsModal() {
    $('setInputMode').value = settings.inputMode;
    $('setPrecision').value = String(settings.precision);
    $('setHoldDelay').value = String(settings.holdDelay);
    $('setUpdateMode').value = settings.updateMode;
    $('setInspection').checked = !!settings.inspection;
    $('setVoice').checked = !!settings.voice;
    $('setPhases').value = String(settings.phases);
    $('setPhaseLabels').value = settings.phaseLabels || 'Cross,F2L,OLL,PLL';
    $('setMinTime').value = String(settings.minTime);
    $('setTheme').value = settings.theme;
    $('setLang').value = settings.lang;
    $('setTimerScale').value = String(settings.timerScale);
    $('setScrambleScale').value = String(settings.scrambleScale);
    $('setBgWaves').checked = !!settings.bgWaves;
    $('setSound').checked = !!settings.sound;
    $('setPbFx').checked = !!settings.pbFx;
    $('setHeatmapMetric').value = settings.heatmapMetric || 'count';
    $('setGoalSeconds').value = activeSession().goalMs ? String(activeSession().goalMs / 1000) : '0';
    $('dlgSettings').showModal();
  }

  function openSessionManager() {
    renderSessionManagerList();
    $('newSessionEvent').value = activeSession().event;
    $('dlgSessions').showModal();
  }

  function renderSessionManagerList() {
    var html = data.sessions.map(function (s) {
      var isCur = s.id === data.activeSessionId;
      return '<div class="sm-row' + (isCur ? ' is-current' : '') + '">' +
        '<div class="sm-info">' +
          '<div class="sm-name">' + escapeHtml(s.name) + '</div>' +
          '<div class="sm-sub">' + Chrono.scrambles.getEventLabel(s.event) + ' · ' + s.solves.length + ' solves</div>' +
        '</div>' +
        (!isCur ? '<button type="button" class="arch-btn arch-btn--xs" data-sm-use="' + s.id + '">' + t('btn_switch') + '</button>' : '') +
        '<button type="button" class="arch-btn arch-btn--xs" data-sm-dup="' + s.id + '">' + t('btn_dup') + '</button>' +
        '<button type="button" class="arch-btn arch-btn--xs" data-sm-rename="' + s.id + '">' + t('btn_rename') + '</button>' +
        (data.sessions.length > 1 ? '<button type="button" class="arch-btn arch-btn--xs arch-btn--danger" data-sm-del="' + s.id + '">' + t('btn_delete') + '</button>' : '') +
      '</div>';
    }).join('');
    $('sessionManagerList').innerHTML = html;
  }

  function openSolveDetail(solveId) {
    var sess = activeSession();
    var idx = sess.solves.findIndex(function (s) { return s.id === solveId; });
    if (idx === -1) return;
    var sv = sess.solves[idx];
    editingSolveId = sv.id;

    $('solveDetailEyebrow').textContent = 'SOLVE #' + (idx + 1) + ' // ' + sess.name.toUpperCase();
    $('dlgSolveTitle').textContent = Chrono.stats.formatSolve(sv, settings.precision);
    var dt = sv.timestamp ? new Date(sv.timestamp * 1000).toLocaleString() : '—';
    $('solveDetailMeta').textContent = dt + ' · RAW ' + (sv.rawMs / 1000).toFixed(3) + 's';
    $('solveDetailScramble').textContent = sv.scramble || '—';
    $('solveDetailComment').value = sv.comment || '';
    $('solveDetailRawTime').value = (sv.rawMs / 1000).toFixed(3);

    $('detailPenOk').classList.toggle('arch-btn--primary', sv.penalty === 0);
    $('detailPenPlus2').classList.toggle('arch-btn--primary', sv.penalty === 2000);
    $('detailPenDnf').classList.toggle('arch-btn--primary', sv.penalty === -1);

    if (sv.phases && sv.phases.length > 1) {
      $('detailPhasesBlock').hidden = false;
      var labels = (settings.phaseLabels || '').split(',').map(function (s) { return s.trim(); });
      $('solveDetailPhases').innerHTML = '<div class="phase-strip" style="justify-content:flex-start">' +
        sv.phases.map(function (ms, pi) {
          return '<span class="phase-pill is-done">' + escapeHtml(labels[pi] || ('P' + (pi + 1))) + ' ' + Chrono.stats.formatMs(ms, settings.precision) + '</span>';
        }).join('') + '</div>';
    } else {
      $('detailPhasesBlock').hidden = true;
    }

    $('dlgSolve').showModal();
  }

  function openStatsModal(focusStat) {
    var sess = activeSession();
    var solves = sess.solves;
    var p = settings.precision;
    var sum = Chrono.stats.computeSummary(solves, sess.goalMs);

    var report = '';
    if (focusStat === 'ao5' && solves.length >= 5) {
      report = Chrono.stats.formatWindowReport('Current ao5', solves, solves.length - 5, 5, p);
    } else if (focusStat === 'ao12' && solves.length >= 12) {
      report = Chrono.stats.formatWindowReport('Current ao12', solves, solves.length - 12, 12, p);
    } else if (focusStat === 'ao50' && solves.length >= 50) {
      report = Chrono.stats.formatWindowReport('Current ao50', solves, solves.length - 50, 50, p);
    } else if (focusStat === 'ao100' && solves.length >= 100) {
      report = Chrono.stats.formatWindowReport('Current ao100', solves, solves.length - 100, 100, p);
    } else if (focusStat === 'bAo5' && sum.bAo5.endIdx >= 0) {
      report = Chrono.stats.formatWindowReport('Best ao5', solves, sum.bAo5.endIdx - 4, 5, p);
    } else if (focusStat === 'bAo12' && sum.bAo12.endIdx >= 0) {
      report = Chrono.stats.formatWindowReport('Best ao12', solves, sum.bAo12.endIdx - 11, 12, p);
    } else {
      report = [
        'Session: ' + sess.name + ' (' + Chrono.scrambles.getEventLabel(sess.event) + ')',
        'Solves: ' + sum.valid + '/' + sum.total + ' (+2: ' + sum.plus2Count + ', DNF: ' + sum.dnfCount + ')',
        'Best: ' + Chrono.stats.formatMs(sum.best, p),
        'Worst: ' + Chrono.stats.formatMs(sum.worst, p),
        'Mean: ' + Chrono.stats.formatMs(sum.mean, p),
        'Trimmed Mean (5%): ' + Chrono.stats.formatMs(sum.trimmedMean, p),
        'Median: ' + Chrono.stats.formatMs(sum.median, p),
        'Std Dev: ' + Chrono.stats.formatMs(sum.stdDev, p),
        'Best mo3: ' + Chrono.stats.formatMs(sum.bMo3.value, p),
        'Best ao5: ' + Chrono.stats.formatMs(sum.bAo5.value, p),
        'Best ao12: ' + Chrono.stats.formatMs(sum.bAo12.value, p),
        'Best ao50: ' + Chrono.stats.formatMs(sum.bAo50.value, p),
        'Best ao100: ' + Chrono.stats.formatMs(sum.bAo100.value, p)
      ].join('\n');
    }
    lastReportText = report;

    var html = '<div class="stats-kv-grid">' +
      '<div class="stats-kv"><span>SOLVES</span><strong>' + sum.valid + '/' + sum.total + '</strong></div>' +
      '<div class="stats-kv"><span>BEST</span><strong>' + Chrono.stats.formatMs(sum.best, p) + '</strong></div>' +
      '<div class="stats-kv"><span>MEAN</span><strong>' + Chrono.stats.formatMs(sum.mean, p) + '</strong></div>' +
      '<div class="stats-kv"><span>MEDIAN</span><strong>' + Chrono.stats.formatMs(sum.median, p) + '</strong></div>' +
      '<div class="stats-kv"><span>STD DEV</span><strong>' + Chrono.stats.formatMs(sum.stdDev, p) + '</strong></div>' +
      '<div class="stats-kv"><span>BEST AO5</span><strong>' + Chrono.stats.formatMs(sum.bAo5.value, p) + '</strong></div>' +
      '<div class="stats-kv"><span>BEST AO12</span><strong>' + Chrono.stats.formatMs(sum.bAo12.value, p) + '</strong></div>' +
      '<div class="stats-kv"><span>BEST AO100</span><strong>' + Chrono.stats.formatMs(sum.bAo100.value, p) + '</strong></div>' +
      '<div class="stats-kv"><span>BPA / WPA</span><strong>' + Chrono.stats.formatMs(sum.bpa, p) + ' / ' + Chrono.stats.formatMs(sum.wpa, p) + '</strong></div>' +
      '<div class="stats-kv"><span>+2 / DNF</span><strong>' + sum.plus2Count + ' / ' + sum.dnfCount + '</strong></div>' +
    '</div>' +
    '<pre class="stats-report-pre">' + escapeHtml(report) + '</pre>';

    $('statsModalContent').innerHTML = html;
    $('dlgStats').showModal();
  }

  function generateSampleData() {
    var sess = activeSession();
    pushUndo('sample', sess.solves);
    var base = sess.event === '222' ? 4200 : (sess.event === '444' ? 48000 : 14800);
    var nowSec = Math.floor(Date.now() / 1000);
    for (var i = 0; i < 40; i++) {
      var drift = -i * (base * 0.0025);
      var noise = (Math.random() - 0.45) * base * 0.28;
      var rawMs = Math.max(1200, Math.round(base + drift + noise));
      var r = Math.random();
      var pen = r < 0.05 ? -1 : (r < 0.13 ? 2000 : 0);
      var scr = Chrono.scrambles.generate(sess.event).text;
      var dayOffset = Math.floor((40 - i) / 3);
      var sv = {
        id: Chrono.storage.uid('sv'),
        rawMs: rawMs,
        penalty: pen,
        scramble: scr,
        comment: i === 32 ? '#Lucky' : '',
        timestamp: nowSec - dayOffset * 86400 - Math.floor(Math.random() * 14400)
      };
      if (Number(settings.phases) > 1) {
        var phCount = Number(settings.phases);
        var parts = [];
        var rem = rawMs;
        for (var p = 0; p < phCount - 1; p++) {
          var slice = Math.round(rem * (0.2 + Math.random() * 0.25));
          parts.push(slice);
          rem -= slice;
        }
        parts.push(Math.max(100, rem));
        sv.phases = parts;
      }
      sess.solves.push(sv);
    }
    persistData();
    renderAll();
    $('ioStatusMsg').textContent = t('toast_sample_loaded');
    $('ioStatusMsg').classList.remove('is-error');
    showToast(t('toast_sample_loaded'));
  }

  function renderAll() {
    refreshSessionSelect();
    renderStatsAndTable();
    if (settings.activeTool === 'charts') renderActiveChart();
    if (settings.activeTool === 'daily') renderDailyLog();
  }

  // ---------- Timer Hooks ----------
  Chrono.timer.setHooks({
    onStateChange: function (st, extra) {
      var chip = $('timerStateChip');
      var disp = $('timerDisplay');
      var star = $('stageStar');
      var sub = $('timerSubStatus');
      chip.className = 'state-chip';
      star.setAttribute('class', 'stage-star');
      disp.classList.remove('state-holding', 'state-ready', 'state-inspection', 'state-inspection-warn', 'is-hidden-pulse', 'state-dnf', 'state-pb');

      var timing = st === 'running';
      document.body.classList.toggle('is-timing', timing);
      Chrono.background.setPaused(timing || !settings.bgWaves);

      if (st === 'idle') {
        chip.textContent = 'IDLE // READY';
        sub.textContent = '';
      } else if (st === 'inspection') {
        chip.textContent = 'INSPECTION';
        chip.classList.add('is-inspection');
        disp.classList.add('state-inspection');
        sub.textContent = 'WCA 15S';
      } else if (st === 'holding') {
        chip.textContent = extra.armingInspection ? 'RELEASE -> INSP' : 'HOLDING';
        chip.classList.add('is-holding');
        disp.classList.add('state-holding');
        star.classList.add('is-holding');
        sub.textContent = '';
      } else if (st === 'ready') {
        chip.textContent = 'READY // RELEASE';
        chip.classList.add('is-ready');
        disp.classList.add('state-ready');
        star.classList.add('is-ready');
        disp.textContent = Chrono.stats.formatMs(0, settings.precision);
        $('pbBadge').hidden = true;
        $('timerDelta').textContent = '';
        sub.textContent = '';
      } else if (st === 'running') {
        chip.textContent = 'RUNNING';
        chip.classList.add('is-running');
        star.classList.add('is-running');
        sub.textContent = extra.penalty === 2000 ? '+2' : (extra.penalty === -1 ? 'DNF' : '');
        if (settings.updateMode === 'hidden') {
          disp.textContent = '—.—';
          disp.classList.add('is-hidden-pulse');
        }
        renderPhaseStrip([], 0);
      }

      $('bottomTelemetry').textContent = st.toUpperCase() + ' // ' + (settings.precision === 0 ? '1S' : (0.1 / Math.pow(10, settings.precision - 1)).toFixed(settings.precision) + 'S');
    },
    onTick: function (mode, val, extra1, extra2) {
      var disp = $('timerDisplay');
      if (mode === 'inspection') {
        var pen = extra2;
        if (pen === -1) {
          disp.textContent = 'DNF';
          disp.classList.add('state-inspection-warn');
        } else if (pen === 2000) {
          disp.textContent = '+2';
          disp.classList.add('state-inspection-warn');
        } else {
          var ceilSec = Math.ceil(val);
          disp.textContent = String(ceilSec);
          if (ceilSec <= 3) disp.classList.add('state-inspection-warn');
        }
        return;
      }
      if (mode === 'running') {
        if (settings.updateMode === 'hidden') return;
        if (settings.updateMode === 'seconds') {
          disp.textContent = String(Math.floor(val / 1000));
        } else {
          disp.textContent = Chrono.stats.formatMs(val, settings.precision);
        }
      }
    },
    onSplit: function (splits) {
      renderPhaseStrip(splits, splits.length);
    },
    onComplete: function (result) {
      recordNewSolve(result.rawMs, result.penalty, result.phases);
    },
    onTooShort: function () {
      showToast(t('toast_too_short'));
    },
    onCancel: function () {
      var sess = activeSession();
      var last = sess.solves.length > 0 ? sess.solves[sess.solves.length - 1] : null;
      showLastSolveOnStage(last, false, null);
    },
    onPadChange: function (l, r, ready) {
      $('padLeft').classList.toggle('is-down', l && !ready);
      $('padLeft').classList.toggle('is-ready', l && ready);
      $('padRight').classList.toggle('is-down', r && !ready);
      $('padRight').classList.toggle('is-ready', r && ready);
    }
  });

  function setZenMode(enabled) {
    var next = !!enabled;
    document.body.classList.toggle('is-zen', next);
    if (global.__TAURI__ && global.__TAURI__.core && typeof global.__TAURI__.core.invoke === 'function') {
      global.__TAURI__.core.invoke('win_set_fullscreen', { fullscreen: next }).catch(function () {});
    }
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    // Event & Session select
    $('eventSelect').addEventListener('change', function () {
      activeSession().event = $('eventSelect').value;
      persistData();
      scrambleLocked = false;
      generateNextScramble(true);
      renderAll();
    });

    $('sessionSelect').addEventListener('change', function () {
      data.activeSessionId = $('sessionSelect').value;
      persistData();
      scrambleLocked = false;
      generateNextScramble(true);
      var last = activeSession().solves.slice(-1)[0] || null;
      showLastSolveOnStage(last, false, null);
      renderAll();
    });

    // Top bar actions
    $('btnOpenSessions').addEventListener('click', openSessionManager);
    $('btnOpenSettings').addEventListener('click', openSettingsModal);
    $('btnOpenHelp').addEventListener('click', openHelpModal);
    $('btnBrandAbout').addEventListener('click', openHelpModal);
    $('shortcutsTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-shortcut-id]');
      if (!btn) return;
      var id = btn.getAttribute('data-shortcut-id');
      capturingShortcutId = (capturingShortcutId === id) ? null : id;
      renderShortcutsTable();
    });
    $('btnResetShortcuts').addEventListener('click', function () {
      capturingShortcutId = null;
      settings.shortcuts = Object.assign({}, Chrono.storage.DEFAULT_SHORTCUTS);
      persistSettings();
      renderShortcutsTable();
    });
    $('dlgHelp').addEventListener('close', function () {
      capturingShortcutId = null;
    });
    $('btnToggleZen').addEventListener('click', function () {
      setZenMode(!document.body.classList.contains('is-zen'));
    });
    // Blur non-dialog buttons after pointer click so Spacebar always controls the timer
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (btn && !btn.closest('dialog') && e.detail > 0) {
        btn.blur();
      }
    });
    $('btnExitZen').addEventListener('click', function () {
      setZenMode(false);
    });

    // Scramble actions
    $('btnPrevScramble').addEventListener('click', function () {
      if (scrambleIdx > 0) { scrambleIdx--; renderScramble(); }
    });
    $('btnNextScramble').addEventListener('click', function () {
      scrambleLocked = false;
      generateNextScramble(true);
    });
    $('btnLockScramble').addEventListener('click', function () {
      scrambleLocked = !scrambleLocked;
      renderScramble();
    });
    $('btnCopyScramble').addEventListener('click', function () {
      var s = currentScramble();
      if (s) copyText(s.text);
    });
    $('scrambleText').addEventListener('click', function () {
      var s = currentScramble();
      if (s) copyText(s.text);
    });
    $('btnEditScramble').addEventListener('click', function () {
      var s = currentScramble();
      $('customScrambleInput').value = s ? s.text : '';
      $('dlgScramble').showModal();
    });
    $('btnApplyCustomScramble').addEventListener('click', function () {
      var txt = $('customScrambleInput').value.trim();
      if (txt) {
        scrambleLocked = true;
        setCustomScramble(txt, null);
      }
      $('dlgScramble').close();
    });

    // Left panel actions
    $('btnUndoAction').addEventListener('click', performUndo);
    $('btnClearSession').addEventListener('click', function () {
      if (activeSession().solves.length === 0) return;
      confirmDialog(t('confirm_clear_session')).then(function (ok) {
        if (!ok) return;
        pushUndo('clear', activeSession().solves);
        activeSession().solves = [];
        persistData();
        showLastSolveOnStage(null, false, null);
        renderAll();
      });
    });
    $('solveSearchInput').addEventListener('input', renderStatsAndTable);
    $('solveFilterPenalty').addEventListener('change', renderStatsAndTable);
    $('solveTableBody').addEventListener('click', function (e) {
      var tr = e.target.closest('tr[data-solve-id]');
      if (tr) openSolveDetail(tr.getAttribute('data-solve-id'));
    });
    $('kpiGrid').addEventListener('click', function (e) {
      var cell = e.target.closest('[data-stat]');
      if (cell) openStatsModal(cell.getAttribute('data-stat'));
    });
    $('btnOpenStatsModal').addEventListener('click', function () { openStatsModal('all'); });
    $('btnCopySummary').addEventListener('click', function () {
      var sess = activeSession();
      var p = settings.precision;
      var sum = Chrono.stats.computeSummary(sess.solves, sess.goalMs);
      var txt = [
        'cybercuber // ' + sess.name + ' (' + Chrono.scrambles.getEventLabel(sess.event) + ')',
        'Solves: ' + sum.valid + '/' + sum.total,
        'Best: ' + Chrono.stats.formatMs(sum.best, p) + ' | Mean: ' + Chrono.stats.formatMs(sum.mean, p),
        'ao5: ' + Chrono.stats.formatMs(sum.ao5, p) + ' | ao12: ' + Chrono.stats.formatMs(sum.ao12, p)
      ].join('\n');
      copyText(txt);
    });
    $('btnExportImport').addEventListener('click', function () {
      $('ioStatusMsg').textContent = '';
      $('dlgIO').showModal();
    });

    // Post-solve quick actions
    $('btnLastOk').addEventListener('click', function () { setLastPenalty(0); });
    $('btnLastPlus2').addEventListener('click', function () { setLastPenalty(2000); });
    $('btnLastDnf').addEventListener('click', function () { setLastPenalty(-1); });
    $('btnLastNote').addEventListener('click', function () {
      var last = activeSession().solves.slice(-1)[0];
      if (last) openSolveDetail(last.id);
    });
    $('btnLastDelete').addEventListener('click', function () {
      var sess = activeSession();
      if (sess.solves.length === 0) return;
      pushUndo('delete', sess.solves);
      sess.solves.pop();
      persistData();
      var prev = sess.solves.slice(-1)[0] || null;
      showLastSolveOnStage(prev, false, null);
      renderAll();
      showToast(t('toast_deleted'));
    });

    // Manual typing form
    $('typingForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var parsed = Chrono.stats.parseManualTime($('typingInput').value);
      if (!parsed) {
        showToast(t('toast_invalid_time'));
        return;
      }
      $('typingInput').value = '';
      recordNewSolve(parsed.rawMs, parsed.penalty, null);
    });

    // Pointer / Touch on timer stage
    var hitZone = $('timerHitZone');
    hitZone.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (settings.inputMode !== 'timer') return;
      e.preventDefault();
      hitZone.focus({ preventScroll: true });
      Chrono.timer.pressDown();
    });
    global.addEventListener('pointerup', function () {
      if (settings.inputMode !== 'timer') return;
      if (Chrono.timer.getState() === 'holding' || Chrono.timer.getState() === 'ready') {
        Chrono.timer.pressUp();
      }
    });

    // Global Keyboard shortcuts
    global.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName;
      var inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      var dlgOpen = !!document.querySelector('dialog[open]');

      if (document.body.classList.contains('is-zen') && (e.key === 'F10' || e.key === 'F5' || e.key === 'F11' || (e.ctrlKey && (e.key.toLowerCase() === 'r' || e.key.toLowerCase() === 'p')))) {
        e.preventDefault();
        return;
      }

      if (e.key === 'Escape') {
        if (Chrono.timer.isActive()) {
          e.preventDefault();
          Chrono.timer.cancel();
          return;
        }
        if (document.body.classList.contains('is-zen') && !dlgOpen) {
          setZenMode(false);
          return;
        }
      }

      if (dlgOpen) {
        if (capturingShortcutId && $('dlgHelp').open) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            capturingShortcutId = null;
            renderShortcutsTable();
            return;
          }
          var singleOnly = capturingShortcutId === 'start' || capturingShortcutId === 'dualLeft' || capturingShortcutId === 'dualRight';
          var nextCombo = eventToCombo(e, singleOnly);
          if (!nextCombo) {
            e.preventDefault();
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          if (isShortcutConflict(capturingShortcutId, nextCombo)) {
            var badBtn = $('shortcutsTableBody').querySelector('[data-shortcut-id="' + capturingShortcutId + '"]');
            if (badBtn) {
              badBtn.classList.remove('is-conflict');
              badBtn.offsetWidth;
              badBtn.classList.add('is-conflict');
              setTimeout(function () { if (badBtn) badBtn.classList.remove('is-conflict'); }, 320);
            }
            return;
          }
          activeShortcuts()[capturingShortcutId] = nextCombo;
          capturingShortcutId = null;
          persistSettings();
          renderShortcutsTable();
        }
        return;
      }

      var sc = activeShortcuts();

      // Dual-pad trigger (customizable L/R keys)
      if (settings.inputMode === 'dual' && !inField && (e.code === sc.dualLeft || e.code === sc.dualRight)) {
        if (e.repeat) return;
        e.preventDefault();
        Chrono.timer.onDualKeyDown(e.code === sc.dualLeft ? 'L' : 'R');
        return;
      }

      // Timer trigger key (default Space; works even if a toolbar button had focus)
      if (settings.inputMode === 'timer' && !inField && matchesCombo(e, sc.start)) {
        e.preventDefault();
        if (!e.repeat) Chrono.timer.pressDown();
        return;
      }

      // Stop running timer with ANY non-modifier key (WCA convenience!)
      if (Chrono.timer.getState() === 'running' && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        Chrono.timer.pressDown();
        return;
      }

      if (inField) return;

      if (matchesCombo(e, sc.undo)) { e.preventDefault(); performUndo(); return; }
      if (matchesCombo(e, sc.nextScramble)) { e.preventDefault(); scrambleLocked = false; generateNextScramble(true); return; }
      if (matchesCombo(e, sc.prevScramble)) { e.preventDefault(); if (scrambleIdx > 0) { scrambleIdx--; renderScramble(); } return; }
      if (matchesCombo(e, sc.lockScramble)) { e.preventDefault(); scrambleLocked = !scrambleLocked; renderScramble(); return; }
      if (matchesCombo(e, sc.plus2)) { e.preventDefault(); setLastPenalty(2000); return; }
      if (matchesCombo(e, sc.dnf)) { e.preventDefault(); setLastPenalty(-1); return; }
      if (matchesCombo(e, sc.deleteLast)) { e.preventDefault(); $('btnLastDelete').click(); return; }
      if (matchesCombo(e, sc.zen)) { e.preventDefault(); setZenMode(!document.body.classList.contains('is-zen')); return; }
      if (matchesCombo(e, sc.theme)) {
        e.preventDefault();
        settings.theme = resolveTheme(settings.theme) === 'void' ? 'paper' : 'void';
        persistSettings();
        applyTheme();
        return;
      }
      if (matchesCombo(e, sc.inspection)) { e.preventDefault(); $('btnToggleInspection').click(); return; }
      if (matchesCombo(e, sc.metronome)) { e.preventDefault(); toggleMetronome(); return; }
      if (matchesCombo(e, sc.help)) { e.preventDefault(); openHelpModal(); return; }
    });

    global.addEventListener('keyup', function (e) {
      var sc = activeShortcuts();
      if (settings.inputMode === 'dual' && (e.code === sc.dualLeft || e.code === sc.dualRight)) {
        Chrono.timer.onDualKeyUp(e.code === sc.dualLeft ? 'L' : 'R');
        return;
      }
      if (settings.inputMode === 'timer' && e.code === sc.start) {
        Chrono.timer.pressUp();
      }
    });

    // Right panel tabs
    document.querySelectorAll('.tool-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        switchTool(tab.getAttribute('data-tool'));
      });
    });

    // Visualizer 2D/3D toggles
    $('btnView2D').addEventListener('click', function () { view3D = false; updateVisualizerMode(); });
    $('btnView3D').addEventListener('click', function () { view3D = true; updateVisualizerMode(); });
    $('btnReset3D').addEventListener('click', function () { Chrono.visualizer.reset3D(); });

    // Chart mode buttons
    document.querySelectorAll('[data-chart-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        chartMode = btn.getAttribute('data-chart-mode');
        renderActiveChart();
      });
    });

    // Trainer
    document.querySelectorAll('[data-alg-set]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        algSet = btn.getAttribute('data-alg-set');
        document.querySelectorAll('[data-alg-set]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderTrainerList();
      });
    });
    $('algSearchInput').addEventListener('input', renderTrainerList);
    $('btnAlgRandom').addEventListener('click', function () {
      var res = Chrono.scrambles.genCaseScramble(algSet);
      setCustomScramble(res.text, res.caseMeta, res.event || algSet);
      showToast(t('toast_case_loaded') + ': ' + res.caseMeta.id);
    });
    $('algList').addEventListener('click', function (e) {
      var pBtn = e.target.closest('[data-practice-alg]');
      if (pBtn) {
        var cid = pBtn.getAttribute('data-practice-alg');
        var res = Chrono.scrambles.genCaseScramble(algSet, cid);
        setCustomScramble(res.text, res.caseMeta, res.event || algSet);
        showToast(t('toast_case_loaded') + ': ' + cid);
        return;
      }
      var cBtn = e.target.closest('[data-copy-alg]');
      if (cBtn) copyText(cBtn.getAttribute('data-copy-alg'));
    });

    // Metronome
    $('metroBpmSlider').addEventListener('input', function () {
      settings.metroBpm = Number($('metroBpmSlider').value);
      $('metroBpmDisplay').textContent = settings.metroBpm;
      Chrono.audio.metro.setBpm(settings.metroBpm);
      persistSettings();
    });
    $('btnBpmMinus').addEventListener('click', function () {
      settings.metroBpm = Math.max(30, settings.metroBpm - 5);
      $('metroBpmSlider').value = settings.metroBpm;
      $('metroBpmDisplay').textContent = settings.metroBpm;
      Chrono.audio.metro.setBpm(settings.metroBpm);
      persistSettings();
    });
    $('btnBpmPlus').addEventListener('click', function () {
      settings.metroBpm = Math.min(320, settings.metroBpm + 5);
      $('metroBpmSlider').value = settings.metroBpm;
      $('metroBpmDisplay').textContent = settings.metroBpm;
      Chrono.audio.metro.setBpm(settings.metroBpm);
      persistSettings();
    });
    $('metroAccentSelect').addEventListener('change', function () {
      settings.metroAccent = Number($('metroAccentSelect').value);
      Chrono.audio.metro.setAccent(settings.metroAccent);
      renderMetroDots(-1);
      persistSettings();
    });
    $('btnMetroTap').addEventListener('click', function () {
      var bpm = Chrono.audio.metro.tap();
      if (bpm) {
        settings.metroBpm = bpm;
        $('metroBpmSlider').value = bpm;
        $('metroBpmDisplay').textContent = bpm;
        Chrono.audio.metro.setBpm(bpm);
        persistSettings();
      }
    });
    $('btnMetroToggle').addEventListener('click', toggleMetronome);

    // Cross-session quick switch
    $('crossSessionList').addEventListener('click', function (e) {
      var row = e.target.closest('[data-switch-session]');
      if (row) {
        data.activeSessionId = row.getAttribute('data-switch-session');
        persistData();
        generateNextScramble(true);
        renderAll();
      }
    });

    // Bottom bar quick toggles
    $('btnToggleLeftPanel').addEventListener('click', function () {
      settings.hideLeft = !settings.hideLeft; persistSettings(); applyScalesAndPanels();
    });
    $('btnToggleRightPanel').addEventListener('click', function () {
      settings.hideRight = !settings.hideRight; persistSettings(); applyScalesAndPanels();
    });
    $('btnToggleInspection').addEventListener('click', function () {
      settings.inspection = !settings.inspection; persistSettings(); applyScalesAndPanels();
    });
    $('btnToggleSound').addEventListener('click', function () {
      settings.sound = !settings.sound; persistSettings(); applyScalesAndPanels();
    });
    $('btnToggleInputMode').addEventListener('click', function () {
      var order = ['timer', 'dual', 'typing'];
      var next = order[(order.indexOf(settings.inputMode) + 1) % order.length];
      settings.inputMode = next;
      persistSettings();
      applyScalesAndPanels();
    });

    // Settings dialog live updates
    var bindSetting = function (id, key, transform, after) {
      $(id).addEventListener('change', function () {
        settings[key] = transform ? transform($(id)) : $(id).value;
        persistSettings();
        applyScalesAndPanels();
        if (after) after();
      });
    };
    bindSetting('setInputMode', 'inputMode');
    bindSetting('setPrecision', 'precision', function (el) { return Number(el.value); }, function () {
      var last = activeSession().solves.slice(-1)[0] || null;
      showLastSolveOnStage(last, false, null);
      renderAll();
    });
    bindSetting('setHoldDelay', 'holdDelay', function (el) { return Number(el.value); });
    bindSetting('setUpdateMode', 'updateMode');
    bindSetting('setInspection', 'inspection', function (el) { return el.checked; });
    bindSetting('setVoice', 'voice', function (el) { return el.checked; });
    bindSetting('setPhases', 'phases', function (el) { return Number(el.value); });
    bindSetting('setPhaseLabels', 'phaseLabels');
    bindSetting('setMinTime', 'minTime', function (el) { return Number(el.value) || 0; });
    bindSetting('setTheme', 'theme', null, applyTheme);
    bindSetting('setLang', 'lang', null, function () {
      Chrono.i18n.applyDom(settings.lang);
      renderScramble();
    });
    bindSetting('setTimerScale', 'timerScale', function (el) { return Number(el.value); });
    bindSetting('setScrambleScale', 'scrambleScale', function (el) { return Number(el.value); });
    bindSetting('setBgWaves', 'bgWaves', function (el) { return el.checked; });
    bindSetting('setSound', 'sound', function (el) { return el.checked; });
    bindSetting('setPbFx', 'pbFx', function (el) { return el.checked; });
    bindSetting('setHeatmapMetric', 'heatmapMetric', null, function () {
      if (settings.activeTool === 'daily') renderDailyLog();
    });
    $('setGoalSeconds').addEventListener('change', function () {
      var s = Number($('setGoalSeconds').value) || 0;
      activeSession().goalMs = s > 0 ? Math.round(s * 1000) : 0;
      persistData();
      renderAll();
    });
    $('btnResetSettings').addEventListener('click', function () {
      settings = Object.assign({}, Chrono.storage.DEFAULT_SETTINGS);
      persistSettings();
      Chrono.i18n.applyDom(settings.lang);
      applyTheme();
      applyScalesAndPanels();
      openSettingsModal();
    });

    // Session Manager actions
    $('createSessionForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('newSessionName').value.trim();
      if (!name) return;
      var s = {
        id: Chrono.storage.uid('sess'),
        name: name,
        event: $('newSessionEvent').value || '333',
        goalMs: 0,
        createdAt: Math.floor(Date.now() / 1000),
        solves: []
      };
      data.sessions.push(s);
      data.activeSessionId = s.id;
      persistData();
      $('newSessionName').value = '';
      generateNextScramble(true);
      renderSessionManagerList();
      renderAll();
    });
    $('sessionManagerList').addEventListener('click', function (e) {
      var useBtn = e.target.closest('[data-sm-use]');
      if (useBtn) {
        data.activeSessionId = useBtn.getAttribute('data-sm-use');
        persistData(); generateNextScramble(true); renderSessionManagerList(); renderAll(); return;
      }
      var dupBtn = e.target.closest('[data-sm-dup]');
      if (dupBtn) {
        var orig = data.sessions.find(function (s) { return s.id === dupBtn.getAttribute('data-sm-dup'); });
        if (orig) {
          var copy = JSON.parse(JSON.stringify(orig));
          copy.id = Chrono.storage.uid('sess');
          copy.name = orig.name + ' (Copy)';
          data.sessions.push(copy);
          persistData(); renderSessionManagerList(); renderAll();
        }
        return;
      }
      var renBtn = e.target.closest('[data-sm-rename]');
      if (renBtn) {
        var target = data.sessions.find(function (s) { return s.id === renBtn.getAttribute('data-sm-rename'); });
        if (target) {
          var rowEl = renBtn.closest('.sm-row');
          var nameEl = rowEl.querySelector('.sm-name');
          var inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'arch-input arch-input--sm';
          inp.value = target.name;
          nameEl.textContent = '';
          nameEl.appendChild(inp);
          inp.focus();
          inp.select();
          var commit = function () {
            var v = inp.value.trim();
            if (v) target.name = v;
            persistData(); renderSessionManagerList(); renderAll();
          };
          inp.addEventListener('blur', commit);
          inp.addEventListener('keydown', function (ke) {
            if (ke.key === 'Enter') { ke.preventDefault(); inp.blur(); }
            if (ke.key === 'Escape') { ke.preventDefault(); inp.value = target.name; inp.blur(); }
          });
        }
        return;
      }
      var delBtn = e.target.closest('[data-sm-del]');
      if (delBtn && data.sessions.length > 1) {
        var id = delBtn.getAttribute('data-sm-del');
        confirmDialog(t('confirm_delete_session')).then(function (ok) {
          if (!ok) return;
          data.sessions = data.sessions.filter(function (s) { return s.id !== id; });
          if (data.activeSessionId === id) data.activeSessionId = data.sessions[0].id;
          persistData(); renderSessionManagerList(); renderAll();
        });
      }
    });

    // Solve detail modal actions
    var setDetailPenalty = function (p) {
      var sv = activeSession().solves.find(function (s) { return s.id === editingSolveId; });
      if (!sv) return;
      pushUndo('penalty', activeSession().solves);
      sv.penalty = p;
      persistData();
      openSolveDetail(sv.id);
      if (lastDisplayedSolveId === sv.id) showLastSolveOnStage(sv, false, null);
      renderAll();
    };
    $('detailPenOk').addEventListener('click', function () { setDetailPenalty(0); });
    $('detailPenPlus2').addEventListener('click', function () { setDetailPenalty(2000); });
    $('detailPenDnf').addEventListener('click', function () { setDetailPenalty(-1); });
    $('detailCopyScramble').addEventListener('click', function () { copyText($('solveDetailScramble').textContent); });
    $('detailRetryBtn').addEventListener('click', function () {
      var txt = $('solveDetailScramble').textContent;
      if (txt && txt !== '—') {
        scrambleLocked = true;
        setCustomScramble(txt, null);
        $('dlgSolve').close();
      }
    });
    $('solveQuickTags').addEventListener('click', function (e) {
      var chip = e.target.closest('[data-tag]');
      if (!chip) return;
      var tag = chip.getAttribute('data-tag');
      var ta = $('solveDetailComment');
      if (ta.value.indexOf(tag) === -1) {
        ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + tag;
      }
    });
    $('detailSaveRawTime').addEventListener('click', function () {
      var val = parseFloat($('solveDetailRawTime').value);
      if (Number.isNaN(val) || val <= 0) { showToast(t('toast_invalid_time')); return; }
      var sv = activeSession().solves.find(function (s) { return s.id === editingSolveId; });
      if (!sv) return;
      pushUndo('editTime', activeSession().solves);
      sv.rawMs = Math.round(val * 1000);
      persistData();
      $('dlgSolveTitle').textContent = Chrono.stats.formatSolve(sv, settings.precision);
      if (lastDisplayedSolveId === sv.id) showLastSolveOnStage(sv, false, null);
      renderAll();
    });
    $('detailSaveBtn').addEventListener('click', function () {
      var sv = activeSession().solves.find(function (s) { return s.id === editingSolveId; });
      if (sv) {
        sv.comment = $('solveDetailComment').value.trim();
        persistData();
        renderAll();
      }
      $('dlgSolve').close();
    });
    $('detailDeleteBtn').addEventListener('click', function () {
      var sess = activeSession();
      var idx = sess.solves.findIndex(function (s) { return s.id === editingSolveId; });
      if (idx !== -1) {
        pushUndo('delete', sess.solves);
        sess.solves.splice(idx, 1);
        persistData();
        renderAll();
        showToast(t('toast_deleted'));
      }
      $('dlgSolve').close();
    });

    // Stats report copy
    $('btnCopyStatsModal').addEventListener('click', function () {
      if (lastReportText) copyText(lastReportText);
    });

    // Import / Export
    $('btnExportCsTimer').addEventListener('click', function () {
      Chrono.storage.downloadFile('chrono_cstimer_export.txt', Chrono.storage.exportCsTimerJson(data), 'application/json');
    });
    $('btnExportCsv').addEventListener('click', function () {
      Chrono.storage.downloadFile('chrono_' + activeSession().name.replace(/\s+/g, '_') + '.csv', Chrono.storage.exportSessionCsv(activeSession()), 'text/csv');
    });
    $('btnExportNative').addEventListener('click', function () {
      Chrono.storage.downloadFile('chrono_backup.json', Chrono.storage.exportNativeJson(data, settings), 'application/json');
    });
    $('importFileInput').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = Chrono.storage.parseImportJson(String(reader.result || ''));
        if (!parsed) {
          $('ioStatusMsg').textContent = t('toast_import_err');
          $('ioStatusMsg').classList.add('is-error');
          return;
        }
        parsed.sessions.forEach(function (ns) { data.sessions.push(ns); });
        data.activeSessionId = parsed.sessions[0].id;
        persistData();
        generateNextScramble(true);
        renderAll();
        var count = parsed.sessions.reduce(function (a, s) { return a + s.solves.length; }, 0);
        $('ioStatusMsg').textContent = t('toast_imported') + ' (' + parsed.source + ': ' + parsed.sessions.length + ' sessions / ' + count + ' solves)';
        $('ioStatusMsg').classList.remove('is-error');
        showToast(t('toast_imported'));
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    $('btnLoadSampleData').addEventListener('click', generateSampleData);

    // Follow OS theme changes when AUTO
    if (global.matchMedia) {
      global.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (settings.theme === 'auto') applyTheme();
      });
    }
  }

  // ---------- Boot ----------
  function init() {
    Chrono.i18n.applyDom(settings.lang);

    populateEventSelects();
    setupDialogs();
    Chrono.background.init($('bgWavesCanvas'));
    Chrono.visualizer.init3D($('visualizer3D'));

    $('metroBpmSlider').value = String(settings.metroBpm || 120);
    $('metroBpmDisplay').textContent = String(settings.metroBpm || 120);
    $('metroAccentSelect').value = String(settings.metroAccent !== undefined ? settings.metroAccent : 4);
    renderMetroDots(-1);

    applyTheme();
    applyScalesAndPanels();
    generateNextScramble(true);

    var last = activeSession().solves.slice(-1)[0] || null;
    if (last) showLastSolveOnStage(last, false, null);
    else $('timerDisplay').textContent = Chrono.stats.formatMs(0, settings.precision);

    renderAll();
    switchTool(settings.activeTool || 'preview');
    bindEvents();

    // Tauri desktop frameless window controls & header dragging
    if (global.__TAURI__ && global.__TAURI__.core && typeof global.__TAURI__.core.invoke === 'function') {
      var invoke = global.__TAURI__.core.invoke;
      document.body.classList.add('is-desktop');
      var winControls = $('winControls');
      var winSep = $('winSep');
      if (winControls) winControls.hidden = false;
      if (winSep) winSep.hidden = false;
      $('btnWinMin').addEventListener('click', function () { invoke('win_minimize'); });
      $('btnWinMax').addEventListener('click', function () { invoke('win_toggle_maximize'); });
      $('btnWinClose').addEventListener('click', function () { invoke('win_close'); });

      var topBar = document.querySelector('header.top-bar');
      if (topBar) {
        topBar.addEventListener('mousedown', function (e) {
          if (e.button !== 0) return;
          if (e.target && e.target.closest('button, select, input, a, label, .win-controls')) return;
          if (e.detail === 2) {
            invoke('win_toggle_maximize');
          } else {
            invoke('win_start_drag');
          }
        });
      }

      // Game-mode Zen: suppress right-click context menu & standalone Alt menu bar trigger
      document.addEventListener('contextmenu', function (e) {
        if (document.body.classList.contains('is-zen')) e.preventDefault();
      });
      global.addEventListener('keydown', function (e) {
        if (document.body.classList.contains('is-zen') && (e.key === 'Alt' || e.code === 'AltLeft' || e.code === 'AltRight')) {
          e.preventDefault();
        }
      }, true);
    }

    // Sync source-of-truth per-session JSON files when running inside Tauri desktop app
    if (Chrono.storage.bootstrapDesktop) {
      Chrono.storage.bootstrapDesktop().then(function (disk) {
        if (!disk) return;
        var changed = false;
        if (disk.settings) { settings = disk.settings; changed = true; }
        if (disk.data) { data = disk.data; changed = true; }
        if (!changed) return;
        Chrono.i18n.applyDom(settings.lang);
        applyTheme();
        applyScalesAndPanels();
        generateNextScramble(true);
        var lastDisk = activeSession().solves.slice(-1)[0] || null;
        showLastSolveOnStage(lastDisk, false, null);
        renderAll();
        switchTool(settings.activeTool || 'preview');
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
