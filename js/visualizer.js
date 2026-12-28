/* ============================================================================
 * CHRONO / cybercuber // Real Puzzle Simulators + 2D SVG Nets + Full 3D Views
 * Supports: 2x2-7x7, OH/BLD/FMC/PLL/OLL/Subsets, Pyraminx, Skewb, Square-1,
 *           Clock, Megaminx (all 3D views translucent borderless on #000000)
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  // Face indices: 0=U, 1=L, 2=F, 3=R, 4=B, 5=D
  var COLORS = ['#ffffff', '#f97316', '#16a34a', '#dc2626', '#2563eb', '#facc15'];
  var FACE_BORDER = '#07152b';

  // Megaminx 12-face standard palette
  var MINX_COLORS = [
    '#ffffff', '#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#facc15',
    '#64748b', '#93c5fd', '#fb923c', '#86efac', '#f472b6', '#fde68a'
  ];

  // =========================================================================
  // 1. NxN Cube State Simulator (2x2 - 7x7 + wide + slice + rotations)
  // =========================================================================
  function makeCube(n) {
    var faces = [];
    for (var f = 0; f < 6; f++) {
      var grid = [];
      for (var r = 0; r < n; r++) {
        var row = [];
        for (var c = 0; c < n; c++) row.push(f);
        grid.push(row);
      }
      faces.push(grid);
    }
    return { n: n, faces: faces };
  }

  function rotateFaceCW(grid, n) {
    var out = [];
    for (var r = 0; r < n; r++) {
      var row = [];
      for (var c = 0; c < n; c++) row.push(grid[n - 1 - c][r]);
      out.push(row);
    }
    return out;
  }

  function rotateFaceCCW(grid, n) {
    return rotateFaceCW(rotateFaceCW(rotateFaceCW(grid, n), n), n);
  }

  function turnSlice(cube, face, depth) {
    var n = cube.n, f = cube.faces, i, tmp;
    if (face === 'U') {
      var r = depth;
      tmp = f[2][r].slice();
      f[2][r] = f[3][r].slice();
      f[3][r] = f[4][r].slice();
      f[4][r] = f[1][r].slice();
      f[1][r] = tmp;
    } else if (face === 'D') {
      var rd = n - 1 - depth;
      tmp = f[2][rd].slice();
      f[2][rd] = f[1][rd].slice();
      f[1][rd] = f[4][rd].slice();
      f[4][rd] = f[3][rd].slice();
      f[3][rd] = tmp;
    } else if (face === 'R') {
      var c = n - 1 - depth, bc = depth;
      for (i = 0; i < n; i++) {
        tmp = f[0][i][c];
        f[0][i][c] = f[2][i][c];
        f[2][i][c] = f[5][i][c];
        f[5][i][c] = f[4][n - 1 - i][bc];
        f[4][n - 1 - i][bc] = tmp;
      }
    } else if (face === 'L') {
      var cl = depth, bcl = n - 1 - depth;
      for (i = 0; i < n; i++) {
        tmp = f[0][i][cl];
        f[0][i][cl] = f[4][n - 1 - i][bcl];
        f[4][n - 1 - i][bcl] = f[5][i][cl];
        f[5][i][cl] = f[2][i][cl];
        f[2][i][cl] = tmp;
      }
    } else if (face === 'F') {
      for (i = 0; i < n; i++) {
        tmp = f[0][n - 1 - depth][i];
        f[0][n - 1 - depth][i] = f[1][n - 1 - i][n - 1 - depth];
        f[1][n - 1 - i][n - 1 - depth] = f[5][depth][n - 1 - i];
        f[5][depth][n - 1 - i] = f[3][i][depth];
        f[3][i][depth] = tmp;
      }
    } else if (face === 'B') {
      for (i = 0; i < n; i++) {
        tmp = f[0][depth][n - 1 - i];
        f[0][depth][n - 1 - i] = f[3][n - 1 - i][n - 1 - depth];
        f[3][n - 1 - i][n - 1 - depth] = f[5][n - 1 - depth][i];
        f[5][n - 1 - depth][i] = f[1][i][depth];
        f[1][i][depth] = tmp;
      }
    }
  }

  function applySingleCW(cube, base, layers) {
    var n = cube.n;
    if (base === 'x') {
      for (var dx = 0; dx < n; dx++) turnSlice(cube, 'R', dx);
      cube.faces[3] = rotateFaceCW(cube.faces[3], n);
      cube.faces[1] = rotateFaceCCW(cube.faces[1], n);
      return;
    }
    if (base === 'y') {
      for (var dy = 0; dy < n; dy++) turnSlice(cube, 'U', dy);
      cube.faces[0] = rotateFaceCW(cube.faces[0], n);
      cube.faces[5] = rotateFaceCCW(cube.faces[5], n);
      return;
    }
    if (base === 'z') {
      for (var dz = 0; dz < n; dz++) turnSlice(cube, 'F', dz);
      cube.faces[2] = rotateFaceCW(cube.faces[2], n);
      cube.faces[4] = rotateFaceCCW(cube.faces[4], n);
      return;
    }
    if (base === 'M') { if (n >= 3) turnSlice(cube, 'L', Math.floor(n / 2)); return; }
    if (base === 'E') { if (n >= 3) turnSlice(cube, 'D', Math.floor(n / 2)); return; }
    if (base === 'S') { if (n >= 3) turnSlice(cube, 'F', Math.floor(n / 2)); return; }
    var faceIdx = { U: 0, L: 1, F: 2, R: 3, B: 4, D: 5 }[base];
    if (faceIdx === undefined) return;
    var depthCount = Math.min(n - 1, layers || 1);
    for (var d = 0; d < depthCount; d++) turnSlice(cube, base, d);
    cube.faces[faceIdx] = rotateFaceCW(cube.faces[faceIdx], n);
  }

  function applyMove(cube, token) {
    if (!token) return;
    var m = token.match(/^(\d*)([URFDLBEMSxyz])(w?)(['2]?)$/);
    if (!m) {
      var ml = token.match(/^([urfdlb])(['2]?)$/);
      if (!ml) return;
      var up = ml[1].toUpperCase();
      var repsL = ml[2] === '2' ? 2 : (ml[2] === "'" ? 3 : 1);
      for (var k = 0; k < repsL; k++) applySingleCW(cube, up, 2);
      return;
    }
    var widthNum = m[1] ? parseInt(m[1], 10) : 0;
    var base = m[2];
    var wide = m[3] === 'w';
    var mod = m[4];
    var layers = wide ? (widthNum > 0 ? widthNum : 2) : 1;
    var reps = mod === '2' ? 2 : (mod === "'" ? 3 : 1);
    for (var i = 0; i < reps; i++) applySingleCW(cube, base, layers);
  }

  function simulateNxN(n, scramble) {
    var cube = makeCube(n);
    String(scramble || '').trim().split(/\s+/).filter(Boolean).forEach(function (tok) {
      applyMove(cube, tok);
    });
    return cube;
  }

  // =========================================================================
  // 2. Non-NxN Simulators (Square-1, Clock, Pyraminx, Skewb, Megaminx)
  // =========================================================================
  function simulateSquare1(scramble) {
    var top = [
      { c: '#ffffff', s: 2, side: '#2563eb' }, { c: '#ffffff', s: 1, side: '#2563eb' },
      { c: '#ffffff', s: 2, side: '#dc2626' }, { c: '#ffffff', s: 1, side: '#dc2626' },
      { c: '#ffffff', s: 2, side: '#16a34a' }, { c: '#ffffff', s: 1, side: '#16a34a' },
      { c: '#ffffff', s: 2, side: '#f97316' }, { c: '#ffffff', s: 1, side: '#f97316' }
    ];
    var bot = [
      { c: '#facc15', s: 2, side: '#16a34a' }, { c: '#facc15', s: 1, side: '#16a34a' },
      { c: '#facc15', s: 2, side: '#dc2626' }, { c: '#facc15', s: 1, side: '#dc2626' },
      { c: '#facc15', s: 2, side: '#2563eb' }, { c: '#facc15', s: 1, side: '#2563eb' },
      { c: '#facc15', s: 2, side: '#f97316' }, { c: '#facc15', s: 1, side: '#f97316' }
    ];
    var eqFlipped = false;

    function rot(arr, k) {
      var unitMarks = [];
      arr.forEach(function (p) { unitMarks.push(p); if (p.s === 2) unitMarks.push(null); });
      var shift = ((-k) % 12 + 12) % 12;
      if (unitMarks[shift] === null) return arr;
      var out = [];
      for (var i = 0; i < 12; i++) {
        var el = unitMarks[(shift + i) % 12];
        if (el) out.push(el);
      }
      return out;
    }
    function split(arr) {
      var a = [], b = [], sum = 0;
      arr.forEach(function (p) { if (sum < 6) a.push(p); else b.push(p); sum += p.s; });
      return [a, b];
    }

    var tokens = String(scramble || '').split('/');
    tokens.forEach(function (part, idx) {
      var m = part.match(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/);
      if (m) {
        top = rot(top, parseInt(m[1], 10));
        bot = rot(bot, parseInt(m[2], 10));
      }
      if (idx < tokens.length - 1) {
        var th = split(top), bh = split(bot);
        top = th[0].concat(bh[1]);
        bot = bh[0].concat(th[1]);
        eqFlipped = !eqFlipped;
      }
    });
    return { top: top, bot: bot, eqFlipped: eqFlipped };
  }

  function simulateClock(scramble) {
    var front = [0,0,0, 0,0,0, 0,0,0];
    var back  = [0,0,0, 0,0,0, 0,0,0];
    var side = front;
    var MAP = {
      UR: [1,2,4,5], DR: [4,5,7,8], DL: [3,4,6,7], UL: [0,1,3,4],
      U: [0,1,2,3,4,5], R: [1,2,4,5,7,8], D: [3,4,5,6,7,8], L: [0,1,3,4,6,7],
      ALL: [0,1,2,3,4,5,6,7,8]
    };
    var BACK_CORNER = { UR: 0, UL: 2, DR: 6, DL: 8 };
    String(scramble || '').trim().split(/\s+/).forEach(function (tok) {
      if (tok === 'y2') { side = back; return; }
      var m = tok.match(/^([A-Z]+)(\d+)([+-])$/);
      if (!m) return;
      var k = m[1], val = parseInt(m[2], 10) * (m[3] === '-' ? -1 : 1);
      var idxs = MAP[k];
      if (!idxs) return;
      idxs.forEach(function (i) { side[i] = (side[i] + val + 120) % 12; });
      var other = side === front ? back : front;
      if (BACK_CORNER[k] !== undefined) other[BACK_CORNER[k]] = (other[BACK_CORNER[k]] - val + 120) % 12;
    });
    return { front: front, back: back };
  }

  function simulatePyraminx(scramble) {
    // 0: Front (Green), 1: Right (Red), 2: Left (Blue), 3: Down (Yellow)
    var fColors = ['#16a34a', '#dc2626', '#2563eb', '#facc15'];
    var faces = fColors.map(function (col) { return Array(9).fill(col); });
    function swapPair(a, ai, b, bi) {
      var tmp = faces[a][ai]; faces[a][ai] = faces[b][bi]; faces[b][bi] = tmp;
    }
    String(scramble || '').trim().split(/\s+/).forEach(function (tok) {
      var base = tok.replace("'", '');
      var reps = tok.endsWith("'") ? 2 : 1;
      for (var r = 0; r < reps; r++) {
        if (base === 'u') { swapPair(0,0,1,0); swapPair(0,0,2,0); }
        else if (base === 'r') { swapPair(0,8,3,4); swapPair(0,8,1,4); }
        else if (base === 'l') { swapPair(0,4,2,8); swapPair(0,4,3,0); }
        else if (base === 'b') { swapPair(1,8,2,4); swapPair(1,8,3,8); }
        else if (base === 'U') { swapPair(0,0,1,0); swapPair(0,0,2,0); swapPair(0,1,1,1); swapPair(0,1,2,1); swapPair(0,2,1,2); swapPair(0,2,2,2); swapPair(0,3,1,3); swapPair(0,3,2,3); }
        else if (base === 'R') { swapPair(0,8,3,4); swapPair(0,8,1,4); swapPair(0,7,3,5); swapPair(0,7,1,5); swapPair(0,6,3,6); swapPair(0,6,1,6); swapPair(0,3,3,2); swapPair(0,3,1,2); }
        else if (base === 'L') { swapPair(0,4,2,8); swapPair(0,4,3,0); swapPair(0,5,2,7); swapPair(0,5,3,1); swapPair(0,6,2,6); swapPair(0,6,3,2); swapPair(0,1,2,3); swapPair(0,1,3,3); }
        else if (base === 'B') { swapPair(1,8,2,4); swapPair(1,8,3,8); swapPair(1,7,2,5); swapPair(1,7,3,7); swapPair(1,6,2,6); swapPair(1,6,3,6); swapPair(1,3,2,1); swapPair(1,3,3,5); }
      }
    });
    return faces;
  }

  function simulateSkewb(scramble) {
    // 0:U, 1:L, 2:F, 3:R, 4:B, 5:D -> [center, TL, TR, BR, BL]
    var base = ['#ffffff', '#f97316', '#16a34a', '#dc2626', '#2563eb', '#facc15'];
    var f = base.map(function (c) { return [c, c, c, c, c]; });
    function cycle(a, b, c) {
      var t = f[a[0]][a[1]];
      f[a[0]][a[1]] = f[c[0]][c[1]];
      f[c[0]][c[1]] = f[b[0]][b[1]];
      f[b[0]][b[1]] = t;
    }
    String(scramble || '').trim().split(/\s+/).forEach(function (tok) {
      var m = tok.replace("'", '');
      var reps = tok.endsWith("'") ? 2 : 1;
      for (var r = 0; r < reps; r++) {
        if (m === 'R') { cycle([2,0],[3,0],[5,0]); cycle([2,2],[3,4],[5,3]); cycle([0,3],[4,1],[2,3]); }
        else if (m === 'U') { cycle([0,0],[4,0],[1,0]); cycle([0,1],[4,2],[1,1]); cycle([2,1],[3,1],[4,3]); }
        else if (m === 'L') { cycle([2,0],[5,0],[1,0]); cycle([2,4],[5,4],[1,3]); cycle([0,4],[1,2],[5,1]); }
        else if (m === 'B') { cycle([4,0],[5,0],[3,0]); cycle([4,4],[5,2],[3,2]); cycle([0,2],[3,3],[1,4]); }
      }
    });
    return f;
  }

  // Build deterministic 12-face x 11-sticker Megaminx state (1 center + 10 outer ring stickers)
  function simulateMegaminx(scramble) {
    var faces = MINX_COLORS.map(function (col) {
      var arr = [];
      for (var i = 0; i < 11; i++) arr.push(col);
      return arr;
    });
    function cycleRing(a, b, c, d, e) {
      for (var k = 0; k < 2; k++) {
        var idx = k === 0 ? 1 : 2;
        var tmp = faces[a][idx];
        faces[a][idx] = faces[e][idx];
        faces[e][idx] = faces[d][idx];
        faces[d][idx] = faces[c][idx];
        faces[c][idx] = faces[b][idx];
        faces[b][idx] = tmp;
      }
    }
    function spinFace(fi, steps) {
      var ring = faces[fi].slice(1);
      var out = new Array(10);
      for (var i = 0; i < 10; i++) out[(i + steps * 2 + 100) % 10] = ring[i];
      for (var j = 0; j < 10; j++) faces[fi][j + 1] = out[j];
    }
    function permutePair(a, ai, b, bi, c, ci, d, di, e, ei) {
      var t = faces[a][ai];
      faces[a][ai] = faces[e][ei];
      faces[e][ei] = faces[d][di];
      faces[d][di] = faces[c][ci];
      faces[c][ci] = faces[b][bi];
      faces[b][bi] = t;
    }

    var toks = String(scramble || '').trim().split(/\s+/).filter(Boolean);
    toks.forEach(function (tok) {
      if (tok === 'U' || tok === "U'") {
        var st = tok === 'U' ? 1 : -1;
        spinFace(0, st);
        if (st > 0) cycleRing(1, 2, 3, 4, 5);
        else cycleRing(5, 4, 3, 2, 1);
      } else if (tok === 'R++' || tok === 'R--') {
        var rp = tok === 'R++' ? 2 : -2;
        spinFace(2, rp);
        spinFace(3, rp > 0 ? 1 : -1);
        for (var q = 0; q < 2; q++) {
          var s = rp > 0 ? 1 : -1;
          if (s > 0) {
            permutePair(0, 3, 1, 5, 6, 7, 8, 9, 4, 1);
            permutePair(0, 4, 1, 6, 6, 8, 8, 10, 4, 2);
            permutePair(2, 5, 3, 7, 9, 3, 10, 5, 7, 9);
          } else {
            permutePair(4, 1, 8, 9, 6, 7, 1, 5, 0, 3);
            permutePair(4, 2, 8, 10, 6, 8, 1, 6, 0, 4);
            permutePair(7, 9, 10, 5, 9, 3, 3, 7, 2, 5);
          }
        }
      } else if (tok === 'D++' || tok === 'D--') {
        var dp = tok === 'D++' ? 2 : -2;
        spinFace(6, dp);
        for (var q2 = 0; q2 < 2; q2++) {
          if (dp > 0) {
            permutePair(7, 5, 8, 5, 9, 5, 10, 5, 11, 5);
            permutePair(7, 6, 8, 6, 9, 6, 10, 6, 11, 6);
            permutePair(1, 7, 2, 7, 3, 7, 4, 7, 5, 7);
          } else {
            permutePair(11, 5, 10, 5, 9, 5, 8, 5, 7, 5);
            permutePair(11, 6, 10, 6, 9, 6, 8, 6, 7, 6);
            permutePair(5, 7, 4, 7, 3, 7, 2, 7, 1, 7);
          }
        }
      }
    });
    return faces;
  }

  // =========================================================================
  // 3. 2D SVG Net Renderers
  // =========================================================================
  function renderNxN2D(cube) {
    var n = cube.n, cell = 14, innerGap = 1.2, faceGap = 4;
    var faceSize = n * cell + (n - 1) * innerGap;
    var pad = 6;
    var w = pad * 2 + faceSize * 4 + faceGap * 3;
    var h = pad * 2 + faceSize * 3 + faceGap * 2;
    var layout = [
      { f: 0, gx: 1, gy: 0 }, { f: 1, gx: 0, gy: 1 }, { f: 2, gx: 1, gy: 1 },
      { f: 3, gx: 2, gy: 1 }, { f: 4, gx: 3, gy: 1 }, { f: 5, gx: 1, gy: 2 }
    ];
    var parts = ['<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Scramble 2D net">'];
    layout.forEach(function (pos) {
      var ox = pad + pos.gx * (faceSize + faceGap);
      var oy = pad + pos.gy * (faceSize + faceGap);
      parts.push('<rect x="' + (ox - 1) + '" y="' + (oy - 1) + '" width="' + (faceSize + 2) + '" height="' + (faceSize + 2) + '" fill="' + FACE_BORDER + '"/>');
      var grid = cube.faces[pos.f];
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          var sx = ox + c * (cell + innerGap), sy = oy + r * (cell + innerGap);
          parts.push('<rect x="' + sx.toFixed(1) + '" y="' + sy.toFixed(1) + '" width="' + cell + '" height="' + cell + '" fill="' + COLORS[grid[r][c]] + '"/>');
        }
      }
    });
    parts.push('</svg>');
    return parts.join('');
  }

  function renderSquare12D(state) {
    function drawLayer(arr, cx, cy, r, label) {
      var s = ['<g>'];
      var angle = -Math.PI / 2;
      arr.forEach(function (p) {
        var sweep = (p.s / 12) * Math.PI * 2;
        var a1 = angle, a2 = angle + sweep;
        var x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
        var x2 = cx + Math.cos(a2) * r, y2 = cy + Math.sin(a2) * r;
        var rIn = r * 0.72;
        var ix1 = cx + Math.cos(a1) * rIn, iy1 = cy + Math.sin(a1) * rIn;
        var ix2 = cx + Math.cos(a2) * rIn, iy2 = cy + Math.sin(a2) * rIn;
        s.push('<path d="M ' + cx + ' ' + cy + ' L ' + ix1.toFixed(1) + ' ' + iy1.toFixed(1) + ' L ' + ix2.toFixed(1) + ' ' + iy2.toFixed(1) + ' Z" fill="' + p.c + '" stroke="#07152b" stroke-width="1.2"/>');
        s.push('<path d="M ' + ix1.toFixed(1) + ' ' + iy1.toFixed(1) + ' L ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' L ' + ix2.toFixed(1) + ' ' + iy2.toFixed(1) + ' Z" fill="' + p.side + '" stroke="#07152b" stroke-width="1.2"/>');
        angle = a2;
      });
      s.push('<line x1="' + cx + '" y1="' + (cy - r - 6) + '" x2="' + cx + '" y2="' + (cy + r + 6) + '" stroke="#ff7a00" stroke-width="1.2" stroke-dasharray="3 2"/>');
      s.push('<text x="' + cx + '" y="' + (cy + r + 18) + '" text-anchor="middle" font-family="Fraktion Mono, monospace" font-size="9" fill="currentColor">' + label + '</text></g>');
      return s.join('');
    }
    return '<svg viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg">' +
      drawLayer(state.top, 64, 58, 46, 'TOP') +
      drawLayer(state.bot, 176, 58, 46, 'BOTTOM') + '</svg>';
  }

  function renderClock2D(state) {
    function drawFace(dials, cx, cy, fillBg, label) {
      var out = ['<circle cx="' + cx + '" cy="' + cy + '" r="46" fill="' + fillBg + '" stroke="#07152b" stroke-width="1.5"/>'];
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var dx = cx + (c - 1) * 26, dy = cy + (r - 1) * 26;
          var hr = dials[r * 3 + c];
          var ang = (hr / 12) * Math.PI * 2 - Math.PI / 2;
          out.push('<circle cx="' + dx + '" cy="' + dy + '" r="10.5" fill="#fcfdfd" stroke="#07152b" stroke-width="1"/>');
          out.push('<line x1="' + dx + '" y1="' + dy + '" x2="' + (dx + Math.cos(ang) * 8).toFixed(1) + '" y2="' + (dy + Math.sin(ang) * 8).toFixed(1) + '" stroke="' + (hr === 0 ? '#2563eb' : '#07152b') + '" stroke-width="2" stroke-linecap="round"/>');
          out.push('<circle cx="' + dx + '" cy="' + dy + '" r="1.4" fill="#07152b"/>');
        }
      }
      out.push('<text x="' + cx + '" y="' + (cy + 60) + '" text-anchor="middle" font-family="Fraktion Mono, monospace" font-size="9" fill="currentColor">' + label + '</text>');
      return out.join('');
    }
    return '<svg viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg">' +
      drawFace(state.front, 64, 58, '#dbeafe', 'FRONT') +
      drawFace(state.back, 176, 58, '#e2e8f0', 'BACK') + '</svg>';
  }

  function renderPyraminx2D(faces) {
    function drawTri(cx, topY, size, stickers, flip) {
      var h = size * 0.866, s3 = size / 3, h3 = h / 3, out = [], idx = 0;
      for (var row = 0; row < 3; row++) {
        var count = row * 2 + 1;
        for (var col = 0; col < count; col++) {
          var isUp = col % 2 === 0;
          var xCenter = cx + (col - row) * (s3 / 2);
          var y0 = flip ? (topY + h - row * h3) : (topY + row * h3);
          var y1 = flip ? (y0 - h3) : (y0 + h3);
          var pts = isUp
            ? xCenter.toFixed(1) + ',' + y0.toFixed(1) + ' ' + (xCenter - s3/2).toFixed(1) + ',' + y1.toFixed(1) + ' ' + (xCenter + s3/2).toFixed(1) + ',' + y1.toFixed(1)
            : (xCenter - s3/2).toFixed(1) + ',' + y0.toFixed(1) + ' ' + (xCenter + s3/2).toFixed(1) + ',' + y0.toFixed(1) + ' ' + xCenter.toFixed(1) + ',' + y1.toFixed(1);
          out.push('<polygon points="' + pts + '" fill="' + stickers[idx++] + '" stroke="#07152b" stroke-width="1.2"/>');
        }
      }
      return out.join('');
    }
    return '<svg viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg">' +
      drawTri(120, 8, 66, faces[0], false) +
      drawTri(120, 66, 66, faces[3], true) +
      drawTri(54, 40, 60, faces[2], false) +
      drawTri(186, 40, 60, faces[1], false) + '</svg>';
  }

  function renderSkewb2D(f) {
    var s = 40, gap = 3, pad = 6;
    var pos = [[1,0],[0,1],[1,1],[2,1],[3,1],[1,2]];
    var parts = ['<svg viewBox="0 0 ' + (pad*2 + s*4 + gap*3) + ' ' + (pad*2 + s*3 + gap*2) + '" xmlns="http://www.w3.org/2000/svg">'];
    pos.forEach(function (p, i) {
      var x = pad + p[0] * (s + gap), y = pad + p[1] * (s + gap), m = s / 2;
      parts.push('<polygon points="' + x + ',' + y + ' ' + (x+m) + ',' + y + ' ' + x + ',' + (y+m) + '" fill="' + f[i][1] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + (x+m) + ',' + y + ' ' + (x+s) + ',' + y + ' ' + (x+s) + ',' + (y+m) + '" fill="' + f[i][2] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + (x+s) + ',' + (y+m) + ' ' + (x+s) + ',' + (y+s) + ' ' + (x+m) + ',' + (y+s) + '" fill="' + f[i][3] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + x + ',' + (y+m) + ' ' + (x+m) + ',' + (y+s) + ' ' + x + ',' + (y+s) + '" fill="' + f[i][4] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + (x+m) + ',' + y + ' ' + (x+s) + ',' + (y+m) + ' ' + (x+m) + ',' + (y+s) + ' ' + x + ',' + (y+m) + '" fill="' + f[i][0] + '" stroke="#07152b" stroke-width="1"/>');
    });
    parts.push('</svg>');
    return parts.join('');
  }

  function renderMegaminx2D(faces) {
    function pent(cx, cy, r, stickers, rotDeg) {
      var out = [];
      var pts = [];
      for (var i = 0; i < 5; i++) {
        var a = ((i * 72 - 90 + rotDeg) * Math.PI) / 180;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      // 5 outer wedges
      for (var k = 0; k < 5; k++) {
        var p1 = pts[k], p2 = pts[(k + 1) % 5];
        var ic1 = [cx + (p1[0] - cx) * 0.45, cy + (p1[1] - cy) * 0.45];
        var ic2 = [cx + (p2[0] - cx) * 0.45, cy + (p2[1] - cy) * 0.45];
        out.push('<polygon points="' + ic1[0].toFixed(1) + ',' + ic1[1].toFixed(1) + ' ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + ' ' + ic2[0].toFixed(1) + ',' + ic2[1].toFixed(1) + '" fill="' + stickers[(k * 2 + 1) % 11] + '" stroke="#07152b" stroke-width="0.9"/>');
      }
      var innerPts = pts.map(function (p) { return (cx + (p[0] - cx) * 0.45).toFixed(1) + ',' + (cy + (p[1] - cy) * 0.45).toFixed(1); }).join(' ');
      out.push('<polygon points="' + innerPts + '" fill="' + stickers[0] + '" stroke="#07152b" stroke-width="0.9"/>');
      return out.join('');
    }
    var parts = ['<svg viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg">'];
    // Left hemisphere (faces 0..5)
    parts.push(pent(64, 62, 20, faces[0], 0));
    for (var i = 0; i < 5; i++) {
      var a = ((i * 72 - 90) * Math.PI) / 180;
      parts.push(pent(64 + Math.cos(a) * 35, 62 + Math.sin(a) * 35, 19, faces[i + 1], 180));
    }
    // Right hemisphere (faces 6..11)
    parts.push(pent(176, 62, 20, faces[6], 36));
    for (var j = 0; j < 5; j++) {
      var a2 = ((j * 72 - 54) * Math.PI) / 180;
      parts.push(pent(176 + Math.cos(a2) * 35, 62 + Math.sin(a2) * 35, 19, faces[j + 7], 216));
    }
    parts.push('<text x="64" y="126" text-anchor="middle" font-family="Fraktion Mono,monospace" font-size="8" fill="currentColor">UPPER</text>');
    parts.push('<text x="176" y="126" text-anchor="middle" font-family="Fraktion Mono,monospace" font-size="8" fill="currentColor">LOWER</text>');
    parts.push('</svg>');
    return parts.join('');
  }

  function getCubeSize(eventId) {
    if (eventId === '222') return 2;
    if (eventId === '444') return 4;
    if (eventId === '555') return 5;
    if (eventId === '666') return 6;
    if (eventId === '777') return 7;
    if (['333', '333oh', '333ni', '333fm', 'pll', 'oll', '2gen', 'mu', 'ruf', 'easyc', 'lsll'].indexOf(eventId) !== -1) return 3;
    return 0;
  }

  // Returns unified scene descriptor { type, data } for BOTH 2D & 3D!
  function render2D(container, eventId, scrambleText) {
    var sz = getCubeSize(eventId);
    if (sz > 0) {
      var cube = simulateNxN(sz, scrambleText);
      container.innerHTML = renderNxN2D(cube);
      return { type: 'nxn', data: cube };
    }
    if (eventId === 'sq1') {
      var sq = simulateSquare1(scrambleText);
      container.innerHTML = renderSquare12D(sq);
      return { type: 'sq1', data: sq };
    }
    if (eventId === 'clock') {
      var clk = simulateClock(scrambleText);
      container.innerHTML = renderClock2D(clk);
      return null; // Clock uses crisp 2D dual-face diagram only (no 3D)
    }
    if (eventId === 'pyram') {
      var py = simulatePyraminx(scrambleText);
      container.innerHTML = renderPyraminx2D(py);
      return { type: 'pyram', data: py };
    }
    if (eventId === 'skewb') {
      var sk = simulateSkewb(scrambleText);
      container.innerHTML = renderSkewb2D(sk);
      return { type: 'skewb', data: sk };
    }
    if (eventId === 'minx') {
      var mx = simulateMegaminx(scrambleText);
      container.innerHTML = renderMegaminx2D(mx);
      return { type: 'minx', data: mx };
    }
    if (eventId === 'relay24') {
      var m3 = String(scrambleText || '').match(/3\)\s*([^\n]+)/);
      var c3 = simulateNxN(3, m3 ? m3[1] : '');
      container.innerHTML = renderNxN2D(c3);
      return { type: 'nxn', data: c3 };
    }
    var fallback = simulateNxN(3, '');
    container.innerHTML = renderNxN2D(fallback);
    return { type: 'nxn', data: fallback };
  }

  // =========================================================================
  // 4. Unified Translucent Borderless 3D Renderer (ALWAYS on #000000)
  // =========================================================================
  var c3d = null;
  var ctx3d = null;
  var currentScene = null;
  var yaw = -0.58;
  var pitch = 0.44;
  var dragState = { active: false, x: 0, y: 0 };

  function rotVec(x, y, z) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var x1 = x * cy - z * sy;
    var z1 = x * sy + z * cy;
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var y2 = y * cp - z1 * sp;
    var z2 = y * sp + z1 * cp;
    return [x1, y2, z2];
  }

  function projPoint(x, y, z, w, h, scale) {
    var v = rotVec(x, y, z);
    var dist = 5.4;
    var f = scale / (dist - v[2]);
    return { x: w / 2 + v[0] * f, y: h / 2 - v[1] * f, z: v[2] };
  }

  function vSub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
  function vAdd(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
  function vScale(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
  function vDot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
  function vCross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function vNorm(a) { var l = Math.sqrt(vDot(a,a)) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }

  function shrinkPoly(pts, factor) {
    var cx = 0, cy = 0, cz = 0;
    pts.forEach(function (p) { cx += p[0]; cy += p[1]; cz += p[2]; });
    cx /= pts.length; cy /= pts.length; cz /= pts.length;
    return pts.map(function (p) {
      return [cx + (p[0] - cx) * factor, cy + (p[1] - cy) * factor, cz + (p[2] - cz) * factor];
    });
  }

  function pushPoly(polys, pts3d, color, normal, camZ, shrink) {
    var usePts = shrink ? shrinkPoly(pts3d, shrink) : pts3d;
    var rn = normal ? rotVec(normal[0], normal[1], normal[2]) : null;
    var facing = rn ? (rn[2] * (camZ - rn[2]) + (-rn[0]) * rn[0] + (-rn[1]) * rn[1]) > 0.01 : true;
    polys.push({ pts3d: usePts, col: color, facing: facing });
  }

  function buildNxNPolys(cube, camZ) {
    var polys = [], n = cube.n, step = 2 / n, pad = step * 0.045;
    var FACE_DEFS = [
      { f: 0, nrm: [0, 1, 0],  sticker: function (u0,u1,v0,v1){ return [[u0,1,-v0],[u1,1,-v0],[u1,1,-v1],[u0,1,-v1]]; } },
      { f: 5, nrm: [0,-1, 0],  sticker: function (u0,u1,v0,v1){ return [[u0,-1,v0],[u1,-1,v0],[u1,-1,v1],[u0,-1,v1]]; } },
      { f: 2, nrm: [0, 0, 1],  sticker: function (u0,u1,v0,v1){ return [[u0,v0,1],[u1,v0,1],[u1,v1,1],[u0,v1,1]]; } },
      { f: 4, nrm: [0, 0,-1],  sticker: function (u0,u1,v0,v1){ return [[-u0,v0,-1],[-u1,v0,-1],[-u1,v1,-1],[-u0,v1,-1]]; } },
      { f: 3, nrm: [1, 0, 0],  sticker: function (u0,u1,v0,v1){ return [[1,v0,-u0],[1,v0,-u1],[1,v1,-u1],[1,v1,-u0]]; } },
      { f: 1, nrm: [-1,0, 0],  sticker: function (u0,u1,v0,v1){ return [[-1,v0,u0],[-1,v0,u1],[-1,v1,u1],[-1,v1,u0]]; } }
    ];
    FACE_DEFS.forEach(function (fd) {
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          var u0 = -1 + c * step + pad, u1 = -1 + (c + 1) * step - pad;
          var v0 = 1 - r * step - pad, v1 = 1 - (r + 1) * step + pad;
          pushPoly(polys, fd.sticker(u0, u1, v0, v1), COLORS[cube.faces[fd.f][r][c]], fd.nrm, camZ, 0);
        }
      }
    });
    return polys;
  }

  function buildSkewbPolys(faces, camZ) {
    var polys = [];
    // Map [center, TL, TR, BR, BL] onto each cube face
    var FACE_MAPS = [
      { i: 0, nrm: [0,1,0],  c: [[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]] },   // U
      { i: 1, nrm: [-1,0,0], c: [[-1,1,-1],[-1,1,1],[-1,-1,1],[-1,-1,-1]] }, // L
      { i: 2, nrm: [0,0,1],  c: [[-1,1,1],[1,1,1],[1,-1,1],[-1,-1,1]] },   // F
      { i: 3, nrm: [1,0,0],  c: [[1,1,1],[1,1,-1],[1,-1,-1],[1,-1,1]] },   // R
      { i: 4, nrm: [0,0,-1], c: [[1,1,-1],[-1,1,-1],[-1,-1,-1],[1,-1,-1]] }, // B
      { i: 5, nrm: [0,-1,0], c: [[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1]] }  // D
    ];
    function mid(a, b) { return [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2]; }
    FACE_MAPS.forEach(function (fm) {
      var p = fm.c; // TL, TR, BR, BL
      var mt = mid(p[0], p[1]), mr = mid(p[1], p[2]), mb = mid(p[2], p[3]), ml = mid(p[3], p[0]);
      var st = faces[fm.i];
      pushPoly(polys, [mt, mr, mb, ml], st[0], fm.nrm, camZ, 0.9);
      pushPoly(polys, [p[0], mt, ml], st[1], fm.nrm, camZ, 0.88);
      pushPoly(polys, [p[1], mr, mt], st[2], fm.nrm, camZ, 0.88);
      pushPoly(polys, [p[2], mb, mr], st[3], fm.nrm, camZ, 0.88);
      pushPoly(polys, [p[3], ml, mb], st[4], fm.nrm, camZ, 0.88);
    });
    return polys;
  }

  function buildPyraminxPolys(faces, camZ) {
    var R = 1.48;
    var V0 = [0, R, 0];
    var V1 = [-R * Math.sqrt(6) / 3, -R / 3, R * Math.sqrt(2) / 3];
    var V2 = [ R * Math.sqrt(6) / 3, -R / 3, R * Math.sqrt(2) / 3];
    var V3 = [0, -R / 3, -R * 2 * Math.sqrt(2) / 3];

    var triDefs = [
      { idx: 0, A: V0, B: V1, C: V2 }, // Front (green)
      { idx: 1, A: V0, B: V2, C: V3 }, // Right (red)
      { idx: 2, A: V0, B: V3, C: V1 }, // Left (blue)
      { idx: 3, A: V1, B: V3, C: V2 }  // Down (yellow)
    ];

    function lerp3(a, b, c, u, v) {
      var w = 1 - u - v;
      return [a[0]*w + b[0]*u + c[0]*v, a[1]*w + b[1]*u + c[1]*v, a[2]*w + b[2]*u + c[2]*v];
    }

    var polys = [];
    triDefs.forEach(function (td) {
      var A = td.A, B = td.B, C = td.C;
      var nrm = vNorm(vCross(vSub(B, A), vSub(C, A)));
      // Ensure outward normal
      var center = [(A[0]+B[0]+C[0])/3, (A[1]+B[1]+C[1])/3, (A[2]+B[2]+C[2])/3];
      if (vDot(nrm, center) < 0) nrm = vScale(nrm, -1);

      var st = faces[td.idx];
      var sIdx = 0;
      for (var row = 0; row < 3; row++) {
        var count = row * 2 + 1;
        for (var col = 0; col < count; col++) {
          var isUp = col % 2 === 0;
          var k = Math.floor(col / 2);
          var pts;
          if (isUp) {
            var u0 = (row - k) / 3, v0 = k / 3;
            pts = [
              lerp3(A, B, C, u0, v0),
              lerp3(A, B, C, u0 + 1/3, v0),
              lerp3(A, B, C, u0, v0 + 1/3)
            ];
          } else {
            var u1 = (row - k) / 3, v1 = k / 3;
            pts = [
              lerp3(A, B, C, u1, v1),
              lerp3(A, B, C, u1 - 1/3, v1 + 1/3),
              lerp3(A, B, C, u1, v1 + 1/3)
            ];
          }
          pushPoly(polys, pts, st[sIdx++], nrm, camZ, 0.88);
        }
      }
    });
    return polys;
  }

  function buildSquare1Polys(state, camZ) {
    var polys = [];
    // Real Square-1 cube-shape projection: shifting by +15 deg puts corners at 45/135/225/315 deg
    var halfS = 0.82;
    var sliceRot = -Math.PI / 12; // -15 deg so slice plane aligns naturally with x = 0
    function squarePoint(ang) {
      var th = ang + Math.PI / 12;
      var c = Math.cos(th), s = Math.sin(th);
      var m = Math.max(Math.abs(c), Math.abs(s)) || 1;
      var px = (c / m) * halfS;
      var pz = (s / m) * halfS;
      // Rotate back slightly so the slash cut stays vertical at x = 0
      var cr = Math.cos(sliceRot), sr = Math.sin(sliceRot);
      return [px * cr - pz * sr, px * sr + pz * cr];
    }

    function extrudeLayer(arr, yBot, yTop, isTopLayer) {
      var ang = -Math.PI / 2;
      arr.forEach(function (p) {
        var sweep = (p.s / 12) * Math.PI * 2;
        var a1 = ang + 0.015, a2 = ang + sweep - 0.015;
        ang += sweep;
        var p1 = squarePoint(a1), p2 = squarePoint(a2);
        var x1 = p1[0], z1 = p1[1], x2 = p2[0], z2 = p2[1];
        // Add corner vertex when a 60-deg corner spans across a square diagonal
        var capPts = isTopLayer
          ? [[0, yTop, 0], [x1, yTop, z1]]
          : [[0, yBot, 0], [x2, yBot, z2]];
        var innerPts = isTopLayer
          ? [[0, yBot, 0], [x2, yBot, z2]]
          : [[0, yTop, 0], [x1, yTop, z1]];

        // Subdivide piecewise at intermediate 15-deg sample so corners stay sharp
        var steps = Math.max(2, p.s * 2);
        var arcPts = [];
        for (var k = 0; k <= steps; k++) {
          arcPts.push(squarePoint(a1 + (a2 - a1) * (k / steps)));
        }

        if (isTopLayer) {
          for (var j = 1; j < arcPts.length; j++) capPts.push([arcPts[j][0], yTop, arcPts[j][1]]);
          for (var j2 = arcPts.length - 2; j2 >= 0; j2--) innerPts.push([arcPts[j2][0], yBot, arcPts[j2][1]]);
        } else {
          for (var j3 = arcPts.length - 2; j3 >= 0; j3--) capPts.push([arcPts[j3][0], yBot, arcPts[j3][1]]);
          for (var j4 = 1; j4 < arcPts.length; j4++) innerPts.push([arcPts[j4][0], yTop, arcPts[j4][1]]);
        }

        var capNrm = isTopLayer ? [0, 1, 0] : [0, -1, 0];
        pushPoly(polys, capPts, p.c, capNrm, camZ, 0.97);
        pushPoly(polys, innerPts, '#334155', [0, isTopLayer ? -1 : 1, 0], camZ, 0.96);

        // Outer side ribbon along exact square-mapped perimeter segments
        for (var sIdx = 0; sIdx < arcPts.length - 1; sIdx++) {
          var q1 = arcPts[sIdx], q2 = arcPts[sIdx + 1];
          var edx = q2[0] - q1[0], edz = q2[1] - q1[1];
          var sn = vNorm([edz, 0, -edx]);
          pushPoly(polys, [[q1[0], yTop, q1[1]], [q2[0], yTop, q2[1]], [q2[0], yBot, q2[1]], [q1[0], yBot, q1[1]]], p.side, sn, camZ, 0.98);
        }
      });
    }
    extrudeLayer(state.top, 0.29, 0.88, true);
    extrudeLayer(state.bot, -0.88, -0.29, false);

    // Real Square-1 middle equator (aligned to square slice plane)
    var yB = -0.25, yT = 0.25;
    function addPrism(pts2d, cols) {
      // pts2d: 4 corners [A, B, C, D] ordered CCW around +Y
      var topP = pts2d.map(function (p) { return [p[0], yT, p[1]]; });
      var botP = pts2d.slice().reverse().map(function (p) { return [p[0], yB, p[1]]; });
      pushPoly(polys, topP, '#334155', [0, 1, 0], camZ, 0.98);
      pushPoly(polys, botP, '#334155', [0, -1, 0], camZ, 0.98);
      for (var i = 0; i < 4; i++) {
        var a = pts2d[i], b = pts2d[(i + 1) % 4];
        var ex = b[0] - a[0], ez = b[1] - a[1];
        var nrm = vNorm([ez, 0, -ex]);
        pushPoly(polys, [[a[0], yT, a[1]], [b[0], yT, b[1]], [b[0], yB, b[1]], [a[0], yB, a[1]]], cols[i], nrm, camZ, 0.98);
      }
    }

    var sx = halfS, sz = halfS, gap = 0.025;
    // Left half-bar (fixed)
    addPrism(
      [[-sx, -sz], [-gap, -sz], [-gap, sz], [-sx, sz]],
      ['#2563eb', '#334155', '#16a34a', '#f97316']
    );

    if (!state.eqFlipped) {
      // Even '/' count: clean square middle layer matching top & bottom
      addPrism(
        [[gap, -sz], [sx, -sz], [sx, sz], [gap, sz]],
        ['#2563eb', '#dc2626', '#16a34a', '#334155']
      );
    } else {
      // Odd '/' count: right piece flipped 180 deg -> iconic Square-1 fan-blade / stepped shape!
      // Front edge swings outward & back edge recesses inward across the diagonal slash
      var xFar = sx * 1.18;
      var zStep = sz * 0.48;
      addPrism(
        [[gap, -sz], [xFar, -sz + zStep * 0.5], [sx * 0.72, sz + zStep * 0.75], [gap, sz]],
        ['#16a34a', '#dc2626', '#2563eb', '#334155']
      );
    }
    return polys;
  }

  // Exact Regular Dodecahedron vertices (20) & icosahedron face normals (12)
  var PHI = (1 + Math.sqrt(5)) / 2;
  var DODEC_VERTS = (function () {
    var v = [];
    [-1, 1].forEach(function (a) {
      [-1, 1].forEach(function (b) {
        [-1, 1].forEach(function (c) { v.push([a, b, c]); });
        v.push([0, a / PHI, b * PHI]);
        v.push([a / PHI, b * PHI, 0]);
        v.push([a * PHI, 0, b / PHI]);
      });
    });
    return v.map(function (p) { return vScale(vNorm(p), 1.24); });
  })();

  var DODEC_FACES = (function () {
    var normals = [];
    [-1, 1].forEach(function (a) {
      [-1, 1].forEach(function (b) {
        normals.push(vNorm([0, a, b * PHI]));
        normals.push(vNorm([a, b * PHI, 0]));
        normals.push(vNorm([a * PHI, 0, b]));
      });
    });
    // Sort so face 0 is closest to +Y (top white face)
    normals.sort(function (a, b) { return b[1] - a[1]; });
    return normals.map(function (n) {
      var scored = DODEC_VERTS.map(function (pt, idx) { return { pt: pt, dot: vDot(pt, n), idx: idx }; });
      scored.sort(function (a, b) { return b.dot - a.dot; });
      var top5 = scored.slice(0, 5).map(function (s) { return s.pt; });
      // Tangent basis for cyclic ordering around n
      var ref = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      var u = vNorm(vCross(n, ref));
      var w = vCross(n, u);
      var c = [0, 0, 0];
      top5.forEach(function (p) { c = vAdd(c, p); });
      c = vScale(c, 1 / 5);
      top5.sort(function (p1, p2) {
        var d1 = vSub(p1, c), d2 = vSub(p2, c);
        return Math.atan2(vDot(d1, w), vDot(d1, u)) - Math.atan2(vDot(d2, w), vDot(d2, u));
      });
      return { nrm: n, verts: top5, center: c };
    });
  })();

  function buildMegaminxPolys(faces, camZ) {
    var polys = [];
    DODEC_FACES.forEach(function (df, fi) {
      var st = faces[fi] || faces[0];
      var verts = df.verts;
      var c = df.center;
      var inner = verts.map(function (v) {
        return [c[0] + (v[0] - c[0]) * 0.48, c[1] + (v[1] - c[1]) * 0.48, c[2] + (v[2] - c[2]) * 0.48];
      });
      pushPoly(polys, inner, st[0], df.nrm, camZ, 0.9);
      for (var k = 0; k < 5; k++) {
        var p1 = verts[k], p2 = verts[(k + 1) % 5];
        var i1 = inner[k], i2 = inner[(k + 1) % 5];
        pushPoly(polys, [i1, p1, p2, i2], st[(k * 2 + 1) % 11], df.nrm, camZ, 0.88);
      }
    });
    return polys;
  }

  function drawClock3D(state, w, h, scale) {
    var r = 1.12, halfT = 0.14;
    var segs = 28;
    var polys = [];
    var camZ = 5.4;

    // Extruded translucent rim
    for (var i = 0; i < segs; i++) {
      var a1 = (i / segs) * Math.PI * 2;
      var a2 = ((i + 1) / segs) * Math.PI * 2;
      var x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r;
      var x2 = Math.cos(a2) * r, y2 = Math.sin(a2) * r;
      var sn = [Math.cos((a1+a2)/2), Math.sin((a1+a2)/2), 0];
      pushPoly(polys, [[x1,y1,halfT],[x2,y2,halfT],[x2,y2,-halfT],[x1,y1,-halfT]], '#334155', sn, camZ, 0);
    }

    // Front & Back discs
    var frontRing = [], backRing = [];
    for (var j = 0; j < segs; j++) {
      var aj = (j / segs) * Math.PI * 2;
      frontRing.push([Math.cos(aj) * r, Math.sin(aj) * r, halfT]);
      backRing.unshift([Math.cos(aj) * r, Math.sin(aj) * r, -halfT]);
    }
    pushPoly(polys, frontRing, '#60a5fa', [0, 0, 1], camZ, 0);
    pushPoly(polys, backRing, '#94a3b8', [0, 0, -1], camZ, 0);

    // Draw body polygons sorted back-to-front
    var projected = polys.map(function (pl) {
      var ps = pl.pts3d.map(function (p) { return projPoint(p[0], p[1], p[2], w, h, scale); });
      var avgZ = ps.reduce(function (a, b) { return a + b.z; }, 0) / ps.length;
      return { ps: ps, z: avgZ, col: pl.col, alpha: pl.facing ? 0.72 : 0.2 };
    }).sort(function (a, b) { return a.z - b.z; });

    projected.forEach(function (q) {
      ctx3d.beginPath();
      ctx3d.moveTo(q.ps[0].x, q.ps[0].y);
      for (var k = 1; k < q.ps.length; k++) ctx3d.lineTo(q.ps[k].x, q.ps[k].y);
      ctx3d.closePath();
      ctx3d.globalAlpha = q.alpha;
      ctx3d.fillStyle = q.col;
      ctx3d.fill();
    });

    // Draw 9 dials + live hands on front & back faces
    function drawDials(dials, zSign) {
      var z = zSign * (halfT + 0.01);
      var rn = rotVec(0, 0, zSign);
      var facing = rn[2] > 0;
      ctx3d.globalAlpha = facing ? 0.96 : 0.22;
      for (var rr = 0; rr < 3; rr++) {
        for (var cc = 0; cc < 3; cc++) {
          var cx = (cc - 1) * 0.56 * zSign;
          var cy = (1 - rr) * 0.56;
          var centerP = projPoint(cx, cy, z, w, h, scale);
          var dialR = Math.max(5, 0.2 * scale / (5.4 - centerP.z));
          ctx3d.beginPath();
          ctx3d.arc(centerP.x, centerP.y, dialR, 0, Math.PI * 2);
          ctx3d.fillStyle = '#f8fafc';
          ctx3d.fill();

          var hr = dials[rr * 3 + cc];
          var ang = (hr / 12) * Math.PI * 2;
          var hx = cx + Math.sin(ang) * 0.16 * zSign;
          var hy = cy + Math.cos(ang) * 0.16;
          var tipP = projPoint(hx, hy, z, w, h, scale);
          ctx3d.beginPath();
          ctx3d.moveTo(centerP.x, centerP.y);
          ctx3d.lineTo(tipP.x, tipP.y);
          ctx3d.strokeStyle = hr === 0 ? '#2563eb' : '#0f172a';
          ctx3d.lineWidth = Math.max(1.5, dialR * 0.18);
          ctx3d.lineCap = 'round';
          ctx3d.stroke();
        }
      }
    }

    var frontZ = rotVec(0, 0, 1)[2];
    if (frontZ >= 0) { drawDials(state.back, -1); drawDials(state.front, 1); }
    else { drawDials(state.front, 1); drawDials(state.back, -1); }
  }

  function draw3D() {
    if (!c3d || !ctx3d || !currentScene) return;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = c3d.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    c3d.width = Math.floor(rect.width * dpr);
    c3d.height = Math.floor(rect.height * dpr);
    ctx3d.setTransform(dpr, 0, 0, dpr, 0, 0);

    var w = rect.width, h = rect.height;
    ctx3d.fillStyle = '#000000';
    ctx3d.fillRect(0, 0, w, h);

    var scale = Math.min(w, h) * 1.9;
    var camZ = 5.4;

    ctx3d.save();
    var polys;
    if (currentScene.type === 'nxn') polys = buildNxNPolys(currentScene.data, camZ);
    else if (currentScene.type === 'pyram') polys = buildPyraminxPolys(currentScene.data, camZ);
    else if (currentScene.type === 'skewb') polys = buildSkewbPolys(currentScene.data, camZ);
    else if (currentScene.type === 'sq1') polys = buildSquare1Polys(currentScene.data, camZ);
    else if (currentScene.type === 'minx') polys = buildMegaminxPolys(currentScene.data, camZ);
    else polys = [];

    var projected = polys.map(function (pl) {
      var ps = pl.pts3d.map(function (p) { return projPoint(p[0], p[1], p[2], w, h, scale); });
      var avgZ = 0;
      for (var i = 0; i < ps.length; i++) avgZ += ps[i].z;
      avgZ /= ps.length;
      return { ps: ps, z: avgZ, col: pl.col, alpha: pl.facing ? 0.8 : 0.22 };
    });

    projected.sort(function (a, b) { return a.z - b.z; });

    projected.forEach(function (q) {
      ctx3d.beginPath();
      ctx3d.moveTo(q.ps[0].x, q.ps[0].y);
      for (var k = 1; k < q.ps.length; k++) ctx3d.lineTo(q.ps[k].x, q.ps[k].y);
      ctx3d.closePath();
      ctx3d.globalAlpha = q.alpha;
      ctx3d.fillStyle = q.col;
      ctx3d.fill();
    });
    ctx3d.restore();
  }

  function init3D(canvasEl) {
    c3d = canvasEl;
    if (!c3d) return;
    ctx3d = c3d.getContext('2d');
    c3d.addEventListener('pointerdown', function (e) {
      dragState.active = true;
      dragState.x = e.clientX;
      dragState.y = e.clientY;
      c3d.setPointerCapture(e.pointerId);
    });
    c3d.addEventListener('pointermove', function (e) {
      if (!dragState.active) return;
      var dx = e.clientX - dragState.x;
      var dy = e.clientY - dragState.y;
      dragState.x = e.clientX;
      dragState.y = e.clientY;
      yaw -= dx * 0.012;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + dy * 0.012));
      draw3D();
    });
    c3d.addEventListener('pointerup', function () { dragState.active = false; });
    c3d.addEventListener('pointercancel', function () { dragState.active = false; });
  }

  function set3DCube(scene) {
    currentScene = scene;
    draw3D();
  }

  function reset3D() {
    yaw = -0.58;
    pitch = 0.44;
    draw3D();
  }

  // =========================================================================
  // 5. Mini SVG Icons for Algorithm Trainer (PLL / OLL / SQ1 / OTHER)
  // =========================================================================
  function renderCaseIcon(setName, alg, cat) {
    if (setName === 'sq1') {
      return '<svg viewBox="0 0 54 54" xmlns="http://www.w3.org/2000/svg" class="alg-card__icon">' +
        '<rect x="2" y="2" width="50" height="50" fill="#07152b"/>' +
        '<path d="M27 8 A19 19 0 0 1 46 27 L27 27 Z" fill="#facc15"/>' +
        '<path d="M27 27 L46 27 A19 19 0 0 1 27 46 Z" fill="#2563eb"/>' +
        '<path d="M27 27 L27 46 A19 19 0 0 1 8 27 Z" fill="#ffffff"/>' +
        '<path d="M27 27 L8 27 A19 19 0 0 1 27 8 Z" fill="#dc2626"/>' +
        '<line x1="27" y1="4" x2="27" y2="50" stroke="#ff7a00" stroke-width="2" stroke-dasharray="3 2"/>' +
      '</svg>';
    }
    if (setName === 'other') {
      return '<svg viewBox="0 0 54 54" xmlns="http://www.w3.org/2000/svg" class="alg-card__icon">' +
        '<rect x="2" y="2" width="50" height="50" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
        '<text x="27" y="30" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="11" font-weight="800" fill="currentColor">' + (cat || 'ALG') + '</text>' +
      '</svg>';
    }
    var setup = Chrono.scrambles.invertAlg(alg);
    var cube = simulateNxN(3, setup);
    var s = 12, pad = 9;
    var parts = ['<svg viewBox="0 0 54 54" xmlns="http://www.w3.org/2000/svg" class="alg-card__icon">'];
    var isOll = setName === 'oll';
    var topFace = cube.faces[0];
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        var fVal = topFace[r][c];
        var fill = isOll ? (fVal === 0 ? '#facc15' : '#475569') : '#facc15';
        parts.push('<rect x="' + (pad + c * s) + '" y="' + (pad + r * s) + '" width="' + (s - 1) + '" height="' + (s - 1) + '" fill="' + fill + '" stroke="#07152b" stroke-width="1"/>');
      }
    }
    var drawStrip = function (x, y, w, h, fIdx, rr, cc) {
      var col = isOll ? (cube.faces[fIdx][rr][cc] === 0 ? '#facc15' : '#94a3b8') : COLORS[cube.faces[fIdx][rr][cc]];
      parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + col + '" stroke="#07152b" stroke-width="0.7"/>');
    };
    for (var i = 0; i < 3; i++) {
      drawStrip(pad + i * s, 3, s - 1, 4, 4, 0, 2 - i);
      drawStrip(pad + i * s, pad + 3 * s + 1, s - 1, 4, 2, 0, i);
      drawStrip(3, pad + i * s, 4, s - 1, 1, 0, i);
      drawStrip(pad + 3 * s + 1, pad + i * s, 4, s - 1, 3, 0, 2 - i);
    }
    parts.push('</svg>');
    return parts.join('');
  }

  Chrono.visualizer = {
    getCubeSize: getCubeSize,
    simulateNxN: simulateNxN,
    simulateSquare1: simulateSquare1,
    simulateClock: simulateClock,
    simulatePyraminx: simulatePyraminx,
    simulateSkewb: simulateSkewb,
    simulateMegaminx: simulateMegaminx,
    render2D: render2D,
    init3D: init3D,
    set3DCube: set3DCube,
    draw3D: draw3D,
    reset3D: reset3D,
    renderCaseIcon: renderCaseIcon
  };
})(window);
