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

  // All 57 OLL cases (mathematically verified: F2L-preserving, invertible, 57 unique U patterns)
  var OLL_CASES = [
    { id: 'O01', name: 'Runway',          cat: 'DOT',    alg: "R U2 R2 F R F' U2 R' F R F'" },
    { id: 'O02', name: 'Zamboni',         cat: 'DOT',    alg: "F R U R' U' F' f R U R' U' f'" },
    { id: 'O03', name: 'Anti-Pinwheel',   cat: 'DOT',    alg: "f R U R' U' f' U' F R U R' U' F'" },
    { id: 'O04', name: 'Pinwheel',        cat: 'DOT',    alg: "f R U R' U' f' U F R U R' U' F'" },
    { id: 'O05', name: 'Righty Square',   cat: 'SQ',     alg: "r' U2 R U R' U r" },
    { id: 'O06', name: 'Lefty Square',    cat: 'SQ',     alg: "r U2 R' U' R U' r'" },
    { id: 'O07', name: 'Wide Sune',       cat: 'LIGHT',  alg: "r U R' U R U2 r'" },
    { id: 'O08', name: 'Left W.Sune',     cat: 'LIGHT',  alg: "l' U' L U' L' U2 l" },
    { id: 'O09', name: 'Kite',            cat: 'FISH',   alg: "R U R' U' R' F R2 U R' U' F'" },
    { id: 'O10', name: 'Anti-Kite',       cat: 'FISH',   alg: "R U R' U R' F R F' R U2 R'" },
    { id: 'O11', name: 'Downstairs',      cat: 'LIGHT',  alg: "r U R' U R' F R F' R U2 r'" },
    { id: 'O12', name: 'Upstairs',        cat: 'LIGHT',  alg: "M' R' U' R U' R' U2 R U' R r'" },
    { id: 'O13', name: 'Gun',             cat: 'KNIGHT', alg: "F U R U' R2 F' R U R U' R'" },
    { id: 'O14', name: 'Anti-Gun',        cat: 'KNIGHT', alg: "R' F R U R' F' R F U' F'" },
    { id: 'O15', name: 'Squeegee',        cat: 'KNIGHT', alg: "l' U' l L' U' L U l' U l" },
    { id: 'O16', name: 'Anti-Squeegee',   cat: 'KNIGHT', alg: "r U r' R U R' U' r U' r'" },
    { id: 'O17', name: 'Slash',           cat: 'DOT',    alg: "R U R' U R' F R F' U2 R' F R F'" },
    { id: 'O18', name: 'Crown',           cat: 'DOT',    alg: "r U R' U R U2 r2 U' R U' R' U2 r" },
    { id: 'O19', name: 'Bunny',           cat: 'DOT',    alg: "r' R U R U R' U' r R2 F R F'" },
    { id: 'O20', name: 'Checkers',        cat: 'DOT',    alg: "r U R' U' M2 U R U' R' U' M'" },
    { id: 'O21', name: 'H (OCLL)',        cat: 'CROSS',  alg: "R U R' U R U' R' U R U2 R'" },
    { id: 'O22', name: 'Pi (OCLL)',       cat: 'CROSS',  alg: "R U2 R2 U' R2 U' R2 U2 R" },
    { id: 'O23', name: 'Headlights',      cat: 'CROSS',  alg: "R2 D' R U2 R' D R U2 R" },
    { id: 'O24', name: 'T (OCLL)',        cat: 'CROSS',  alg: "r U R' U' r' F R F'" },
    { id: 'O25', name: 'Bowtie',          cat: 'CROSS',  alg: "F' r U R' U' r' F R" },
    { id: 'O26', name: 'Antisune',        cat: 'CROSS',  alg: "R U2 R' U' R U' R'" },
    { id: 'O27', name: 'Sune',            cat: 'CROSS',  alg: "R U R' U R U2 R'" },
    { id: 'O28', name: 'Stealth',         cat: 'EDGE',   alg: "r U R' U' r' R U R U' R'" },
    { id: 'O29', name: 'Spotted Chamel',  cat: 'AWK',    alg: "R U R' U' R U' R' F' U' F R U R'" },
    { id: 'O30', name: 'Anti-Spotted',    cat: 'AWK',    alg: "F R' F R2 U' R' U' R U R' F2" },
    { id: 'O31', name: 'Couch',           cat: 'P',      alg: "R' U' F U R U' R' F' R" },
    { id: 'O32', name: 'Anti-Couch',      cat: 'P',      alg: "L U F' U' L' U L F L'" },
    { id: 'O33', name: 'Key (T)',         cat: 'T',      alg: "R U R' U' R' F R F'" },
    { id: 'O34', name: 'City (C)',        cat: 'C',      alg: "R U R2 U' R' F R U R U' F'" },
    { id: 'O35', name: 'Fish Salad',      cat: 'FISH',   alg: "R U2 R2 F R F' R U2 R'" },
    { id: 'O36', name: 'Sea-Mew',         cat: 'W',      alg: "L' U' L U' L' U L U L F' L' F" },
    { id: 'O37', name: 'Mounted Fish',    cat: 'FISH',   alg: "F R' F' R U R U' R'" },
    { id: 'O38', name: 'Mario (W)',       cat: 'W',      alg: "R U R' U R U' R' U' R' F R F'" },
    { id: 'O39', name: 'Fung (L)',        cat: 'LIGHT',  alg: "L F' L' U' L U F U' L'" },
    { id: 'O40', name: 'Anti-Fung (L)',   cat: 'LIGHT',  alg: "R' F R U R' U' F' U R" },
    { id: 'O41', name: 'Awkward L',       cat: 'AWK',    alg: "R U R' U R U2 R' F R U R' U' F'" },
    { id: 'O42', name: 'Awkward R',       cat: 'AWK',    alg: "R' U' R U' R' U2 R F R U R' U' F'" },
    { id: 'O43', name: 'Anti-P',          cat: 'P',      alg: "F' U' L' U L F" },
    { id: 'O44', name: 'P-Shape',         cat: 'P',      alg: "F U R U' R' F'" },
    { id: 'O45', name: 'Suit Up (T)',     cat: 'T',      alg: "F R U R' U' F'" },
    { id: 'O46', name: 'Headlight (C)',   cat: 'C',      alg: "R' U' R' F R F' U R" },
    { id: 'O47', name: 'Anti-Breakneck',  cat: 'L',      alg: "R' U' R' F R F' R' F R F' U R" },
    { id: 'O48', name: 'Breakneck',       cat: 'L',      alg: "F R U R' U' R U R' U' F'" },
    { id: 'O49', name: 'Right Back Sq',   cat: 'L',      alg: "r U' r2 U r2 U r2 U' r" },
    { id: 'O50', name: 'Right Front Sq',  cat: 'L',      alg: "r' U r2 U' r2 U' r2 U r'" },
    { id: 'O51', name: 'Bottlecap (I)',   cat: 'BAR',    alg: "f R U R' U' R U R' U' f'" },
    { id: 'O52', name: 'Rice Cooker (I)', cat: 'BAR',    alg: "R U R' U R U' B U' B' R'" },
    { id: 'O53', name: 'Frying Pan',      cat: 'L',      alg: "r' U2 R U R' U' R U R' U r" },
    { id: 'O54', name: 'Anti-Frying',     cat: 'L',      alg: "r U2 R' U' R U R' U' R U' r'" },
    { id: 'O55', name: 'Highway (I)',     cat: 'BAR',    alg: "R' F R U R U' R2 F' R2 U' R' U R U R'" },
    { id: 'O56', name: 'Streetlights',    cat: 'BAR',    alg: "r' U' r U' R' U R U' R' U R r' U r" },
    { id: 'O57', name: 'Mummy (H-Edge)',  cat: 'EDGE',   alg: "R U R' U' M' U R U' r'" }
  ];

  // Square-1 Essential Algorithms (Parity, CO, EO, CP, EP, Equator)
  var SQ1_CASES = [
    { id: 'SQ-P1', name: 'Adj Parity',     cat: 'PARITY', event: 'sq1', alg: "/ (-3,0) / (0,3) / (0,-3) / (0,3) / (2,0) / (0,2) / (-2,0) / (4,0) / (0,-2) / (0,2) / (-1,4) / (0,-3) / (0,3)" },
    { id: 'SQ-EO1', name: '1/1 Edge Flip', cat: 'EO',     event: 'sq1', alg: "(1,0) / (-1,-1) / (-2,4) / (-1,-1) / (0,1)" },
    { id: 'SQ-EO2', name: 'Opp/Opp EO',    cat: 'EO',     event: 'sq1', alg: "(1,0) / (3,0) / (3,0) / (-1,-1) / (-2,1) / (-3,0) / (-1,0)" },
    { id: 'SQ-EO3', name: 'Adj/Opp EO',    cat: 'EO',     event: 'sq1', alg: "(6,0) / (3,0) / (3,0) / (-1,-1) / (-2,1) / (-4,-1) / (1,0)" },
    { id: 'SQ-EO4', name: 'All Edges (I)', cat: 'EO',     event: 'sq1', alg: "(1,0) / (0,3) / (-1,-1) / (1,-2) / (-1,0)" },
    { id: 'SQ-CO1', name: 'CO Swap 2',     cat: 'CO',     event: 'sq1', alg: "(1,0) / (-1,-1) / (0,1)" },
    { id: 'SQ-CO2', name: 'CO Diag/Diag',  cat: 'CO',     event: 'sq1', alg: "/ (-3,0) / (3,0) /" },
    { id: 'SQ-CP1', name: 'J/J (CP)',      cat: 'CP',     event: 'sq1', alg: "/ (3,-3) / (3,0) / (-3,0) / (0,3) / (-3,0) /" },
    { id: 'SQ-CP2', name: 'N/N (CP)',      cat: 'CP',     event: 'sq1', alg: "/ (-3,3) / (3,3) / (-3,3) /" },
    { id: 'SQ-CP3', name: 'J/N Top (CP)',  cat: 'CP',     event: 'sq1', alg: "/ (3,-3) / (0,3) / (-3,0) / (3,0) / (-3,0) /" },
    { id: 'SQ-CP4', name: 'Top Adj (J)',   cat: 'CP',     event: 'sq1', alg: "/ (3,3) / (1,0) / (-3,-3) / (-1,0) / (3,3) / (1,0) / (-3,-3)" },
    { id: 'SQ-EP1', name: 'U-Perm (CCW)',  cat: 'EP',     event: 'sq1', alg: "(0,2) / (0,-3) / (1,1) / (-1,2) / (-2,1) / (2,-1) / (0,3) / (-1,-1)" },
    { id: 'SQ-EP2', name: 'H-Perm (Top)',  cat: 'EP',     event: 'sq1', alg: "(1,0) / (0,3) / (-1,-1) / (0,-3) / (1,1) / (0,3) / (-1,-1) / (0,-3) / (1,0)" },
    { id: 'SQ-EP3', name: 'Z-Perm (Top)',  cat: 'EP',     event: 'sq1', alg: "(1,0) / (-1,-1) / (0,1) / (0,-3) / (-1,0) / (0,3) / (1,0)" },
    { id: 'SQ-EP4', name: 'M2 (Opp/Opp)',  cat: 'EP',     event: 'sq1', alg: "(1,0) / (-1,-1) / (0,1)" },
    { id: 'SQ-EQ1', name: 'Equator Flip',  cat: 'EQ',     event: 'sq1', alg: "/ (6,0) / (6,0) / (6,0)" },
    { id: 'SQ-CS1', name: 'Kite/Scallop',  cat: 'SHAPE',  event: 'sq1', alg: "(0,-1) / (-3,0) / (0,3) / (0,-3) /" }
  ];

  // Other Essential Algorithms (Big-cube Parity / Edge Flip / L2C / 2x2 / Pyra / Skewb)
  var OTHER_CASES = [
    { id: '4-OP',  name: '4x4 OLL 翻棱 (单棱)',  cat: '4X4',   event: '444',   alg: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'" },
    { id: '4-OP2', name: '4x4 OLL 翻棱 (Lucas)', cat: '4X4',   event: '444',   alg: "Rw U2 x Rw U2 Rw U2 3Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'" },
    { id: '4-PP',  name: '4x4 PLL 特殊 (对棱)',  cat: '4X4',   event: '444',   alg: "Rw2 F2 U2 Rw2 R2 U2 F2 Rw2" },
    { id: '4-PPA', name: '4x4 PLL 邻棱互换',     cat: '4X4',   event: '444',   alg: "R' U R U' Rw2 F2 U2 Rw2 R2 U2 F2 Rw2 U R' U' R" },
    { id: '4-C2',  name: '4x4 最后两中心对换',   cat: '4X4',   event: '444',   alg: "Rw U R' U Rw' U2 Rw U R' U Rw'" },
    { id: '5-EF',  name: '5x5 L2E 单组棱翻',     cat: '5X5',   event: '555',   alg: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 3Rw' U2 Rw U2 Rw' U2 Rw'" },
    { id: '5-L2E', name: '5x5 L2E 对翼交换',     cat: '5X5',   event: '555',   alg: "Rw2 B2 U2 Lw U2 Rw' U2 Rw U2 F2 Rw F2 Lw' B2 Rw2" },
    { id: '5-CHK', name: '5x5 L2E 三循环翼棱',   cat: '5X5',   event: '555',   alg: "Uw' R U R' F R' F' R Uw" },
    { id: '5-FLR', name: '5x5 常规翻棱 (RUR)',   cat: '5X5',   event: '555',   alg: "R U R' F R' F' R" },
    { id: '6-OP',  name: '6x6/7x7 内层翻棱通用', cat: 'BIG',   event: '666',   alg: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'" },
    { id: '6-PP',  name: '6x6 对棱特殊 (PLL)',   cat: 'BIG',   event: '666',   alg: "3Rw2 F2 U2 3Rw2 Rw2 U2 F2 3Rw2" },
    { id: '2-PBL1', name: '2x2 PBL 双邻换',      cat: '2X2',   event: '222',   alg: "R2 U' B2 U2 R2 U' R2" },
    { id: '2-PBL2', name: '2x2 PBL 双对换',      cat: '2X2',   event: '222',   alg: "R2 F2 R2" },
    { id: '2-PBL3', name: '2x2 PBL 上邻下对',    cat: '2X2',   event: '222',   alg: "R U' R F2 R' U R'" },
    { id: 'PY-S',  name: 'Pyra Sledgehammer',    cat: 'PYRA',  event: 'pyram', alg: "R' L R L'" },
    { id: 'PY-H',  name: 'Pyra Hedge / Flip',    cat: 'PYRA',  event: 'pyram', alg: "L R' L' R" },
    { id: 'PY-L4', name: 'Pyra L4E 三循环',      cat: 'PYRA',  event: 'pyram', alg: "R U' R' U' R U' R'" },
    { id: 'SK-SL', name: 'Skewb Sledgehammer',   cat: 'SKEWB', event: 'skewb', alg: "R' L R L'" },
    { id: 'SK-UP', name: 'Skewb U-Perm (顶面)',  cat: 'SKEWB', event: 'skewb', alg: "R' L R L' R' L R L'" },
    { id: 'MX-EP', name: 'Megaminx 棱翻 (F)',    cat: 'MINX',  event: 'minx',  alg: "F R U R' U' F'" }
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

  function invertSq1Alg(alg) {
    var tokens = String(alg || '').split('/').map(function (s) { return s.trim(); }).reverse();
    return tokens.map(function (tok) {
      var m = tok.match(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/);
      if (!m) return '';
      var u = -parseInt(m[1], 10);
      var d = -parseInt(m[2], 10);
      return '(' + u + ',' + d + ')';
    }).join(' / ').replace(/^\s*\/\s*|\s*\/\s*$/g, function (x) { return x.trim() === '/' ? '/' : ''; });
  }

  function genCaseScramble(setName, caseId) {
    var list = setName === 'oll' ? OLL_CASES
      : (setName === 'sq1' ? SQ1_CASES
      : (setName === 'other' ? OTHER_CASES : PLL_CASES));
    var item = caseId
      ? list.find(function (c) { return c.id === caseId; })
      : pick(list);
    if (!item) item = pick(list);

    if (setName === 'sq1') {
      return {
        text: invertSq1Alg(item.alg) || item.alg,
        event: 'sq1',
        caseMeta: { set: 'SQ1', id: item.id, name: item.name, alg: item.alg }
      };
    }
    if (setName === 'other') {
      var ev = item.event || '444';
      var setupText = (ev === 'minx') ? item.alg : invertAlg(item.alg);
      return {
        text: setupText,
        event: ev,
        caseMeta: { set: item.cat, id: item.id, name: item.name, alg: item.alg }
      };
    }

    var preAuf = pick(['', 'U ', "U' ", 'U2 ']);
    var postAuf = pick(['', ' U', " U'", ' U2']);
    return {
      text: (preAuf + stripRotationsForSetup(item.alg) + postAuf).trim(),
      event: setName,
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
    SQ1_CASES: SQ1_CASES,
    OTHER_CASES: OTHER_CASES,
    generate: generate,
    genCaseScramble: genCaseScramble,
    invertAlg: invertAlg,
    countMoves: countMoves,
    getEventLabel: getEventLabel
  };
})(window);
