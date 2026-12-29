/* ============================================================================
 * CHRONO // Storage & csTimer-Compatible Import / Export
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  var KEY_DATA = 'chrono_data_v1';
  var KEY_SETTINGS = 'chrono_settings_v1';

  var DEFAULT_SHORTCUTS = {
    start: 'Space',
    dualLeft: 'ControlLeft',
    dualRight: 'ControlRight',
    nextScramble: 'Alt+KeyN',
    prevScramble: 'Alt+KeyP',
    lockScramble: 'Alt+KeyL',
    plus2: 'Alt+Digit2',
    dnf: 'Alt+KeyD',
    deleteLast: 'Alt+Delete',
    undo: 'Ctrl+KeyZ',
    inspection: 'KeyI',
    metronome: 'KeyM',
    theme: 'KeyT',
    zen: 'KeyF',
    help: 'Shift+Slash'
  };

  var DEFAULT_SETTINGS = {
    inputMode: 'timer',     // 'timer' | 'dual' | 'typing'
    precision: 2,           // 0 | 1 | 2 | 3
    holdDelay: 300,         // ms
    updateMode: 'full',     // 'full' | 'seconds' | 'hidden'
    inspection: false,
    voice: false,
    phases: 1,
    phaseLabels: 'Cross,F2L,OLL,PLL',
    minTime: 100,           // ms anti-accident
    theme: 'paper',         // 'paper' | 'void' | 'auto'
    lang: 'zh',
    timerScale: 1,
    scrambleScale: 1,
    bgWaves: true,
    sound: true,
    pbFx: true,
    activeTool: 'preview',
    hideLeft: false,
    hideRight: false,
    metroBpm: 120,
    metroAccent: 4,
    shortcuts: Object.assign({}, DEFAULT_SHORTCUTS)
  };

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createDefaultData() {
    var s1 = {
      id: 'session_1',
      name: '3x3x3 Main',
      event: '333',
      goalMs: 0,
      createdAt: Math.floor(Date.now() / 1000),
      solves: []
    };
    var s2 = {
      id: 'session_2',
      name: '2x2x2 Speed',
      event: '222',
      goalMs: 0,
      createdAt: Math.floor(Date.now() / 1000),
      solves: []
    };
    var s3 = {
      id: 'session_3',
      name: 'PLL Drill',
      event: 'pll',
      goalMs: 0,
      createdAt: Math.floor(Date.now() / 1000),
      solves: []
    };
    return {
      version: 1,
      activeSessionId: s1.id,
      sessions: [s1, s2, s3]
    };
  }

  function readDesktopJson(slot) {
    try {
      if (global.cybercuberDesktop && typeof global.cybercuberDesktop.readJson === 'function') {
        var val = global.cybercuberDesktop.readJson(slot);
        if (val && typeof val === 'object') return val;
      }
    } catch (_) {}
    return null;
  }

  function writeDesktopJson(slot, obj) {
    try {
      if (global.cybercuberDesktop && typeof global.cybercuberDesktop.writeJson === 'function') {
        global.cybercuberDesktop.writeJson(slot, obj);
      }
    } catch (_) {}
  }

  function loadSettings() {
    var merged = Object.assign({}, DEFAULT_SETTINGS, {
      shortcuts: Object.assign({}, DEFAULT_SHORTCUTS)
    });
    try {
      var parsed = readDesktopJson('settings');
      if (!parsed) {
        var raw = localStorage.getItem(KEY_SETTINGS);
        if (raw) parsed = JSON.parse(raw);
      }
      if (parsed && typeof parsed === 'object') {
        Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
          if (k === 'shortcuts') {
            if (parsed.shortcuts && typeof parsed.shortcuts === 'object') {
              merged.shortcuts = Object.assign({}, DEFAULT_SHORTCUTS, parsed.shortcuts);
            }
          } else if (parsed[k] !== undefined) {
            merged[k] = parsed[k];
          }
        });
        if (merged.theme === 'parchment') merged.theme = 'paper';
      }
    } catch (_) {}
    return merged;
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
    } catch (_) {}
    writeDesktopJson('settings', settings);
  }

  function loadData() {
    try {
      var parsed = readDesktopJson('data');
      if (!parsed) {
        var raw = localStorage.getItem(KEY_DATA);
        if (raw) parsed = JSON.parse(raw);
      }
      if (parsed && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
        return parsed;
      }
    } catch (_) {}
    return createDefaultData();
  }

  function saveData(data) {
    var ok = false;
    try {
      localStorage.setItem(KEY_DATA, JSON.stringify(data));
      ok = true;
    } catch (_) {}
    writeDesktopJson('data', data);
    return ok;
  }

  // Event ID mapping between CHRONO and csTimer
  var TO_CSTIMER_EVENT = {
    '333': '333', '222': '222so', '444': '444wca', '555': '555wca',
    '666': '666wca', '777': '777wca', '333oh': '333oh', '333ni': '333ni',
    '333fm': '333fm', 'pyram': 'pyrso', 'skewb': 'skbso', 'sq1': 'sqrs',
    'clock': 'clkwca', 'minx': 'mgmp', 'pll': 'pll', 'oll': 'oll',
    '2gen': '2gen', 'mu': '2genl', 'ruf': 'r3', 'easyc': 'easyc',
    'lsll': 'll', 'relay24': 'r234w'
  };

  var FROM_CSTIMER_EVENT = {
    '333': '333', '333o': '333', '333oh': '333oh', '333ni': '333ni', '333fm': '333fm',
    '222': '222', '222so': '222', '222o': '222',
    '444': '444', '444wca': '444', '444o': '444',
    '555': '555', '555wca': '555', '555o': '555',
    '666': '666', '666wca': '666', '666o': '666',
    '777': '777', '777wca': '777', '777o': '777',
    'pyrso': 'pyram', 'pyro': 'pyram', 'pyram': 'pyram',
    'skbso': 'skewb', 'skbo': 'skewb', 'skewb': 'skewb',
    'sqrs': 'sq1', 'sqrcsp': 'sq1', 'sq1': 'sq1',
    'clkwca': 'clock', 'clk': 'clock', 'clock': 'clock',
    'mgmp': 'minx', 'mgmo': 'minx', 'minx': 'minx',
    'pll': 'pll', 'oll': 'oll', '2gen': '2gen', 'easyc': 'easyc', 'll': 'lsll',
    'r234w': 'relay24', 'r234': 'relay24'
  };

  // Export to exact csTimer JSON format:
  // { session1: [ [[penalty, ms], scramble, comment, timestamp], ... ], properties: { sessionData: "..." } }
  function exportCsTimerJson(data) {
    var out = {};
    var sessionData = {};
    data.sessions.forEach(function (sess, idx) {
      var num = idx + 1;
      var key = 'session' + num;
      out[key] = sess.solves.map(function (sv) {
        var timeTuple;
        if (sv.phases && sv.phases.length > 1) {
          // csTimer multi-phase stores [penalty, total, cum1, cum2, ...] (Wait: csTimer stores reverse cumulative)
          timeTuple = [sv.penalty || 0, Math.round(sv.rawMs)];
          for (var i = sv.phases.length - 1; i >= 0; i--) {
            timeTuple.push(Math.round(sv.phases[i]));
          }
        } else {
          timeTuple = [sv.penalty || 0, Math.round(sv.rawMs)];
        }
        return [
          timeTuple,
          sv.scramble || '',
          sv.comment || '',
          sv.timestamp || Math.floor(Date.now() / 1000)
        ];
      });
      sessionData[String(num)] = {
        name: sess.name,
        opt: { scrType: TO_CSTIMER_EVENT[sess.event] || '333' },
        rank: num,
        stat: [sess.solves.length, 0, -1],
        date: [sess.createdAt || Math.floor(Date.now() / 1000), Math.floor(Date.now() / 1000)]
      };
    });
    out.properties = {
      sessionData: JSON.stringify(sessionData),
      sessionN: data.sessions.length
    };
    return JSON.stringify(out, null, 2);
  }

  function exportNativeJson(data, settings) {
    return JSON.stringify({
      app: 'CHRONO',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: settings,
      data: data
    }, null, 2);
  }

  function exportSessionCsv(sess) {
    var lines = ['Index,Time,Penalty,RawMs,Scramble,Comment,Timestamp,Date'];
    var esc = function (v) {
      var s = String(v == null ? '' : v);
      if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    sess.solves.forEach(function (sv, idx) {
      var penStr = sv.penalty === -1 ? 'DNF' : (sv.penalty === 2000 ? '+2' : 'OK');
      var eff = Chrono.stats ? Chrono.stats.formatSolve(sv, 3) : (sv.rawMs / 1000).toFixed(3);
      var dt = sv.timestamp ? new Date(sv.timestamp * 1000).toISOString() : '';
      lines.push([
        idx + 1,
        esc(eff),
        penStr,
        Math.round(sv.rawMs),
        esc(sv.scramble),
        esc(sv.comment),
        sv.timestamp || '',
        esc(dt)
      ].join(','));
    });
    return lines.join('\n');
  }

  function parseImportJson(text) {
    var obj;
    try {
      obj = JSON.parse(text);
    } catch (err) {
      return null;
    }
    if (!obj || typeof obj !== 'object') return null;

    // 1. Native CHRONO format
    if (obj.app === 'CHRONO' && obj.data && Array.isArray(obj.data.sessions)) {
      return {
        source: 'CHRONO',
        sessions: obj.data.sessions.map(function (s) {
          return {
            id: s.id || uid('sess'),
            name: String(s.name || 'Imported'),
            event: s.event || '333',
            goalMs: Number(s.goalMs) || 0,
            createdAt: Number(s.createdAt) || Math.floor(Date.now() / 1000),
            solves: Array.isArray(s.solves) ? s.solves : []
          };
        })
      };
    }

    // 2. csTimer export format
    var sessionKeys = Object.keys(obj).filter(function (k) {
      return /^session\d+$/.test(k) && Array.isArray(obj[k]);
    }).sort(function (a, b) {
      return parseInt(a.slice(7), 10) - parseInt(b.slice(7), 10);
    });

    if (sessionKeys.length > 0) {
      var metaMap = {};
      if (obj.properties && obj.properties.sessionData) {
        try {
          metaMap = typeof obj.properties.sessionData === 'string'
            ? JSON.parse(obj.properties.sessionData)
            : obj.properties.sessionData;
        } catch (_) {}
      }

      var imported = sessionKeys.map(function (key) {
        var idxStr = key.slice(7);
        var meta = metaMap[idxStr] || {};
        var rawScr = (meta.opt && meta.opt.scrType) || '333';
        var solves = obj[key].map(function (entry) {
          if (!Array.isArray(entry) || !Array.isArray(entry[0])) return null;
          var tArr = entry[0];
          var penalty = Number(tArr[0]) || 0;
          if (penalty !== -1 && penalty !== 2000) penalty = penalty > 0 ? 2000 : 0;
          var rawMs = Number(tArr[1]) || 0;
          var sv = {
            id: uid('sv'),
            rawMs: Math.max(0, rawMs),
            penalty: penalty,
            scramble: String(entry[1] || ''),
            comment: String(entry[2] || ''),
            timestamp: Number(entry[3]) || Math.floor(Date.now() / 1000)
          };
          if (tArr.length > 2) {
            // csTimer extra elements are reverse cumulative ms
            var cums = tArr.slice(2).reverse().map(Number).filter(function (n) { return isFinite(n) && n >= 0; });
            if (cums.length > 1) {
              var splits = [];
              var prev = 0;
              for (var i = 0; i < cums.length; i++) {
                splits.push(Math.max(0, cums[i] - prev));
                prev = cums[i];
              }
              sv.phases = splits;
            }
          }
          return sv;
        }).filter(Boolean);

        return {
          id: uid('sess'),
          name: String(meta.name || ('Session ' + idxStr)),
          event: FROM_CSTIMER_EVENT[rawScr] || '333',
          goalMs: 0,
          createdAt: Math.floor(Date.now() / 1000),
          solves: solves
        };
      }).filter(function (s) {
        return s.solves.length > 0 || sessionKeys.length === 1;
      });

      if (imported.length > 0) {
        return { source: 'csTimer', sessions: imported };
      }
    }

    return null;
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  Chrono.storage = {
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_SHORTCUTS: DEFAULT_SHORTCUTS,
    uid: uid,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    loadData: loadData,
    saveData: saveData,
    exportCsTimerJson: exportCsTimerJson,
    exportNativeJson: exportNativeJson,
    exportSessionCsv: exportSessionCsv,
    parseImportJson: parseImportJson,
    downloadFile: downloadFile
  };
})(window);
