/**
 * Renderer - procedural canvas artwork for the imperial terrace garden.
 * All visuals are drawn with the Canvas 2D API (no external image assets).
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var P = JA.PALETTE;

  var Renderer = {};

  Renderer.drawSky = function (ctx, w, h) {
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, P.skyTop);
    grad.addColorStop(0.55, P.skyMid);
    grad.addColorStop(1, P.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft moon / jade glow behind the terrace.
    var glow = ctx.createRadialGradient(w * 0.72, h * 0.26, 10, w * 0.72, h * 0.26, 260);
    glow.addColorStop(0, 'rgba(108, 230, 184, 0.26)');
    glow.addColorStop(0.45, 'rgba(108, 230, 184, 0.08)');
    glow.addColorStop(1, 'rgba(108, 230, 184, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  };

  function drawRidge(ctx, points, color, w, h) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (var i = 0; i < points.length; i++) {
      ctx.lineTo(points[i][0] * w, points[i][1] * h);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  Renderer.drawMountains = function (ctx, w, h) {
    drawRidge(
      ctx,
      [[0, 0.66], [0.12, 0.5], [0.24, 0.6], [0.38, 0.42], [0.52, 0.57], [0.66, 0.36], [0.8, 0.55], [0.92, 0.44], [1, 0.58]],
      P.mountainFar,
      w,
      h
    );
    drawRidge(
      ctx,
      [[0, 0.76], [0.16, 0.62], [0.3, 0.71], [0.47, 0.55], [0.62, 0.7], [0.78, 0.58], [1, 0.72]],
      P.mountainMid,
      w,
      h
    );
    drawRidge(
      ctx,
      [[0, 0.84], [0.2, 0.75], [0.42, 0.82], [0.64, 0.73], [0.84, 0.81], [1, 0.76]],
      P.mountainNear,
      w,
      h
    );

    // Drifting valley mist.
    var mist = ctx.createLinearGradient(0, h * 0.68, 0, h * 0.9);
    mist.addColorStop(0, 'rgba(155, 224, 196, 0)');
    mist.addColorStop(0.5, P.mist);
    mist.addColorStop(1, 'rgba(155, 224, 196, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.68, w, h * 0.22);
  };

  Renderer.drawTerrace = function (ctx, w, h) {
    var y = h * 0.84;
    var grad = ctx.createLinearGradient(0, y, 0, h);
    grad.addColorStop(0, P.terraceEdge);
    grad.addColorStop(0.12, P.terrace);
    grad.addColorStop(1, P.stoneDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, h - y);

    ctx.strokeStyle = P.goldDim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    // Subtle carved stone tiles.
    ctx.strokeStyle = 'rgba(232, 204, 134, 0.1)';
    ctx.lineWidth = 1;
    for (var i = 1; i < 9; i++) {
      var x = (w / 9) * i;
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x - 26, h);
      ctx.stroke();
    }
  };

  Renderer.drawWindStreaks = function (ctx, streaks, w, h) {
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < streaks.length; i++) {
      var s = streaks[i];
      var grad = ctx.createLinearGradient(s.x - s.length, s.y, s.x, s.y);
      grad.addColorStop(0, 'rgba(188, 240, 216, 0)');
      grad.addColorStop(1, 'rgba(188, 240, 216, ' + s.alpha.toFixed(3) + ')');
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x - s.length, s.y + Math.sin(s.phase) * 4);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * Draw the signature jade anemometer assembly:
   * stone pedestal, jade tablet, brass hub, and four spinning cups.
   */
  Renderer.drawAnemometer = function (ctx, cx, cy, angle, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Glow behind the rotor.
    var glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 150);
    glow.addColorStop(0, 'rgba(108, 230, 184, 0.24)');
    glow.addColorStop(1, 'rgba(108, 230, 184, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.fill();

    // Outer calibration ring with tick marks.
    ctx.strokeStyle = P.goldDim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();
    for (var t = 0; t < 24; t++) {
      var a = (t / 24) * Math.PI * 2;
      var inner = t % 6 === 0 ? 106 : 112;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
      ctx.stroke();
    }

    // Stone support column down to the terrace.
    ctx.fillStyle = P.stone;
    ctx.fillRect(-9, 14, 18, 150);
    ctx.fillStyle = P.stoneDark;
    ctx.fillRect(3, 14, 6, 150);
    ctx.fillStyle = P.stone;
    ctx.beginPath();
    ctx.moveTo(-42, 164);
    ctx.lineTo(42, 164);
    ctx.lineTo(30, 150);
    ctx.lineTo(-30, 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = P.goldDim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Spinning rotor arms and jade cups.
    ctx.save();
    ctx.rotate(angle);
    for (var i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(92, 0);
      ctx.stroke();

      var cupGrad = ctx.createLinearGradient(78, -22, 108, 20);
      cupGrad.addColorStop(0, P.jadeBright);
      cupGrad.addColorStop(1, P.jadeDark);
      ctx.fillStyle = cupGrad;
      ctx.beginPath();
      ctx.arc(96, 0, 20, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.lineTo(96, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Center jade tablet and brass hub.
    ctx.fillStyle = P.jadeDark;
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = P.jadeBright;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  JA.Renderer = Renderer;
})(window);
