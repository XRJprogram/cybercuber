/* ============================================================================
 * CHRONO // High-Precision WCA Timer State Machine
 * Supports: Space/Touch, Dual-Pad (L/R Ctrl), Inspection (15s), Multi-Phase
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  // States: 'idle' | 'inspection' | 'holding' | 'ready' | 'running'
  var state = 'idle';
  var startTime = 0;
  var inspStart = 0;
  var inspPenalty = 0;
  var inspWarn8 = false;
  var inspWarn12 = false;
  var inspWarn15 = false;
  var holdTimer = null;
  var rafId = null;
  var ignoreRelease = false;
  var padLeftDown = false;
  var padRightDown = false;
  var phaseSplits = [];
  var lastSplitAt = 0;

  var cfg = {
    inputMode: 'timer',
    holdDelay: 300,
    inspection: false,
    voice: false,
    phases: 1,
    minTime: 100,
    precision: 2,
    updateMode: 'full',
    lang: 'zh'
  };

  var hooks = {
    onStateChange: function () {},
    onTick: function () {},
    onComplete: function () {},
    onSplit: function () {},
    onCancel: function () {},
    onTooShort: function () {},
    onPadChange: function () {}
  };

  function setState(next, extra) {
    state = next;
    hooks.onStateChange(next, extra || {});
  }

  function clearHold() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function stopRaf() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startInspection() {
    inspStart = performance.now();
    inspPenalty = 0;
    inspWarn8 = false;
    inspWarn12 = false;
    inspWarn15 = false;
    setState('inspection');
    stopRaf();
    var loop = function () {
      if (state !== 'inspection' && state !== 'holding' && state !== 'ready') return;
      var elapsed = (performance.now() - inspStart) / 1000;
      if (elapsed >= 8 && !inspWarn8) {
        inspWarn8 = true;
        Chrono.audio.playInspWarn(8);
        if (cfg.voice) Chrono.audio.speak(cfg.lang === 'en' ? 'Eight seconds' : '八秒', cfg.lang);
      }
      if (elapsed >= 12 && !inspWarn12) {
        inspWarn12 = true;
        Chrono.audio.playInspWarn(12);
        if (cfg.voice) Chrono.audio.speak(cfg.lang === 'en' ? 'Twelve seconds' : '十二秒', cfg.lang);
      }
      if (elapsed >= 15 && !inspWarn15) {
        inspWarn15 = true;
        inspPenalty = 2000;
        Chrono.audio.playInspWarn(15);
      }
      if (elapsed >= 17) {
        inspPenalty = -1;
      }
      var remain = Math.max(0, 15 - elapsed);
      hooks.onTick('inspection', remain, elapsed, inspPenalty);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  function beginHold() {
    if (state === 'holding' || state === 'ready') return;
    Chrono.audio.unlock();
    clearHold();
    if (cfg.holdDelay <= 0) {
      setState('ready');
      Chrono.audio.playReady();
    } else {
      setState('holding');
      holdTimer = setTimeout(function () {
        if (state === 'holding') {
          setState('ready');
          Chrono.audio.playReady();
        }
      }, cfg.holdDelay);
    }
  }

  function cancelHoldBack() {
    clearHold();
    if (cfg.inspection && inspStart > 0) {
      setState('inspection');
    } else {
      setState('idle');
    }
  }

  function startSolve() {
    clearHold();
    stopRaf();
    var penalty = cfg.inspection ? inspPenalty : 0;
    inspStart = 0;
    startTime = performance.now();
    lastSplitAt = startTime;
    phaseSplits = [];
    Chrono.audio.playStart();
    setState('running', { penalty: penalty, phaseIdx: 0 });

    var activePen = penalty;
    var loop = function () {
      if (state !== 'running') return;
      var elapsed = performance.now() - startTime;
      hooks.onTick('running', elapsed, activePen);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    // Attach current solve penalty
    currentSolvePenalty = activePen;
  }

  var currentSolvePenalty = 0;

  function recordSplitOrStop() {
    var now = performance.now();
    var total = now - startTime;
    var targetPhases = Math.max(1, Number(cfg.phases) || 1);

    if (targetPhases > 1 && phaseSplits.length < targetPhases - 1) {
      var splitDur = now - lastSplitAt;
      lastSplitAt = now;
      phaseSplits.push(splitDur);
      Chrono.audio.playSplit();
      hooks.onSplit(phaseSplits.slice(), total);
      return;
    }

    stopRaf();
    if (total < (cfg.minTime || 0)) {
      setState('idle');
      ignoreRelease = true;
      hooks.onTooShort();
      return;
    }

    if (targetPhases > 1) {
      phaseSplits.push(now - lastSplitAt);
    }

    var finalPenalty = currentSolvePenalty;
    currentSolvePenalty = 0;
    Chrono.audio.playStop();
    ignoreRelease = true;
    setState('idle');
    hooks.onComplete({
      rawMs: total,
      penalty: finalPenalty,
      phases: phaseSplits.length > 1 ? phaseSplits.slice() : null
    });
  }

  function cancel() {
    clearHold();
    stopRaf();
    inspStart = 0;
    inspPenalty = 0;
    currentSolvePenalty = 0;
    phaseSplits = [];
    ignoreRelease = false;
    padLeftDown = false;
    padRightDown = false;
    hooks.onPadChange(false, false, false);
    if (state !== 'idle') {
      setState('idle');
      hooks.onCancel();
    }
  }

  function pressDown() {
    if (cfg.inputMode === 'typing') return;
    if (state === 'running') {
      recordSplitOrStop();
      return;
    }
    if (state === 'idle') {
      ignoreRelease = false;
      if (cfg.inspection) {
        // First press+release starts inspection (handled on release)
        setState('holding', { armingInspection: true });
        return;
      }
      beginHold();
      return;
    }
    if (state === 'inspection') {
      ignoreRelease = false;
      beginHold();
    }
  }

  function pressUp() {
    if (cfg.inputMode === 'typing') return;
    if (ignoreRelease) {
      ignoreRelease = false;
      return;
    }
    if (state === 'holding') {
      if (cfg.inspection && inspStart === 0) {
        startInspection();
        return;
      }
      cancelHoldBack();
      return;
    }
    if (state === 'ready') {
      startSolve();
    }
  }

  function onDualKeyDown(side) {
    if (side === 'L') padLeftDown = true;
    if (side === 'R') padRightDown = true;
    var both = padLeftDown && padRightDown;
    hooks.onPadChange(padLeftDown, padRightDown, state === 'ready');
    if (state === 'running' && both) {
      recordSplitOrStop();
      return;
    }
    if (both && (state === 'idle' || state === 'inspection')) {
      if (cfg.inspection && inspStart === 0) {
        startInspection();
      } else {
        beginHold();
      }
    }
  }

  function onDualKeyUp(side) {
    if (side === 'L') padLeftDown = false;
    if (side === 'R') padRightDown = false;
    var bothReleased = !padLeftDown && !padRightDown;
    if (ignoreRelease) {
      if (bothReleased) ignoreRelease = false;
      hooks.onPadChange(padLeftDown, padRightDown, false);
      return;
    }
    if (state === 'holding') {
      cancelHoldBack();
    } else if (state === 'ready') {
      startSolve();
    }
    hooks.onPadChange(padLeftDown, padRightDown, state === 'ready');
  }

  Chrono.timer = {
    configure: function (nextCfg) {
      Object.assign(cfg, nextCfg);
    },
    setHooks: function (nextHooks) {
      Object.assign(hooks, nextHooks);
    },
    getState: function () { return state; },
    isActive: function () { return state === 'running' || state === 'holding' || state === 'ready' || state === 'inspection'; },
    pressDown: pressDown,
    pressUp: pressUp,
    onDualKeyDown: onDualKeyDown,
    onDualKeyUp: onDualKeyUp,
    cancel: cancel
  };
})(window);
