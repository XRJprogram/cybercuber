/* ============================================================================
 * CHRONO // Real Puzzle Simulator + 2D SVG Net + Interactive 3D Canvas Cube
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  // Face indices: 0=U, 1=L, 2=F, 3=R, 4=B, 5=D
  var COLORS = ['#ffffff', '#f97316', '#16a34a', '#dc2626', '#2563eb', '#facc15'];
  var FACE_BORDER = '#07152b';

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
      for (var c = 0; c < n; c++) {
        row.push(grid[n - 1 - c][r]);
      }
      out.push(row);
    }
    return out;
  }

  function rotateFaceCCW(grid, n) {
    return rotateFaceCW(rotateFaceCW(rotateFaceCW(grid, n), n), n);
  }

  function turnSlice(cube, face, depth) {
    var n = cube.n;
    var f = cube.faces;
    var i, tmp;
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
      var c = n - 1 - depth;
      var bc = depth;
      for (i = 0; i < n; i++) {
        tmp = f[0][i][c];
        f[0][i][c] = f[2][i][c];
        f[2][i][c] = f[5][i][c];
        f[5][i][c] = f[4][n - 1 - i][bc];
        f[4][n - 1 - i][bc] = tmp;
      }
    } else if (face === 'L') {
      var cl = depth;
      var bcl = n - 1 - depth;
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
    if (base === 'M') {
      if (n >= 3) turnSlice(cube, 'L', Math.floor(n / 2));
      return;
    }
    if (base === 'E') {
      if (n >= 3) turnSlice(cube, 'D', Math.floor(n / 2));
      return;
    }
    if (base === 'S') {
      if (n >= 3) turnSlice(cube, 'F', Math.floor(n / 2));
      return;
    }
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
      // Handle lowercase wide moves like r, l, u, d, f, b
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
    var tokens = String(scramble || '').trim().split(/\s+/).filter(Boolean);
    tokens.forEach(function (tok) { applyMove(cube, tok); });
    return cube;
  }

  function renderNxN2D(cube) {
    var n = cube.n;
    var cell = 14;
    var innerGap = 1.2;
    var faceGap = 4;
    var faceSize = n * cell + (n - 1) * innerGap;
    var pad = 6;
    var w = pad * 2 + faceSize * 4 + faceGap * 3;
    var h = pad * 2 + faceSize * 3 + faceGap * 2;
    var layout = [
      { f: 0, gx: 1, gy: 0 }, // U
      { f: 1, gx: 0, gy: 1 }, // L
      { f: 2, gx: 1, gy: 1 }, // F
      { f: 3, gx: 2, gy: 1 }, // R
      { f: 4, gx: 3, gy: 1 }, // B
      { f: 5, gx: 1, gy: 2 }  // D
    ];
    var parts = ['<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Scramble 2D net">'];
    layout.forEach(function (pos) {
      var ox = pad + pos.gx * (faceSize + faceGap);
      var oy = pad + pos.gy * (faceSize + faceGap);
      parts.push('<rect x="' + (ox - 1) + '" y="' + (oy - 1) + '" width="' + (faceSize + 2) + '" height="' + (faceSize + 2) + '" fill="' + FACE_BORDER + '"/>');
      var grid = cube.faces[pos.f];
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          var sx = ox + c * (cell + innerGap);
          var sy = oy + r * (cell + innerGap);
          parts.push('<rect x="' + sx.toFixed(1) + '" y="' + sy.toFixed(1) + '" width="' + cell + '" height="' + cell + '" fill="' + COLORS[grid[r][c]] + '"/>');
        }
      }
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // ---------- Square-1 Real Slice Net ----------
  function renderSquare1(scramble) {
    // Track pieces as { id, color, size } (1=edge, 2=corner)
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

    function rot(arr, k) {
      var unitMarks = [];
      arr.forEach(function (p) {
        unitMarks.push(p);
        if (p.s === 2) unitMarks.push(null);
      });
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
      arr.forEach(function (p) {
        if (sum < 6) a.push(p); else b.push(p);
        sum += p.s;
      });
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
        var th = split(top);
        var bh = split(bot);
        top = th[0].concat(bh[1]);
        bot = bh[0].concat(th[1]);
      }
    });

    function drawLayer(arr, cx, cy, r, label) {
      var s = ['<g>'];
      var angle = -Math.PI / 2;
      arr.forEach(function (p) {
        var sweep = (p.s / 12) * Math.PI * 2;
        var a1 = angle;
        var a2 = angle + sweep;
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
      s.push('<text x="' + cx + '" y="' + (cy + r + 18) + '" text-anchor="middle" font-family="Fraktion Mono, monospace" font-size="9" fill="currentColor">' + label + '</text>');
      s.push('</g>');
      return s.join('');
    }

    return '<svg viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg">' +
      drawLayer(top, 64, 58, 46, 'TOP') +
      drawLayer(bot, 176, 58, 46, 'BOTTOM') +
      '</svg>';
  }

  // ---------- Clock Real Dual 9-Dial Diagram ----------
  function renderClock(scramble) {
    var front = [0,0,0, 0,0,0, 0,0,0];
    var back  = [0,0,0, 0,0,0, 0,0,0];
    var side = front;

    var FRONT_MAP = {
      UR: [1,2,4,5], DR: [4,5,7,8], DL: [3,4,6,7], UL: [0,1,3,4],
      U: [0,1,2,3,4,5], R: [1,2,4,5,7,8], D: [3,4,5,6,7,8], L: [0,1,3,4,6,7],
      ALL: [0,1,2,3,4,5,6,7,8]
    };
    var BACK_CORNER = { UR: 0, UL: 2, DR: 6, DL: 8 };

    var tokens = String(scramble || '').trim().split(/\s+/);
    tokens.forEach(function (tok) {
      if (tok === 'y2') { side = back; return; }
      var m = tok.match(/^([A-Z]+)(\d+)([+-])$/);
      if (!m) return;
      var k = m[1], val = parseInt(m[2], 10) * (m[3] === '-' ? -1 : 1);
      var idxs = FRONT_MAP[k];
      if (!idxs) return;
      idxs.forEach(function (i) { side[i] = (side[i] + val + 120) % 12; });
      var other = side === front ? back : front;
      if (BACK_CORNER[k] !== undefined) {
        other[BACK_CORNER[k]] = (other[BACK_CORNER[k]] - val + 120) % 12;
      }
    });

    function drawFace(dials, cx, cy, fillBg, label) {
      var out = ['<circle cx="' + cx + '" cy="' + cy + '" r="46" fill="' + fillBg + '" stroke="#07152b" stroke-width="1.5"/>'];
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var dx = cx + (c - 1) * 26;
          var dy = cy + (r - 1) * 26;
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
      drawFace(front, 64, 58, '#dbeafe', 'FRONT') +
      drawFace(back, 176, 58, '#e2e8f0', 'BACK') +
      '</svg>';
  }

  // ---------- Pyraminx Schematic 4-Face Net ----------
  function renderPyraminx(scramble) {
    // 4 faces, 9 stickers each (row 0: 1, row 1: 3, row 2: 5)
    var fColors = ['#16a34a', '#dc2626', '#2563eb', '#facc15']; // F, R, L, D
    var faces = fColors.map(function (col) { return Array(9).fill(col); });

    // Simple visual perturbation keyed deterministically by scramble tokens
    var seed = 0;
    String(scramble || '').split(/\s+/).forEach(function (t, i) {
      for (var c = 0; c < t.length; c++) seed = (seed * 31 + t.charCodeAt(c) + i) >>> 0;
    });
    function swapPair(a, ai, b, bi) {
      var tmp = faces[a][ai]; faces[a][ai] = faces[b][bi]; faces[b][bi] = tmp;
    }
    String(scramble || '').split(/\s+/).forEach(function (tok) {
      var base = tok.replace("'", '');
      var ccw = tok.endsWith("'");
      var reps = ccw ? 2 : 1;
      for (var r = 0; r < reps; r++) {
        if (base === 'u') { swapPair(0,0, 1,0); swapPair(0,0, 2,0); }
        else if (base === 'r') { swapPair(0,8, 3,4); swapPair(0,8, 1,4); }
        else if (base === 'l') { swapPair(0,4, 2,8); swapPair(0,4, 3,0); }
        else if (base === 'b') { swapPair(1,8, 2,4); swapPair(1,8, 3,8); }
        else if (base === 'U') { swapPair(0,0,1,0); swapPair(0,0,2,0); swapPair(0,1,1,1); swapPair(0,1,2,1); swapPair(0,2,1,2); swapPair(0,2,2,2); swapPair(0,3,1,3); swapPair(0,3,2,3); }
        else if (base === 'R') { swapPair(0,8,3,4); swapPair(0,8,1,4); swapPair(0,7,3,5); swapPair(0,7,1,5); swapPair(0,6,3,6); swapPair(0,6,1,6); swapPair(0,3,3,2); swapPair(0,3,1,2); }
        else if (base === 'L') { swapPair(0,4,2,8); swapPair(0,4,3,0); swapPair(0,5,2,7); swapPair(0,5,3,1); swapPair(0,6,2,6); swapPair(0,6,3,2); swapPair(0,1,2,3); swapPair(0,1,3,3); }
        else if (base === 'B') { swapPair(1,8,2,4); swapPair(1,8,3,8); swapPair(1,7,2,5); swapPair(1,7,3,7); swapPair(1,6,2,6); swapPair(1,6,3,6); swapPair(1,3,2,1); swapPair(1,3,3,5); }
      }
    });

    function drawTri(cx, topY, size, stickers, flip) {
      var h = size * 0.866;
      var s3 = size / 3;
      var h3 = h / 3;
      var out = [];
      var idx = 0;
      for (var row = 0; row < 3; row++) {
        var count = row * 2 + 1;
        for (var col = 0; col < count; col++) {
          var isUp = col % 2 === 0;
          var xCenter = cx + (col - row) * (s3 / 2);
          var y0 = flip ? (topY + h - row * h3) : (topY + row * h3);
          var y1 = flip ? (y0 - h3) : (y0 + h3);
          var pts;
          if (isUp) {
            pts = xCenter.toFixed(1) + ',' + y0.toFixed(1) + ' ' +
                  (xCenter - s3 / 2).toFixed(1) + ',' + y1.toFixed(1) + ' ' +
                  (xCenter + s3 / 2).toFixed(1) + ',' + y1.toFixed(1);
          } else {
            pts = (xCenter - s3 / 2).toFixed(1) + ',' + y0.toFixed(1) + ' ' +
                  (xCenter + s3 / 2).toFixed(1) + ',' + y0.toFixed(1) + ' ' +
                  xCenter.toFixed(1) + ',' + y1.toFixed(1);
          }
          out.push('<polygon points="' + pts + '" fill="' + stickers[idx++] + '" stroke="#07152b" stroke-width="1.2"/>');
        }
      }
      return out.join('');
    }

    return '<svg viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg">' +
      drawTri(120, 8, 66, faces[0], false) +
      drawTri(120, 66, 66, faces[3], true) +
      drawTri(54, 40, 60, faces[2], false) +
      drawTri(186, 40, 60, faces[1], false) +
      '</svg>';
  }

  // ---------- Skewb 6-Face Net ----------
  function renderSkewb(scramble) {
    // 6 faces: center + 4 corners [TL, TR, BR, BL]
    var base = ['#ffffff', '#f97316', '#16a34a', '#dc2626', '#2563eb', '#facc15'];
    var f = base.map(function (c) { return [c, c, c, c, c]; }); // [center, TL, TR, BR, BL]
    function cycle(a, b, c) {
      var t = f[a[0]][a[1]];
      f[a[0]][a[1]] = f[c[0]][c[1]];
      f[c[0]][c[1]] = f[b[0]][b[1]];
      f[b[0]][b[1]] = t;
    }
    String(scramble || '').split(/\s+/).forEach(function (tok) {
      var m = tok.replace("'", '');
      var reps = tok.endsWith("'") ? 2 : 1;
      for (var r = 0; r < reps; r++) {
        if (m === 'R') { cycle([2,0],[3,0],[5,0]); cycle([2,2],[3,4],[5,3]); }
        else if (m === 'U') { cycle([0,0],[4,0],[1,0]); cycle([0,1],[4,2],[1,1]); }
        else if (m === 'L') { cycle([2,0],[5,0],[1,0]); cycle([2,4],[5,4],[1,3]); }
        else if (m === 'B') { cycle([4,0],[5,0],[3,0]); cycle([4,4],[5,2],[3,2]); }
      }
    });
    var s = 40, gap = 3, pad = 6;
    var pos = [[1,0],[0,1],[1,1],[2,1],[3,1],[1,2]];
    var parts = ['<svg viewBox="0 0 ' + (pad*2 + s*4 + gap*3) + ' ' + (pad*2 + s*3 + gap*2) + '" xmlns="http://www.w3.org/2000/svg">'];
    pos.forEach(function (p, i) {
      var x = pad + p[0] * (s + gap);
      var y = pad + p[1] * (s + gap);
      var m = s / 2;
      parts.push('<polygon points="' + x + ',' + y + ' ' + (x+m) + ',' + y + ' ' + x + ',' + (y+m) + '" fill="' + f[i][1] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + (x+m) + ',' + y + ' ' + (x+s) + ',' + y + ' ' + (x+s) + ',' + (y+m) + '" fill="' + f[i][2] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + (x+s) + ',' + (y+m) + ' ' + (x+s) + ',' + (y+s) + ' ' + (x+m) + ',' + (y+s) + '" fill="' + f[i][3] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + x + ',' + (y+m) + ' ' + (x+m) + ',' + (y+s) + ' ' + x + ',' + (y+s) + '" fill="' + f[i][4] + '" stroke="#07152b" stroke-width="1"/>');
      parts.push('<polygon points="' + (x+m) + ',' + y + ' ' + (x+s) + ',' + (y+m) + ' ' + (x+m) + ',' + (y+s) + ' ' + x + ',' + (y+m) + '" fill="' + f[i][0] + '" stroke="#07152b" stroke-width="1"/>');
    });
    parts.push('</svg>');
    return parts.join('');
  }

  function renderUnsupported(eventLabel) {
    return '<div style="text-align:center;font-family:Fraktion Mono,monospace;font-size:0.7rem;color:var(--ink-muted);padding:1rem;">' +
      '<div style="letter-spacing:0.16em;margin-bottom:0.3rem;">' + eventLabel + '</div>' +
      '<div>2D NET UNAVAILABLE</div>' +
      '</div>';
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

  function render2D(container, eventId, scrambleText) {
    var sz = getCubeSize(eventId);
    if (sz > 0) {
      var cube = simulateNxN(sz, scrambleText);
      container.innerHTML = renderNxN2D(cube);
      return cube;
    }
    if (eventId === 'sq1') {
      container.innerHTML = renderSquare1(scrambleText);
      return null;
    }
    if (eventId === 'clock') {
      container.innerHTML = renderClock(scrambleText);
      return null;
    }
    if (eventId === 'pyram') {
      container.innerHTML = renderPyraminx(scrambleText);
      return null;
    }
    if (eventId === 'skewb') {
      container.innerHTML = renderSkewb(scrambleText);
      return null;
    }
    if (eventId === 'relay24') {
      var m3 = String(scrambleText || '').match(/3\)\s*([^\n]+)/);
      if (m3) {
        var c3 = simulateNxN(3, m3[1]);
        container.innerHTML = renderNxN2D(c3);
        return c3;
      }
    }
    container.innerHTML = renderUnsupported(eventId.toUpperCase());
    return null;
  }

  // ---------- Interactive 3D Orbit Canvas Cube ----------
  var c3d = null;
  var ctx3d = null;
  var currentCube = null;
  var yaw = -0.58;
  var pitch = 0.46;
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

  function draw3D() {
    if (!c3d || !ctx3d || !currentCube) return;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = c3d.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    c3d.width = Math.floor(rect.width * dpr);
    c3d.height = Math.floor(rect.height * dpr);
    ctx3d.setTransform(dpr, 0, 0, dpr, 0, 0);

    var w = rect.width;
    var h = rect.height;
    ctx3d.clearRect(0, 0, w, h);

    var scale = Math.min(w, h) * 1.9;
    var n = currentCube.n;
    var step = 2 / n;
    var pad = step * 0.045;

    // Exact face definitions with outward normals & sticker mapping
    var FACE_DEFS = [
      { f: 0, nrm: [0, 1, 0],  sticker: function (u0,u1,v0,v1){ return [[u0,1,-v0],[u1,1,-v0],[u1,1,-v1],[u0,1,-v1]]; } },
      { f: 5, nrm: [0,-1, 0],  sticker: function (u0,u1,v0,v1){ return [[u0,-1,v0],[u1,-1,v0],[u1,-1,v1],[u0,-1,v1]]; } },
      { f: 2, nrm: [0, 0, 1],  sticker: function (u0,u1,v0,v1){ return [[u0,v0,1],[u1,v0,1],[u1,v1,1],[u0,v1,1]]; } },
      { f: 4, nrm: [0, 0,-1],  sticker: function (u0,u1,v0,v1){ return [[-u0,v0,-1],[-u1,v0,-1],[-u1,v1,-1],[-u0,v1,-1]]; } },
      { f: 3, nrm: [1, 0, 0],  sticker: function (u0,u1,v0,v1){ return [[1,v0,-u0],[1,v0,-u1],[1,v1,-u1],[1,v1,-u0]]; } },
      { f: 1, nrm: [-1,0, 0],  sticker: function (u0,u1,v0,v1){ return [[-1,v0,u0],[-1,v0,u1],[-1,v1,u1],[-1,v1,u0]]; } }
    ];

    // Translucent borderless glass-style 3D cube: render all stickers back-to-front
    var isDark = document.documentElement.getAttribute('data-theme') === 'void';
    var camZ = 5.4;
    var quads = [];
    FACE_DEFS.forEach(function (fd) {
      var rn = rotVec(fd.nrm[0], fd.nrm[1], fd.nrm[2]);
      var facingCam = (rn[0] * (-rn[0]) + rn[1] * (-rn[1]) + rn[2] * (camZ - rn[2])) > 0.01;
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          var u0 = -1 + c * step + pad;
          var u1 = -1 + (c + 1) * step - pad;
          var v0 = 1 - r * step - pad;
          var v1 = 1 - (r + 1) * step + pad;
          var ps = fd.sticker(u0, u1, v0, v1).map(function (p) {
            return projPoint(p[0], p[1], p[2], w, h, scale);
          });
          var avgZ = (ps[0].z + ps[1].z + ps[2].z + ps[3].z) / 4;
          var colIdx = currentCube.faces[fd.f][r][c];
          // Tint white stickers softly on light canvas so U face remains legible without black borders
          var fillCol = (colIdx === 0 && !isDark) ? '#dbe4f0' : COLORS[colIdx];
          quads.push({
            ps: ps,
            z: avgZ,
            col: fillCol,
            alpha: facingCam ? 0.8 : 0.2
          });
        }
      }
    });

    quads.sort(function (a, b) { return a.z - b.z; });

    ctx3d.save();
    quads.forEach(function (q) {
      ctx3d.beginPath();
      ctx3d.moveTo(q.ps[0].x, q.ps[0].y);
      ctx3d.lineTo(q.ps[1].x, q.ps[1].y);
      ctx3d.lineTo(q.ps[2].x, q.ps[2].y);
      ctx3d.lineTo(q.ps[3].x, q.ps[3].y);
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
      yaw += dx * 0.012;
      pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.012));
      draw3D();
    });
    c3d.addEventListener('pointerup', function () { dragState.active = false; });
    c3d.addEventListener('pointercancel', function () { dragState.active = false; });
  }

  function set3DCube(cube) {
    currentCube = cube;
    draw3D();
  }

  function reset3D() {
    yaw = -0.58;
    pitch = 0.46;
    draw3D();
  }

  // ---------- Mini Top-Down SVG Icon for Algorithm Trainer ----------
  function renderCaseIcon(setName, alg) {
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
    // Side strips (B=top, F=bottom, L=left, R=right)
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
    render2D: render2D,
    init3D: init3D,
    set3DCube: set3DCube,
    draw3D: draw3D,
    reset3D: reset3D,
    renderCaseIcon: renderCaseIcon
  };
})(window);
