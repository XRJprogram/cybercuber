/* ============================================================================
 * CHRONO // Web Audio API Cue Engine, Speech Countdown & Precision Metronome
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  var ctx = null;
  var enabled = true;

  function ensureCtx() {
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, dur, gainVal, type, delay) {
    if (!enabled) return;
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.12, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.08));
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + (dur || 0.08) + 0.02);
  }

  function playReady() {
    tone(880, 0.055, 0.08, 'triangle', 0);
  }

  function playStart() {
    tone(520, 0.04, 0.06, 'sine', 0);
  }

  function playStop() {
    tone(660, 0.05, 0.07, 'triangle', 0);
  }

  function playSplit() {
    tone(740, 0.035, 0.05, 'sine', 0);
  }

  function playInspWarn(level) {
    if (level === 8) {
      tone(640, 0.09, 0.1, 'sine', 0);
    } else if (level === 12) {
      tone(880, 0.08, 0.12, 'triangle', 0);
      tone(880, 0.08, 0.12, 'triangle', 0.12);
    } else if (level === 15) {
      tone(440, 0.16, 0.13, 'sawtooth', 0);
    }
  }

  function playPb() {
    tone(523.25, 0.12, 0.09, 'triangle', 0);
    tone(659.25, 0.14, 0.09, 'triangle', 0.07);
    tone(783.99, 0.18, 0.09, 'triangle', 0.14);
    tone(1046.5, 0.28, 0.08, 'sine', 0.21);
  }

  function speak(text, lang) {
    if (!enabled) return;
    if (!('speechSynthesis' in global)) return;
    try {
      global.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'en' ? 'en-US' : 'zh-CN';
      u.rate = 1.15;
      u.volume = 0.85;
      global.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // ---------- Precision Lookahead Metronome ----------
  var metroRunning = false;
  var metroBpm = 120;
  var metroAccent = 4;
  var metroBeat = 0;
  var metroNextTime = 0;
  var metroTimerId = null;
  var metroOnBeat = null;
  var tapTimes = [];

  function playClick(time, isAccent) {
    var c = ensureCtx();
    if (!c) return;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = isAccent ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isAccent ? 1280 : 860, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(isAccent ? 0.18 : 0.1, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.036);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  function metroScheduler() {
    var c = ensureCtx();
    if (!c || !metroRunning) return;
    while (metroNextTime < c.currentTime + 0.12) {
      var beatIdx = metroBeat;
      var accent = metroAccent > 0 && (beatIdx % metroAccent === 0);
      playClick(metroNextTime, accent);
      if (typeof metroOnBeat === 'function') {
        var delayMs = Math.max(0, (metroNextTime - c.currentTime) * 1000);
        (function (idx, isAcc) {
          setTimeout(function () {
            if (metroRunning) metroOnBeat(idx, isAcc);
          }, delayMs);
        })(beatIdx, accent);
      }
      var spb = 60 / Math.max(30, Math.min(320, metroBpm));
      metroNextTime += spb;
      metroBeat = (metroBeat + 1) % (metroAccent > 0 ? metroAccent : 4);
    }
  }

  function startMetro(onBeat) {
    var c = ensureCtx();
    if (!c) return false;
    metroOnBeat = onBeat || metroOnBeat;
    metroRunning = true;
    metroBeat = 0;
    metroNextTime = c.currentTime + 0.04;
    if (metroTimerId) clearInterval(metroTimerId);
    metroTimerId = setInterval(metroScheduler, 25);
    return true;
  }

  function stopMetro() {
    metroRunning = false;
    if (metroTimerId) {
      clearInterval(metroTimerId);
      metroTimerId = null;
    }
  }

  function tapTempo() {
    var now = performance.now();
    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2000) {
      tapTimes = [];
    }
    tapTimes.push(now);
    if (tapTimes.length > 6) tapTimes.shift();
    if (tapTimes.length < 2) return null;
    var sum = 0;
    for (var i = 1; i < tapTimes.length; i++) {
      sum += tapTimes[i] - tapTimes[i - 1];
    }
    var avg = sum / (tapTimes.length - 1);
    var bpm = Math.round(60000 / avg);
    return Math.max(30, Math.min(320, bpm));
  }

  Chrono.audio = {
    setEnabled: function (v) { enabled = !!v; },
    unlock: ensureCtx,
    playReady: playReady,
    playStart: playStart,
    playStop: playStop,
    playSplit: playSplit,
    playInspWarn: playInspWarn,
    playPb: playPb,
    speak: speak,
    metro: {
      isRunning: function () { return metroRunning; },
      setBpm: function (b) { metroBpm = Math.max(30, Math.min(320, Number(b) || 120)); },
      getBpm: function () { return metroBpm; },
      setAccent: function (a) { metroAccent = Number(a) || 0; metroBeat = 0; },
      getAccent: function () { return metroAccent; },
      start: startMetro,
      stop: stopMetro,
      tap: tapTempo
    }
  };
})(window);
