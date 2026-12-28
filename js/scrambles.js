/* ============================================================================
 * CHRONO // Scramble Engine & Algorithm Library (WCA + Subsets + PLL/OLL)
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  var EVENTS = [
    { id: '333', label: '3x3x3', group: 'WCA' },
    { id: '222', label: '2x2x2', group: 'WCA' },
    { id: '444', label: '4x4x4', group: 'WCA' },
    { id: '555', label: '5x5x5', group: 'WCA' },
    { id: '666', label: '6x6x6', group: 'WCA' },
    { id: '777', label: '7x7x7', group: 'WCA' },
    { id: '333oh', label: '3x3x3 OH', group: 'WCA' },
    { id: '333ni', label: '3x3x3 BLD', group: 'WCA' },
    { id: '333fm', label: '3x3x3 FMC', group: 'WCA' },
    { id: 'pyram', label: 'Pyraminx', group: 'WCA' },
    { id: 'skewb', label: 'Skewb', group: 'WCA' },
    { id: 'sq1', label: 'Square-1', group: 'WCA' },
    { id: 'clock', label: 'Clock', group: 'WCA' },
    { id: 'minx', label: 'Megaminx', group: 'WCA' },
    { id: 'pll', label: 'PLL Trainer', group: 'TRAIN' },
    { id: 'oll', label: 'OLL Trainer', group: 'TRAIN' },
    { id: '2gen', label: '3x3 2-Gen (R,U)', group: 'SUBSET' },
    { id: 'mu', label: '3x3 MU (M,U)', group: 'SUBSET' },
    { id: 'ruf', label: '3x3 RUF', group: 'SUBSET' },
    { id: 'easyc', label: '3x3 Easy Cross', group: 'SUBSET' },
    { id: 'lsll', label: '3x3 LSLL', group: 'SUBSET' },
    { id: 'relay24', label: 'Relay 2x2-4x4', group: 'OTHER' }
  ];

  // All 21 PLL algorithms (standard speedcubing solutions)
  var PLL_CASES = [
    { id: 'Ua', name: 'Ua Perm', cat: 'EPLL', alg: "R U' R U R U R U' R' U' R2" },
    { id: 'Ub', name: 'Ub Perm', cat: 'EPLL', alg: "R2 U R U R' U' R' U' R' U R'" },
    { id: 'H',  name: 'H Perm',  cat: 'EPLL', alg: "M2 U M2 U2 M2 U M2" },
    { id: 'Z',  name: 'Z Perm',  cat: 'EPLL', alg: "M' U M2 U M2 U M' U2 M2" },
    { id: 'Aa', name: 'Aa Perm', cat: 'CPLL', alg: "x R' U R' D2 R U' R' D2 R2 x'" },
    { id: 'Ab', name: 'Ab Perm', cat: 'CPLL', alg: "x R2 D2 R U R' D2 R U' R x'" },
    { id: 'E',  name: 'E Perm',  cat: 'CPLL', alg: "x' R U' R' D R U R' D' R U R' D R U' R' D' x" },
    { id: 'T',  name: 'T Perm',  cat: 'ADJ',  alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
    { id: 'F',  name: 'F Perm',  cat: 'ADJ',  alg: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R" },
    { id: 'Ja', name: 'Ja Perm', cat: 'ADJ',  alg: "x R2 F R F' R U2 r' U r U2 x'" },
    { id: 'Jb', name: 'Jb Perm', cat: 'ADJ',  alg: "R U R' F' R U R' U' R' F R2 U' R' U'" },
    { id: 'Ra', name: 'Ra Perm', cat: 'ADJ',  alg: "R U' R' U' R U R D R' U' R D' R' U2 R'" },
    { id: 'Rb', name: 'Rb Perm', cat: 'ADJ',  alg: "R' U2 R U2 R' F R U R' U' R' F' R2" },
    { id: 'Ga', name: 'Ga Perm', cat: 'G',    alg: "R2 U R' U R' U' R U' R2 U' D R' U R D'" },
    { id: 'Gb', name: 'Gb Perm', cat: 'G',    alg: "R' U' R U D' R2 U R' U R U' R U' R2 D" },
    { id: 'Gc', name: 'Gc Perm', cat: 'G',    alg: "R2 U' R U' R U R' U R2 U D' R U' R' D" },
    { id: 'Gd', name: 'Gd Perm', cat: 'G',    alg: "R U R' U' D R2 U' R U' R' U R' U R2 D'" },
    { id: 'V',  name: 'V Perm',  cat: 'DIAG', alg: "R' U R' U' y R' F' R2 U' R' U R' F R F y'" },
    { id: 'Y',  name: 'Y Perm',  cat: 'DIAG', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
    { id: 'Na', name: 'Na Perm', cat: 'DIAG', alg: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'" },
    { id: 'Nb', name: 'Nb Perm', cat: 'DIAG', alg: "R' U R U' R' F' U' F R U R' F R' F' R U' R" }
  ];

  // Key OLL cases (complete 2-Look + essential high-frequency cases)
  var OLL_CASES = [
    { id: 'O21', name: 'H (OCLL)',      cat: 'CROSS', alg: "R U R' U R U' R' U R U2 R'" },
    { id: 'O22', name: 'Pi (OCLL)',     cat: 'CROSS', alg: "R U2 R2 U' R2 U' R2 U2 R" },
    { id: 'O23', name: 'Headlights',    cat: 'CROSS', alg: "R2 D' R U2 R' D R U2 R" },
    { id: 'O24', name: 'T (OCLL)',      cat: 'CROSS', alg: "r U R' U' r' F R F'" },
    { id: 'O25', name: 'Bowtie',        cat: 'CROSS', alg: "F' r U R' U' r' F R" },
    { id: 'O26', name: 'Antisune',      cat: 'CROSS', alg: "R U2 R' U' R U' R'" },
    { id: 'O27', name: 'Sune',          cat: 'CROSS', alg: "R U R' U R U2 R'" },
    { id: 'O01', name: 'Runway (Dot)',  cat: 'DOT',   alg: "R U2 R2 F R F' U2 R' F R F'" },
    { id: 'O02', name: 'Zamboni (Dot)', cat: 'DOT',   alg: "F R U R' U' F' f R U R' U' f'" },
    { id: 'O28', name: 'Stealth',       cat: 'EDGE',  alg: "r U R' U' r' R U R U' R'" },
    { id: 'O31', name: 'Couch',         cat: 'P',     alg: "R' U' F U R U' R' F' R" },
    { id: 'O32', name: 'Anti-Couch',    cat: 'P',     alg: "L U F' U' L' U L F L'" },
    { id: 'O33', name: 'T-Shape Key',   cat: 'T',     alg: "R U R' U' R' F R F'" },
    { id: 'O37', name: 'Mounted Fish',  cat: 'FISH',  alg: "F R' F' R U R U' R'" },
    { id: 'O38', name: 'Wario',         cat: 'W',     alg: "R U R' U R U' R' U' R' F R F'" },
    { id: 'O43', name: 'Anti-P',        cat: 'P',     alg: "F' U' L' U L F" },
    { id: 'O44', name: 'P-Shape',       cat: 'P',     alg: "F U R U' R' F'" },
    { id: 'O45', name: 'Suit Up (T)',   cat: 'T',     alg: "F R U R' U' F'" },
    { id: 'O51', name: 'Ant (I-Shape)', cat: 'BAR',   alg: "f R U R' U' R U R' U' f'" },
    { id: 'O57', name: 'Mummy (H-Edg)', cat: 'EDGE',  alg: "R U R' U' M' U R U' r'" },
    { id: 'O07', name: 'Wide Sune',     cat: 'LIGHT', alg: "r U R' U R U2 r'" },
    { id: 'O08', name: 'Left W.Sune',   cat: 'LIGHT', alg: "l' U' L U' L' U2 l" },
    { id: 'O09', name: 'Kite',          cat: 'FISH',  alg: "R U R' U' R' F R2 U R' U' F'" },
    { id: 'O10', name: 'Anti-Kite',     cat: 'FISH',  alg: "R U R' U R' F R F' R U2 R'" }
  ];

  function randInt(n) {
    return Math.floor(Math.random() * n);
  }

  function pick(arr) {
    return arr[randInt(arr.length)];
  }

  function genAxisScramble(moves, axes, mods, len) {
    var out = [];
    var prevAxis = -1;
    var prev2Axis = -1;
    var prevFace = '';
    for (var i = 0; i < len; i++) {
      var face, axis, guard = 0;
      do {
        var idx = randInt(moves.length);
        face = moves[idx];
        axis = axes[idx];
        guard++;
      } while (
        guard < 60 && (
          face === prevFace ||
          (axis === prevAxis && axis === prev2Axis)
        )
      );
      prev2Axis = prevAxis;
      prevAxis = axis;
      prevFace = face;
      out.push(face + pick(mods));
    }
    return out.join(' ');
  }

  function invertMove(m) {
    if (!m) return '';
    if (m.endsWith('2')) return m;
    if (m.endsWith("'")) return m.slice(0, -1);
    return m + "'";
  }

  function invertAlg(alg) {
    var tokens = alg.trim().split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = tokens.length - 1; i >= 0; i--) {
      out.push(invertMove(tokens[i]));
    }
    return out.join(' ');
  }

  function stripRotationsForSetup(alg) {
    // Keep x/y/z rotations so inverse remains geometrically accurate for 3x3 simulator
    return invertAlg(alg);
  }

  function gen333(len) {
    var moves = ['U', 'D', 'R', 'L', 'F', 'B'];
    var axes = [0, 0, 1, 1, 2, 2];
    var mods = ['', "'", '2'];
    return genAxisScramble(moves, axes, mods, len || 20);
  }

  function gen222() {
    var moves = ['U', 'R', 'F'];
    var axes = [0, 1, 2];
    var mods = ['', "'", '2'];
    return genAxisScramble(moves, axes, mods, 10);
  }

  function gen444() {
    var moves = ['U', 'D', 'R', 'L', 'F', 'B', 'Uw', 'Rw', 'Fw'];
    var axes = [0, 0, 1, 1, 2, 2, 0, 1, 2];
    var mods = ['', "'", '2'];
    return genAxisScramble(moves, axes, mods, 42);
  }

  function gen555() {
    var moves = ['U', 'D', 'R', 'L', 'F', 'B', 'Uw', 'Dw', 'Rw', 'Lw', 'Fw', 'Bw'];
    var axes = [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2];
    var mods = ['', "'", '2'];
    return genAxisScramble(moves, axes, mods, 60);
  }

  function gen666() {
    var moves = ['U', 'D', 'R', 'L', 'F', 'B', 'Uw', 'Dw', 'Rw', 'Lw', 'Fw', 'Bw', '3Uw', '3Rw', '3Fw'];
    var axes = [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2, 0, 1, 2];
    var mods = ['', "'", '2'];
    return genAxisScramble(moves, axes, mods, 80);
  }

  function gen777() {
    var moves = ['U', 'D', 'R', 'L', 'F', 'B', 'Uw', 'Dw', 'Rw', 'Lw', 'Fw', 'Bw', '3Uw', '3Dw', '3Rw', '3Lw', '3Fw', '3Bw'];
    var axes = [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2];
    var mods = ['', "'", '2'];
    return genAxisScramble(moves, axes, mods, 100);
  }

  function genPyraminx() {
    var moves = ['U', 'L', 'R', 'B'];
    var out = [];
    var prev = '';
    for (var i = 0; i < 11; i++) {
      var m;
      do { m = pick(moves); } while (m === prev);
      prev = m;
      out.push(m + (randInt(2) === 0 ? '' : "'"));
    }
    var tips = ['u', 'l', 'r', 'b'];
    tips.forEach(function (tip) {
      var r = randInt(3);
      if (r === 1) out.push(tip);
      else if (r === 2) out.push(tip + "'");
    });
    return out.join(' ');
  }

  function genSkewb() {
    var moves = ['U', 'R', 'L', 'B'];
    var out = [];
    var prev = '';
    for (var i = 0; i < 10; i++) {
      var m;
      do { m = pick(moves); } while (m === prev);
      prev = m;
      out.push(m + (randInt(2) === 0 ? '' : "'"));
    }
    return out.join(' ');
  }

  function genMegaminx() {
    var lines = [];
    for (var r = 0; r < 7; r++) {
      var row = [];
      for (var c = 0; c < 10; c++) {
        var face = c % 2 === 0 ? 'R' : 'D';
        row.push(face + (randInt(2) === 0 ? '++' : '--'));
      }
      row.push(randInt(2) === 0 ? 'U' : "U'");
      lines.push(row.join(' '));
    }
    return lines.join('\n');
  }

  function genClock() {
    var dials = ['UR', 'DR', 'DL', 'UL', 'U', 'R', 'D', 'L', 'ALL'];
    var backDials = ['U', 'R', 'D', 'L', 'ALL'];
    var fmt = function (name) {
      var n = randInt(12) - 5; // -5..6
      var abs = Math.abs(n);
      var dir = n >= 0 ? '+' : '-';
      return name + abs + dir;
    };
    var parts = dials.map(fmt);
    parts.push('y2');
    backDials.forEach(function (d) { parts.push(fmt(d)); });
    return parts.join(' ');
  }

  // Real legal Square-1 slice scramble using corner(2)/edge(1) seam validation
  function genSquare1() {
    // 12-unit layers represented by piece lengths: 1=edge, 2=corner
    // Starting solved: alternating C,E,C,E... = [2,1,2,1,2,1,2,1]
    var top = [2, 1, 2, 1, 2, 1, 2, 1];
    var bot = [2, 1, 2, 1, 2, 1, 2, 1];

    function expand(arr) {
      var s = [];
      arr.forEach(function (p) {
        if (p === 2) { s.push(1); s.push(0); } // 1 marks piece start boundary
        else s.push(1);
      });
      return s; // length 12; cut allowed between index i-1 and i if s[i]===1
    }

    function rotateUnits(arr, k) {
      // rotate by k units (k in -5..6)
      var exp = expand(arr);
      var shift = ((-k) % 12 + 12) % 12;
      if (exp[shift] !== 1) return null; // cut slices a corner
      var res = [];
      var cur = 0;
      for (var i = 0; i < 12; i++) {
        var val = exp[(shift + i) % 12];
        if (i > 0 && val === 1) { res.push(cur); cur = 0; }
        cur++;
      }
      res.push(cur);
      return res;
    }

    function canSlice(layer) {
      var exp = expand(layer);
      return exp[0] === 1 && exp[6] === 1;
    }

    function splitHalf(layer) {
      var a = [], b = [], sum = 0;
      for (var i = 0; i < layer.length; i++) {
        if (sum < 6) a.push(layer[i]);
        else b.push(layer[i]);
        sum += layer[i];
      }
      return [a, b];
    }

    var seq = [];
    var len = 12;
    for (var step = 0; step < len; step++) {
      var validMoves = [];
      for (var u = -5; u <= 6; u++) {
        var nt = rotateUnits(top, u);
        if (!nt || !canSlice(nt)) continue;
        for (var d = -5; d <= 6; d++) {
          if (u === 0 && d === 0 && step > 0) continue;
          var nb = rotateUnits(bot, d);
          if (!nb || !canSlice(nb)) continue;
          validMoves.push([u, d, nt, nb]);
        }
      }
      if (validMoves.length === 0) break;
      var chosen = pick(validMoves);
      seq.push('(' + chosen[0] + ',' + chosen[1] + ')');
      top = chosen[2];
      bot = chosen[3];
      // perform '/' slice: swap right half of top and bottom
      var th = splitHalf(top);
      var bh = splitHalf(bot);
      top = th[0].concat(bh[1]);
      bot = bh[0].concat(th[1]);
    }
    return seq.join(' / ') + (randInt(2) === 0 ? ' /' : '');
  }

  function genEasyCross() {
    // 6-8 balanced moves focused on gentle cube disruption + cross-friendly ending
    var moves = ['U', 'R', 'L', 'F', 'B', 'D'];
    var axes = [0, 1, 1, 2, 2, 0];
    return genAxisScramble(moves, axes, ['', "'", '2'], 9) + " R U R' U' F' U F";
  }

  function genLSLL() {
    var setup = genAxisScramble(['U', 'R', 'F'], [0, 1, 2], ['', "'", '2'], 8);
    var pll = pick(PLL_CASES);
    var auf = pick(['', ' U', " U'", ' U2']);
    return setup + ' ' + stripRotationsForSetup(pll.alg) + auf;
  }

  function genCaseScramble(setName, caseId) {
    var list = setName === 'oll' ? OLL_CASES : PLL_CASES;
    var item = caseId
      ? list.find(function (c) { return c.id === caseId; })
      : pick(list);
    if (!item) item = pick(list);
    var preAuf = pick(['', 'U ', "U' ", 'U2 ']);
    var postAuf = pick(['', ' U', " U'", ' U2']);
    return {
      text: (preAuf + stripRotationsForSetup(item.alg) + postAuf).trim(),
      caseMeta: { set: setName.toUpperCase(), id: item.id, name: item.name, alg: item.alg }
    };
  }

  function generate(eventId) {
    switch (eventId) {
      case '222': return { text: gen222(), event: eventId };
      case '333': return { text: gen333(20), event: eventId };
      case '333oh': return { text: gen333(20), event: eventId };
      case '333ni': {
        var base = gen333(20);
        var ori = pick(['', ' Rw', ' Rw2', " Rw'", ' Fw', " Fw'"]);
        var ori2 = pick(['', ' Uw', ' Uw2', " Uw'"]);
        return { text: (base + ori + ori2).trim(), event: eventId };
      }
      case '333fm':
        return { text: "R' U' F " + gen333(18) + " R' U' F", event: eventId };
      case '444': return { text: gen444(), event: eventId };
      case '555': return { text: gen555(), event: eventId };
      case '666': return { text: gen666(), event: eventId };
      case '777': return { text: gen777(), event: eventId };
      case 'pyram': return { text: genPyraminx(), event: eventId };
      case 'skewb': return { text: genSkewb(), event: eventId };
      case 'sq1': return { text: genSquare1(), event: eventId };
      case 'clock': return { text: genClock(), event: eventId };
      case 'minx': return { text: genMegaminx(), event: eventId };
      case 'pll': {
        var p = genCaseScramble('pll');
        return { text: p.text, event: eventId, caseMeta: p.caseMeta };
      }
      case 'oll': {
        var o = genCaseScramble('oll');
        return { text: o.text, event: eventId, caseMeta: o.caseMeta };
      }
      case '2gen':
        return { text: genAxisScramble(['R', 'U'], [0, 1], ['', "'", '2'], 22), event: eventId };
      case 'mu':
        return { text: genAxisScramble(['M', 'U'], [0, 1], ['', "'", '2'], 22), event: eventId };
      case 'ruf':
        return { text: genAxisScramble(['R', 'U', 'F'], [0, 1, 2], ['', "'", '2'], 20), event: eventId };
      case 'easyc':
        return { text: genEasyCross(), event: eventId };
      case 'lsll':
        return { text: genLSLL(), event: eventId };
      case 'relay24':
        return {
          text: '2) ' + gen222() + '\n3) ' + gen333(20) + '\n4) ' + gen444(),
          event: eventId
        };
      default:
        return { text: gen333(20), event: '333' };
    }
  }

  function countMoves(text) {
    if (!text) return 0;
    return text.replace(/^[234]\)\s*/gm, '').trim().split(/\s+/).filter(function (tok) {
      return tok && tok !== '/' && tok !== 'y2';
    }).length;
  }

  function getEventLabel(id) {
    var f = EVENTS.find(function (e) { return e.id === id; });
    return f ? f.label : id;
  }

  Chrono.scrambles = {
    EVENTS: EVENTS,
    PLL_CASES: PLL_CASES,
    OLL_CASES: OLL_CASES,
    generate: generate,
    genCaseScramble: genCaseScramble,
    invertAlg: invertAlg,
    countMoves: countMoves,
    getEventLabel: getEventLabel
  };
})(window);
