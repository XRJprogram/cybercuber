/* ============================================================================
 * CHRONO // Interactive Vertical Wave-Relief Background Canvas
 * Faithful to xrjprogram.github.io homepage vertical scanline relief aesthetic
 * ============================================================================ */
(function (global) {
  'use strict';

  var Chrono = global.Chrono = global.Chrono || {};

  var canvas = null;
  var ctx = null;
  var rafId = null;
  var enabled = true;
  var paused = false;
  var width = 0;
  var height = 0;
  var dpr = 1;
  var time = 0;
  var mouse = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
  var lastMouse = { x: -9999, y: -9999 };
  var ripples = [];
  var strokeBase = 'rgba(7, 21, 43, 0.08)';
  var strokeAccent = 'rgba(37, 99, 235, 0.24)';

  function refreshColors() {
    var cs = getComputedStyle(document.documentElement);
    strokeBase = (cs.getPropertyValue('--wave-stroke') || 'rgba(7,21,43,0.08)').trim();
    strokeAccent = (cs.getPropertyValue('--wave-accent') || 'rgba(37,99,235,0.22)').trim();
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    width = global.innerWidth;
    height = global.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addRipple(x, y) {
    ripples.push({ x: x, y: y, r: 0, alpha: 0.9 });
    if (ripples.length > 5) ripples.shift();
  }

  function render() {
    if (!enabled || !canvas || !ctx) return;
    if (!paused) {
      time += 0.012;
      mouse.vx *= 0.92;
      mouse.vy *= 0.92;
    }

    ctx.clearRect(0, 0, width, height);

    var gap = Math.max(16, Math.round(width / 76));
    var rows = 26;
    var yStep = height / (rows - 1);

    // Update ripples
    for (var ri = ripples.length - 1; ri >= 0; ri--) {
      var rp = ripples[ri];
      if (!paused) {
        rp.r += 4.2;
        rp.alpha *= 0.975;
      }
      if (rp.alpha < 0.03 || rp.r > Math.max(width, height)) {
        ripples.splice(ri, 1);
      }
    }

    ctx.lineWidth = 1;

    for (var x = gap * 0.5; x < width; x += gap) {
      var maxDisp = 0;
      var pts = [];
      for (var r = 0; r < rows; r++) {
        var y = r * yStep;
        // Subtle harmonic vertical scanline undulation
        var nx = x * 0.0045;
        var ny = y * 0.0042;
        var dx = Math.sin(nx * 2.1 + time * 0.9 + Math.cos(ny * 2.4 - time * 0.6)) * 4.5;

        // Cursor relief interaction
        if (mouse.active) {
          var mx = x - mouse.x;
          var my = y - mouse.y;
          var dist = Math.sqrt(mx * mx + my * my);
          if (dist < 170) {
            var force = (1 - dist / 170);
            var wave = Math.sin(dist * 0.065 - time * 3.2) * force * force;
            dx += wave * 18 + mouse.vx * force * 0.35;
            if (Math.abs(dx) > maxDisp) maxDisp = Math.abs(dx);
          }
        }

        // Expanding ripple rings
        for (var k = 0; k < ripples.length; k++) {
          var rip = ripples[k];
          var rx = x - rip.x;
          var ry = y - rip.y;
          var rd = Math.sqrt(rx * rx + ry * ry);
          var ring = Math.abs(rd - rip.r);
          if (ring < 46) {
            var rf = (1 - ring / 46) * rip.alpha;
            dx += Math.sin((rd - rip.r) * 0.14) * rf * 14;
            if (Math.abs(dx) > maxDisp) maxDisp = Math.abs(dx);
          }
        }

        pts.push(x + dx, y);
      }

      ctx.strokeStyle = maxDisp > 8.5 ? strokeAccent : strokeBase;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (var p = 2; p < pts.length; p += 2) {
        ctx.lineTo(pts[p], pts[p + 1]);
      }
      ctx.stroke();
    }

    if (!paused) {
      rafId = requestAnimationFrame(render);
    }
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    if (!enabled || paused) {
      if (enabled && canvas) render(); // draw one calm static frame
      return;
    }
    rafId = requestAnimationFrame(render);
  }

  function init(el) {
    canvas = el;
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    refreshColors();
    resize();

    global.addEventListener('resize', resize);
    global.addEventListener('pointermove', function (e) {
      if (lastMouse.x > -1000) {
        mouse.vx = Math.max(-24, Math.min(24, (e.clientX - lastMouse.x)));
        mouse.vy = Math.max(-24, Math.min(24, (e.clientY - lastMouse.y)));
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      lastMouse.x = e.clientX;
      lastMouse.y = e.clientY;
      mouse.active = true;
    }, { passive: true });
    global.addEventListener('pointerdown', function (e) {
      if (!paused && enabled) addRipple(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener('mouseleave', function () {
      mouse.active = false;
    });

    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paused = true;
    }
    startLoop();
  }

  Chrono.background = {
    init: init,
    refreshColors: function () { refreshColors(); if (paused && enabled) render(); },
    setEnabled: function (v) {
      enabled = !!v;
      if (canvas) canvas.style.display = enabled ? 'block' : 'none';
      if (enabled) startLoop();
      else if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    },
    setPaused: function (v) {
      paused = !!v;
      startLoop();
    },
    pulseCenter: function () {
      if (enabled && !paused) addRipple(width * 0.5, height * 0.5);
    }
  };
})(window);
