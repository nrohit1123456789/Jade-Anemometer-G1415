/**
 * Renderer - procedural 2D artwork for the ancient imperial terrace garden.
 * Layered flat-shaded vector style with jade, carved stone and imperial gold.
 * All visuals are drawn with the Canvas 2D API (no external image assets).
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var P = JA.PALETTE;
  var W = JA.VIEW.width;
  var H = JA.VIEW.height;

  var Renderer = {};

  /* --------------------------- drawing helpers --------------------------- */

  function polygon(ctx, points, fill, stroke, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.5;
      ctx.stroke();
    }
  }

  function line(ctx, x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function roundedRect(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.5;
      ctx.stroke();
    }
  }

  function glow(ctx, x, y, radius, inner, outer) {
    var g = ctx.createRadialGradient(x, y, 2, x, y, radius);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer || 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ------------------------------ sky ------------------------------------ */

  Renderer.drawSky = function (ctx, w, h, time) {
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, P.skyTop);
    grad.addColorStop(0.32, P.skyUpper);
    grad.addColorStop(0.68, P.skyMid);
    grad.addColorStop(1, P.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Deterministic star field (twinkles gently, never jitters).
    for (var i = 0; i < 54; i++) {
      var sx = ((i * 197 + 53) % 1237) / 1237 * w;
      var sy = ((i * 89 + 17) % 311) / 311 * (h * 0.48);
      var twinkle = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.3 + i * 1.7));
      ctx.fillStyle = 'rgba(229, 249, 231, ' + twinkle.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, i % 7 === 0 ? 1.7 : 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jade moon with layered halo and delicate rim.
    var mx = w * 0.76;
    var my = h * 0.18;
    var pulse = 1 + 0.04 * Math.sin(time * 0.7);
    glow(ctx, mx, my, 210 * pulse, P.moonGlow);
    glow(ctx, mx, my, 105 * pulse, 'rgba(233, 247, 223, 0.18)');
    ctx.fillStyle = P.moon;
    ctx.beginPath();
    ctx.arc(mx, my, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(124, 240, 195, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Subtle crater wash for a hand-painted look.
    ctx.fillStyle = 'rgba(146, 206, 180, 0.22)';
    ctx.beginPath();
    ctx.arc(mx - 12, my - 8, 11, 0, Math.PI * 2);
    ctx.arc(mx + 14, my + 12, 7, 0, Math.PI * 2);
    ctx.arc(mx + 6, my - 18, 5, 0, Math.PI * 2);
    ctx.fill();
  };

  Renderer.drawClouds = function (ctx, clouds, w) {
    ctx.save();
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      ctx.fillStyle = 'rgba(132, 208, 180, ' + c.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.scale * 120, c.scale * 15, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.scale * 58, c.y + 5, c.scale * 66, c.scale * 11, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.scale * 70, c.y + 3, c.scale * 74, c.scale * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  /* --------------------------- mountains --------------------------------- */

  function drawRidge(ctx, points, color, w, h, shift, rim) {
    ctx.beginPath();
    ctx.moveTo(-40, h);
    for (var i = 0; i < points.length; i++) {
      ctx.lineTo(points[i][0] * w + shift, points[i][1] * h);
    }
    ctx.lineTo(w + 40, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (rim) {
      ctx.beginPath();
      for (var j = 0; j < points.length; j++) {
        var px = points[j][0] * w + shift;
        var py = points[j][1] * h;
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = P.mountainRim;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  Renderer.drawMountains = function (ctx, w, h, parallax, time) {
    var px = parallax || 0;
    drawRidge(
      ctx,
      [[0, 0.60], [0.10, 0.45], [0.21, 0.56], [0.36, 0.35], [0.50, 0.53], [0.65, 0.31], [0.79, 0.51], [0.91, 0.40], [1.05, 0.55]],
      P.mountainFar,
      w,
      h,
      px * 0.25,
      true
    );
    drawRidge(
      ctx,
      [[0, 0.70], [0.14, 0.56], [0.28, 0.66], [0.45, 0.49], [0.60, 0.64], [0.76, 0.52], [0.90, 0.61], [1.05, 0.67]],
      P.mountainMid,
      w,
      h,
      px * 0.55,
      true
    );
    drawRidge(
      ctx,
      [[0, 0.79], [0.18, 0.68], [0.38, 0.77], [0.58, 0.66], [0.78, 0.75], [1.05, 0.70]],
      P.mountainNear,
      w,
      h,
      px * 0.9,
      false
    );

    // Drifting valley mist ribbons between the ridges.
    for (var i = 0; i < 3; i++) {
      var my = h * (0.61 + i * 0.075);
      var drift = Math.sin(time * 0.25 + i * 1.8) * 28 + px * (0.3 + i * 0.2);
      var grad = ctx.createLinearGradient(0, my - 22, 0, my + 26);
      grad.addColorStop(0, 'rgba(155, 224, 196, 0)');
      grad.addColorStop(0.5, i === 1 ? 'rgba(155, 224, 196, 0.16)' : 'rgba(155, 224, 196, 0.10)');
      grad.addColorStop(1, 'rgba(155, 224, 196, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(w * 0.5 + drift, my, w * 0.62, 24 + i * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /* ----------------------- distant imperial garden ----------------------- */

  function drawPagoda(ctx, x, baseY, scale, color, trim) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);
    // Stone foundation
    polygon(ctx, [[-34, 0], [34, 0], [28, -12], [-28, -12]], color);
    for (var tier = 0; tier < 3; tier++) {
      var y = -12 - tier * 34;
      var half = 26 - tier * 5;
      // Body
      ctx.fillStyle = color;
      ctx.fillRect(-half + 4, y - 26, (half - 4) * 2, 26);
      // Upturned eaves
      polygon(
        ctx,
        [[-half - 12, y - 24], [half + 12, y - 24], [half + 4, y - 30], [0, y - 39], [-half - 4, y - 30]],
        color,
        trim,
        1
      );
      line(ctx, -half - 12, y - 24, half + 12, y - 24, trim, 1);
    }
    // Spire
    line(ctx, 0, -114, 0, -134, trim, 2);
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(0, -136, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBamboo(ctx, x, baseY, scale, sway) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);
    ctx.strokeStyle = 'rgba(18, 58, 48, 0.85)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (var i = 0; i < 5; i++) {
      var ox = (i - 2) * 16;
      var height = 75 + (i % 3) * 24;
      ctx.beginPath();
      ctx.moveTo(ox, 0);
      ctx.quadraticCurveTo(ox + sway * 6, -height * 0.5, ox + sway * 12, -height);
      ctx.stroke();
      // Leaves
      ctx.fillStyle = 'rgba(26, 78, 62, 0.85)';
      for (var j = 1; j <= 3; j++) {
        var ly = -height * (j / 4);
        var lx = ox + sway * 9 * (j / 4);
        polygon(ctx, [[lx, ly], [lx + 18, ly - 8], [lx + 10, ly + 2]], ctx.fillStyle);
        polygon(ctx, [[lx, ly], [lx - 16, ly - 10], [lx - 8, ly + 2]], ctx.fillStyle);
      }
    }
    ctx.restore();
  }

  Renderer.drawDistantGarden = function (ctx, w, h, time) {
    var wallY = h * 0.70;
    // Distant pagodas perched beyond the garden wall.
    drawPagoda(ctx, 120, wallY + 6, 0.85, '#0c2a24', 'rgba(232, 204, 134, 0.30)');
    drawPagoda(ctx, 1160, wallY + 6, 0.72, '#0c2a24', 'rgba(232, 204, 134, 0.28)');

    // Garden wall with tiled coping.
    ctx.fillStyle = P.wall;
    ctx.fillRect(0, wallY, w, 62);
    polygon(ctx, [[0, wallY], [w, wallY], [w, wallY - 6], [0, wallY - 6]], P.wallCap, P.goldDim, 1);
    for (var x = 0; x < w; x += 32) {
      line(ctx, x, wallY - 6, x + 12, wallY - 14, 'rgba(232, 204, 134, 0.22)', 1);
      line(ctx, x + 12, wallY - 14, x + 24, wallY - 6, 'rgba(232, 204, 134, 0.22)', 1);
    }
    // Moon gate silhouette in the far wall.
    ctx.strokeStyle = P.goldDim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, wallY + 46, 36, Math.PI, 0);
    ctx.stroke();

    var sway = Math.sin(time * 0.8) * 0.6;
    drawBamboo(ctx, 62, wallY + 48, 1.05, sway);
    drawBamboo(ctx, 1218, wallY + 48, 1.0, -sway);
    drawBamboo(ctx, 185, wallY + 44, 0.72, sway * 0.8);
    drawBamboo(ctx, 1095, wallY + 44, 0.70, -sway * 0.8);
  };

  /* ------------------------ wind streaks --------------------------------- */

  Renderer.drawWindStreaks = function (ctx, streaks) {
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

  /* --------------------------- stone terraces ---------------------------- */

  function drawBalustrade(ctx, x1, x2, y, spacing, height) {
    // Horizontal stone rails
    ctx.fillStyle = P.stone;
    ctx.fillRect(x1, y - height, x2 - x1, 8);
    ctx.fillStyle = P.stoneLight;
    ctx.fillRect(x1, y - height, x2 - x1, 2);
    ctx.fillStyle = P.stoneDark;
    ctx.fillRect(x1, y - 7, x2 - x1, 7);
    line(ctx, x1, y - 7, x2, y - 7, P.goldDim, 1);

    // Jade-inlaid stone posts
    for (var x = x1; x <= x2 + 1; x += spacing) {
      ctx.fillStyle = P.stone;
      ctx.fillRect(x - 6, y - height - 8, 12, height + 8);
      ctx.fillStyle = P.jadeMid;
      ctx.fillRect(x - 2, y - height + 2, 4, height - 12);
      polygon(ctx, [[x - 8, y - height - 8], [x + 8, y - height - 8], [x, y - height - 17]], P.stoneLight, P.goldDim, 1);
    }
  }

  function drawStairs(ctx, cx, topY, bottomY, topW, bottomW, steps) {
    for (var i = 0; i < steps; i++) {
      var t0 = i / steps;
      var t1 = (i + 1) / steps;
      var y0 = topY + (bottomY - topY) * t0;
      var y1 = topY + (bottomY - topY) * t1;
      var w0 = topW + (bottomW - topW) * t0;
      var w1 = topW + (bottomW - topW) * t1;
      polygon(
        ctx,
        [[cx - w0 / 2, y0], [cx + w0 / 2, y0], [cx + w1 / 2, y1], [cx - w1 / 2, y1]],
        i % 2 === 0 ? P.terraceTop : P.terraceFront,
        'rgba(9, 28, 24, 0.55)',
        1
      );
      line(ctx, cx - w1 / 2, y1, cx + w1 / 2, y1, P.goldDim, 0.8);
    }
    // Flanking carved cheek walls
    polygon(
      ctx,
      [[cx - topW / 2 - 16, topY], [cx - topW / 2, topY], [cx - bottomW / 2, bottomY], [cx - bottomW / 2 - 22, bottomY]],
      P.stone,
      P.goldDim,
      1
    );
    polygon(
      ctx,
      [[cx + topW / 2, topY], [cx + topW / 2 + 16, topY], [cx + bottomW / 2 + 22, bottomY], [cx + bottomW / 2, bottomY]],
      P.stone,
      P.goldDim,
      1
    );
  }

  Renderer.drawTerraces = function (ctx, w, h) {
    // Far upper terrace (y = 500..560)
    ctx.fillStyle = P.terraceEdge;
    ctx.fillRect(0, 500, w, 60);
    ctx.fillStyle = P.terraceFront;
    ctx.fillRect(0, 530, w, 30);
    line(ctx, 0, 500, w, 500, P.goldDim, 2);
    drawBalustrade(ctx, 0, w, 500, 84, 26);

    // Main calibration terrace (y = 560..622)
    var mainGrad = ctx.createLinearGradient(0, 552, 0, 620);
    mainGrad.addColorStop(0, P.terraceTop);
    mainGrad.addColorStop(1, P.terraceFront);
    ctx.fillStyle = mainGrad;
    ctx.fillRect(0, 552, w, 70);
    line(ctx, 0, 552, w, 552, P.gold, 2);
    // Carved geometric frieze along the front face
    ctx.fillStyle = P.stoneDark;
    ctx.fillRect(0, 596, w, 26);
    for (var fx = 20; fx < w; fx += 40) {
      polygon(ctx, [[fx, 601], [fx + 12, 609], [fx, 617], [fx - 12, 609]], P.jadeDark, P.goldDim, 0.8);
      ctx.fillStyle = P.jadeBright;
      ctx.beginPath();
      ctx.arc(fx, 609, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Front promenade (y = 620..720)
    var frontGrad = ctx.createLinearGradient(0, 620, 0, h);
    frontGrad.addColorStop(0, P.terraceEdge);
    frontGrad.addColorStop(0.25, P.terraceDark);
    frontGrad.addColorStop(1, P.stoneDeep);
    ctx.fillStyle = frontGrad;
    ctx.fillRect(0, 620, w, h - 620);
    line(ctx, 0, 620, w, 620, P.goldDim, 1.5);

    // Perspective paving lines on the front promenade.
    ctx.strokeStyle = 'rgba(232, 204, 134, 0.10)';
    ctx.lineWidth = 1;
    for (var i = 1; i < 11; i++) {
      var x = (w / 11) * i;
      ctx.beginPath();
      ctx.moveTo(x, 622);
      ctx.lineTo(x + (x - w / 2) * 0.28, h);
      ctx.stroke();
    }
    for (var py = 652; py < h; py += 32) {
      line(ctx, 0, py, w, py, 'rgba(232, 204, 134, 0.08)', 1);
    }

    // Central stairs link the main terrace to the front promenade (drawn last).
    drawStairs(ctx, w * 0.5, 590, 648, 130, 190, 4);
  };

  /* -------------------------- jade decorations --------------------------- */

  Renderer.drawJadeLantern = function (ctx, x, y, scale, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    var flicker = 0.9 + 0.1 * Math.sin(time * 4.2 + x * 0.03);
    glow(ctx, 0, -56, 74 * flicker, P.lanternGlow);

    // Stone pedestal and column
    polygon(ctx, [[-20, 0], [20, 0], [15, -10], [-15, -10]], P.stone, P.goldDim, 1);
    ctx.fillStyle = P.stone;
    ctx.fillRect(-6, -42, 12, 32);
    ctx.fillStyle = P.stoneLight;
    ctx.fillRect(-6, -42, 3, 32);

    // Lantern housing with warm paper glow and jade frame
    roundedRect(ctx, -14, -70, 28, 28, 4, 'rgba(255, 216, 148, 0.85)', P.jadeDark, 2);
    roundedRect(ctx, -9, -65, 18, 18, 2, 'rgba(255, 240, 200, 0.9)');
    line(ctx, 0, -70, 0, -42, P.jadeDark, 2);
    line(ctx, -14, -56, 14, -56, P.jadeDark, 1.5);
    // Upturned roof
    polygon(ctx, [[-24, -72], [24, -72], [14, -80], [0, -88], [-14, -80]], P.stone, P.gold, 1.5);
    ctx.fillStyle = P.jadeBright;
    ctx.beginPath();
    ctx.arc(0, -90, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  Renderer.drawJadeObelisk = function (ctx, x, y, scale, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    glow(ctx, 0, -62, 56, 'rgba(108, 230, 184, 0.16)');

    // Tiered stone plinth
    polygon(ctx, [[-24, 0], [24, 0], [19, -12], [-19, -12]], P.stone, P.goldDim, 1);
    polygon(ctx, [[-18, -12], [18, -12], [14, -22], [-14, -22]], P.stoneDark, P.goldDim, 1);

    // Faceted jade tablet
    var shimmer = 0.85 + 0.15 * Math.sin(time * 1.6 + x * 0.01);
    var grad = ctx.createLinearGradient(-14, -100, 14, -22);
    grad.addColorStop(0, P.jadeBright);
    grad.addColorStop(0.45, P.jadeMid);
    grad.addColorStop(1, P.jadeDark);
    polygon(ctx, [[-13, -22], [13, -22], [10, -96], [0, -108], [-10, -96]], grad, P.gold, 1.6);
    // Carved vertical glyph channel
    ctx.globalAlpha = shimmer;
    line(ctx, 0, -92, 0, -32, 'rgba(245, 241, 228, 0.55)', 2);
    for (var gy = -84; gy <= -40; gy += 14) {
      line(ctx, -5, gy, 5, gy, 'rgba(245, 241, 228, 0.45)', 1.5);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  Renderer.drawLotusPond = function (ctx, x, y, w, h, time) {
    ctx.save();
    // Carved stone basin rim
    roundedRect(ctx, x - 8, y - 8, w + 16, h + 16, 10, P.stone, P.goldDim, 1.5);
    var water = ctx.createLinearGradient(x, y, x, y + h);
    water.addColorStop(0, P.waterLight);
    water.addColorStop(1, P.waterDeep);
    roundedRect(ctx, x, y, w, h, 6, water, P.jadeDark, 1.5);

    // Moon reflection and ripples
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    glow(ctx, x + w * 0.64, y + h * 0.35, 34, 'rgba(233, 247, 223, 0.18)');
    for (var r = 0; r < 4; r++) {
      var ry = y + 14 + r * 18 + Math.sin(time * 1.2 + r) * 2;
      line(ctx, x + 24 + r * 12, ry, x + w - 24 - r * 12, ry, 'rgba(124, 240, 195, 0.14)', 1);
    }
    // Jade lily pads and lotus blossoms
    for (var i = 0; i < 5; i++) {
      var lx = x + 36 + i * ((w - 72) / 4) + Math.sin(time * 0.7 + i) * 2;
      var ly = y + 22 + (i % 2) * 26;
      ctx.fillStyle = P.jadeDark;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15, 7, 0, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(lx, ly);
      ctx.fill();
      ctx.strokeStyle = P.jadeMid;
      ctx.lineWidth = 1;
      ctx.stroke();
      if (i % 2 === 0) {
        polygon(ctx, [[lx - 6, ly - 2], [lx, ly - 11], [lx + 6, ly - 2]], '#f7d9de', P.goldDim, 0.7);
        polygon(ctx, [[lx - 4, ly - 2], [lx, ly - 8], [lx + 4, ly - 2]], '#fff1e6');
      }
    }
    ctx.restore();
    ctx.restore();
  };

  Renderer.drawJadeDecorations = function (ctx, w, h, time) {
    // Pair of jade obelisks flanking the central stairs.
    Renderer.drawJadeObelisk(ctx, 512, 648, 0.85, time);
    Renderer.drawJadeObelisk(ctx, 768, 648, 0.85, time);

    // Warm lanterns at the terrace corners.
    Renderer.drawJadeLantern(ctx, 84, 642, 1.05, time);
    Renderer.drawJadeLantern(ctx, 1196, 642, 1.05, time);
    Renderer.drawJadeLantern(ctx, 392, 552, 0.72, time + 1.1);
    Renderer.drawJadeLantern(ctx, 888, 552, 0.72, time + 2.4);

    // Lotus pond and jade tablet planter in the foreground.
    Renderer.drawLotusPond(ctx, 150, 654, 230, 48, time);
    Renderer.drawLotusPond(ctx, 900, 654, 230, 48, time);

    // Foreground carved balustrade with jade inlay.
    drawBalustrade(ctx, 0, w, 716, 92, 22);
  };

  /* ------------------------------ towers --------------------------------- */

  /**
   * Jade-tablet anemometer: engraved direction dial + four wind-driven cups.
   * `spin` drives cup rotation; `angle` (0-90 deg) drives the direction vane,
   * dial needle and gust response so player input is immediately visible.
   */
  Renderer.drawRotor = function (ctx, radius, spin, glowStrength, options) {
    var opt = options || {};
    var angle = Math.max(0, Math.min(90, opt.angle || 0));
    var wind = opt.wind !== undefined ? opt.wind : 50;
    var calibrated = Boolean(opt.calibrated);
    var tilt = opt.tilt || 0;
    var accent = opt.accent || P.jadeBright;
    var seal = opt.seal || '';
    var r = radius;

    if (glowStrength) {
      glow(ctx, 0, 0, r * 1.7, 'rgba(108, 230, 184, ' + glowStrength + ')');
    }

    // Engraved octagonal jade tablet behind the cups.
    var plate = [];
    for (var p = 0; p < 8; p++) {
      var pa = (p / 8) * Math.PI * 2 + Math.PI / 8;
      plate.push([Math.cos(pa) * r * 1.34, Math.sin(pa) * r * 1.34]);
    }
    var jadeGrad = ctx.createLinearGradient(-r, -r, r, r);
    jadeGrad.addColorStop(0, P.jadeDark);
    jadeGrad.addColorStop(0.55, '#0e4135');
    jadeGrad.addColorStop(1, P.stoneDeep);
    polygon(ctx, plate, jadeGrad, P.goldDim, 1.5);
    ctx.strokeStyle = 'rgba(124, 240, 195, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
    ctx.stroke();

    // Engraved 0-90 degree calibration track (NW quadrant) with 10-degree ticks.
    var startA = Math.PI;
    var sweep = Math.PI * 0.5;
    ctx.strokeStyle = 'rgba(232, 204, 134, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, startA, startA + sweep);
    ctx.stroke();
    for (var d = 0; d <= 90; d += 10) {
      var ta = startA + sweep * (d / 90);
      var tickInner = r * (d % 30 === 0 ? 0.90 : 0.96);
      line(ctx, Math.cos(ta) * tickInner, Math.sin(ta) * tickInner, Math.cos(ta) * r * 1.04, Math.sin(ta) * r * 1.04, P.goldDim, d % 30 === 0 ? 1.4 : 0.9);
    }
    // Highlighted green live band around the player's chosen direction.
    var needleA = startA + sweep * (angle / 90);
    ctx.strokeStyle = calibrated ? P.jadeBright : P.gold;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, needleA - 0.08, needleA + 0.08);
    ctx.stroke();

    // Fixed "N" and "E" cardinal engravings at the ends of the arc.
    ctx.fillStyle = P.goldDim;
    ctx.font = '700 ' + Math.round(r * 0.22) + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', -r * 1.04, -r * 0.16);
    ctx.fillText('E', r * 0.16, -r * 1.04);

    // Wind-speed motion arcs scale with live wind pressure.
    var trailAlpha = Math.min(0.38, 0.06 + wind / 260);
    ctx.strokeStyle = 'rgba(124, 240, 195, ' + trailAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1.5;
    for (var a = 0; a < 3; a++) {
      var aa = spin - 0.28 - a * 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.66 + a * 0.09), aa, aa + 0.42);
      ctx.stroke();
    }

    // Directional vane: arrow points along the selected bearing, tail opposite.
    ctx.save();
    ctx.rotate(needleA);
    polygon(ctx, [[r * 0.96, 0], [r * 0.62, -r * 0.13], [r * 0.62, r * 0.13]], P.gold, P.stoneDeep, 0.8);
    line(ctx, -r * 0.52, 0, r * 0.66, 0, P.gold, 2);
    polygon(ctx, [[-r * 0.58, -r * 0.10], [-r * 0.58, r * 0.10], [-r * 0.76, 0]], P.goldDeep);
    ctx.restore();

    // Four-cup rotor driven by wind speed; cups show concave jade interior.
    ctx.save();
    ctx.rotate(spin + tilt * 0.35);
    for (var i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      line(ctx, 0, 0, r * 0.80, 0, P.gold, 2.6);
      var cupGrad = ctx.createLinearGradient(r * 0.62, -r * 0.2, r * 1.00, r * 0.2);
      cupGrad.addColorStop(0, accent);
      cupGrad.addColorStop(0.55, opt.inlay || P.jadeMid);
      cupGrad.addColorStop(1, P.jadeDark);
      ctx.fillStyle = cupGrad;
      ctx.beginPath();
      ctx.arc(r * 0.86, 0, r * 0.21, -Math.PI * 0.58, Math.PI * 0.58);
      ctx.lineTo(r * 0.86, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Interior hollow highlight makes rotation direction legible.
      ctx.fillStyle = 'rgba(6, 33, 27, 0.55)';
      ctx.beginPath();
      ctx.arc(r * 0.84, 0, r * 0.11, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.lineTo(r * 0.84, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Central jade bearing cap and compass label for the selected direction.
    ctx.fillStyle = P.jadeDark;
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = calibrated ? P.jadeBright : accent;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.10, 0, Math.PI * 2);
    ctx.fill();
    if (opt.showLabel) {
      ctx.fillStyle = P.gold;
      ctx.font = '700 ' + Math.round(r * 0.25) + 'px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((seal ? seal + ' · ' : '') + JA.compassLabel(angle), 0, r * 1.28);
    }
    ctx.textAlign = 'start';
  };

  /** Standalone signature anemometer (kept for reuse / decorative centerpiece). */
  Renderer.drawAnemometer = function (ctx, cx, cy, angle, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale || 1, scale || 1);
    ctx.fillStyle = P.stone;
    ctx.fillRect(-9, 14, 18, 150);
    polygon(ctx, [[-42, 164], [42, 164], [30, 150], [-30, 150]], P.stone, P.goldDim, 1.5);
    Renderer.drawRotor(ctx, 92, angle, 0.22, { angle: 45, wind: 55 });
    ctx.restore();
  };

  Renderer.drawTower = function (ctx, tower, time) {
    ctx.save();
    ctx.translate(tower.x, tower.y);
    ctx.scale(tower.scale, tower.scale);

    // Ground shadow
    ctx.fillStyle = P.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 4, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stepped stone plinth with gold trim
    polygon(ctx, [[-62, 0], [62, 0], [54, -14], [-54, -14]], P.stoneDark, P.goldDim, 1.2);
    polygon(ctx, [[-50, -14], [50, -14], [44, -28], [-44, -28]], P.stone, P.goldDim, 1.2);
    line(ctx, -44, -28, 44, -28, P.gold, 1.2);

    // Tapered carved stone column
    var body = ctx.createLinearGradient(-34, -150, 34, -28);
    body.addColorStop(0, P.stoneLight);
    body.addColorStop(0.5, P.stone);
    body.addColorStop(1, P.stoneDark);
    polygon(ctx, [[-40, -28], [40, -28], [32, -148], [-32, -148]], body, P.goldDim, 1.2);
    // Vertical jade inlay channels and carved horizontal bands
    ctx.fillStyle = P.jadeDark;
    ctx.fillRect(-20, -140, 7, 108);
    ctx.fillRect(13, -140, 7, 108);
    ctx.fillStyle = P.jadeBright;
    ctx.fillRect(-18, -140, 2, 108);
    ctx.fillRect(15, -140, 2, 108);
    line(ctx, -37, -64, 37, -64, P.goldDim, 1);
    line(ctx, -34, -112, 34, -112, P.goldDim, 1);

    // Wind-speed gauge tablet mounted on the column face.
    var gx = 0;
    var gy = -88;
    var status = JA.Puzzle.readingOf(tower);
    var gaugeColors = { green: P.jadeBright, yellow: P.gold, red: '#e87e71' };
    var gaugeColor = gaugeColors[status.level];
    roundedRect(ctx, gx - 26, gy - 21, 52, 40, 5, P.stoneDeep, gaugeColor, 1.4);

    // Semicircular 0-100 kt scale with target green band (±1.5 kt).
    var dialY = gy + 7;
    var dialR = 16;
    ctx.strokeStyle = 'rgba(232, 204, 134, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, dialY, dialR, Math.PI, 0);
    ctx.stroke();
    var cal = JA.CALIBRATION;
    var greenStart = Math.PI + Math.PI * Math.max(0, (tower.target - cal.greenTolerance) / 100);
    var greenEnd = Math.PI + Math.PI * Math.min(1, (tower.target + cal.greenTolerance) / 100);
    ctx.strokeStyle = P.jadeBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(gx, dialY, dialR, greenStart, greenEnd);
    ctx.stroke();
    // Needle follows the exact calculated wind speed.
    var needle = Math.PI + Math.PI * status.fraction;
    line(ctx, gx, dialY, gx + Math.cos(needle) * 13, dialY + Math.sin(needle) * 13, gaugeColor, 2);
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.arc(gx, dialY, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Live numeric wind reading and target engraved beneath the dial.
    ctx.fillStyle = gaugeColor;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(status.speed) + ' / ' + Math.round(status.target) + ' kt', gx, gy + 17);
    ctx.textAlign = 'start';

    // Imperial eave cap with upturned corners
    polygon(ctx, [[-58, -146], [58, -146], [46, -156], [0, -170], [-46, -156]], P.stoneDark, P.gold, 1.6);
    polygon(ctx, [[-52, -148], [52, -148], [42, -154], [0, -164], [-42, -154]], P.wallCap);
    line(ctx, -58, -146, 58, -146, P.gold, 1.5);
    ctx.fillStyle = P.jadeBright;
    ctx.beginPath();
    ctx.arc(0, -172, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Hanging jade wind chimes from both eave corners
    for (var s = -1; s <= 1; s += 2) {
      var swing = Math.sin(time * 1.4 + tower.angle + s) * 3;
      var cxp = s * 48;
      line(ctx, cxp, -146, cxp + swing, -130, P.goldDim, 1);
      roundedRect(ctx, cxp + swing - 3, -130, 6, 13, 2, P.jadeMid, P.goldDim, 0.8);
    }

    // Individual tower seal engraved on the plinth front.
    var asm = tower.assembly || JA.ASSEMBLIES[0];
    var assemblyIndex = JA.ASSEMBLIES.indexOf(asm);
    ctx.fillStyle = P.stoneDeep;
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = asm.accent;
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(assemblyIndex >= 0 ? assemblyIndex + 1 : 1), 0, -4.5);
    ctx.textAlign = 'start';

    // Rotor mast, engraved 0-90 degree dial and wind-driven jade anemometer.
    var dialY = -(asm.mast - 16);
    var rotorY = -asm.mast;
    ctx.fillStyle = asm.inlay || P.goldDeep;
    ctx.fillRect(-3, dialY, 6, 22);
    var towerWind = JA.Puzzle.speedOf(tower);
    var dialAngle = Math.max(0, Math.min(90, tower.angle)) / 90 * Math.PI * 0.5;
    ctx.strokeStyle = P.goldDim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, dialY, 15, Math.PI, Math.PI * 1.5);
    ctx.stroke();
    for (var a = 0; a <= 90; a += 15) {
      var tickA = Math.PI + Math.PI * 0.5 * (a / 90);
      line(ctx, Math.cos(tickA) * 11, dialY + Math.sin(tickA) * 11, Math.cos(tickA) * 15, dialY + Math.sin(tickA) * 15, P.goldDim, 1);
    }
    // Needle shows the player's current direction immediately.
    line(ctx, 0, dialY, Math.cos(Math.PI + dialAngle) * 14, dialY + Math.sin(Math.PI + dialAngle) * 14, tower.calibrated ? P.jadeBright : asm.accent, 2.2);
    ctx.fillStyle = P.gold;
    ctx.beginPath();
    ctx.arc(0, dialY, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, rotorY);
    var rotorSpin = tower.spin !== undefined ? tower.spin + asm.phase : tower.angle + time * tower.speed;
    Renderer.drawRotor(ctx, asm.radius, rotorSpin, tower.calibrated ? 0.34 : 0.20, {
      angle: tower.angle,
      wind: towerWind,
      tilt: tower.tilt || 0,
      calibrated: tower.calibrated,
      accent: asm.accent,
      inlay: asm.inlay,
      seal: asm.seal,
      showLabel: true
    });
    ctx.restore();

    // Impact / brace flash around the anemometer assembly.
    if (tower.hitFlash > 0 || tower.braceFlash > 0) {
      var flashColor = tower.hitFlash > 0 ? '#ff7a6b' : P.jadeBright;
      var flashA = Math.min(1, tower.hitFlash || tower.braceFlash);
      ctx.save();
      ctx.globalAlpha = flashA * 0.75;
      glow(ctx, 0, rotorY, asm.radius + 28,
        tower.hitFlash > 0 ? 'rgba(255, 122, 107, 0.45)' : 'rgba(124, 240, 195, 0.45)');
      ctx.strokeStyle = flashColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, rotorY, asm.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  Renderer.drawTowers = function (ctx, towers, time) {
    for (var i = 0; i < towers.length; i++) Renderer.drawTower(ctx, towers[i], time);
  };

  /** Selection, hover and calibration feedback drawn above the towers. */
  Renderer.drawPlayerIndicators = function (ctx, player, time) {
    var towers = player.game.towers;
    var gaugeColor = { green: P.jadeBright, yellow: P.gold, red: '#e87e71' };

    // Numbered selection badges above every tower (matches number keys 1-6).
    for (var b = 0; b < towers.length; b++) {
      var bt = towers[b];
      var basm = bt.assembly || JA.ASSEMBLIES[0];
      var isSelected = b === player.selectedIndex;
      var bx = bt.x - 56 * bt.scale;
      var by = bt.y - (basm.mast + basm.radius + 12) * bt.scale;
      var bStatus = JA.Puzzle.readingOf(bt);
      if (isSelected) {
        glow(ctx, bx, by, 20, 'rgba(232, 204, 134, 0.45)');
      }
      ctx.fillStyle = isSelected ? P.gold : 'rgba(7, 26, 23, 0.92)';
      ctx.strokeStyle = isSelected ? '#fff3c9' : gaugeColor[bStatus.level];
      ctx.lineWidth = isSelected ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isSelected ? '#06221b' : P.cream;
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(b + 1), bx, by + 4);
      ctx.textAlign = 'start';
      // Tiny gauge-state pip attached to the badge.
      ctx.fillStyle = gaugeColor[bStatus.level];
      ctx.beginPath();
      ctx.arc(bx + 11, by + 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hover outline (soft jade bracket around the tower).
    if (player.hoveredIndex >= 0 && player.hoveredIndex !== player.selectedIndex) {
      var ht = towers[player.hoveredIndex];
      ctx.save();
      ctx.strokeStyle = 'rgba(124, 240, 195, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(ht.x - 60 * ht.scale, ht.y - 250 * ht.scale, 120 * ht.scale, 258 * ht.scale);
      ctx.restore();
    }

    // Calibration badges on every aligned tower.
    for (var i = 0; i < towers.length; i++) {
      var ct = towers[i];
      if (!ct.calibrated) continue;
      var cAsm = ct.assembly || JA.ASSEMBLIES[0];
      var bx = ct.x + 48 * ct.scale;
      var by = ct.y - cAsm.mast * ct.scale;
      glow(ctx, bx, by, 22, 'rgba(124, 240, 195, 0.35)');
      ctx.fillStyle = P.jadeMid;
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#06221b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx - 5, by);
      ctx.lineTo(bx - 1, by + 4);
      ctx.lineTo(bx + 6, by - 4);
      ctx.stroke();
    }

    var tower = player.selected();
    if (!tower) return;
    var windStatus = player.windStatus(tower);
    var state = windStatus.level;
    var accent = gaugeColor[state];
    var pulse = 0.6 + 0.4 * Math.sin(time * 3.5);
    var flash = Math.max(0, Math.min(1, (player.adjustFlash || 0) / JA.CONTROLS.feedbackDuration));

    ctx.save();
    // Immediate ring flare around the rotor whenever the angle changes.
    if (flash > 0) {
      var fAsm = tower.assembly || JA.ASSEMBLIES[0];
      ctx.globalAlpha = flash * 0.75;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2 + flash * 3;
      ctx.beginPath();
      ctx.arc(tower.x, tower.y - fAsm.mast * tower.scale, (fAsm.radius * 1.45 + (1 - flash) * 12) * tower.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Animated dashed gold selection ring at the plinth.
    ctx.strokeStyle = tower.calibrated ? P.jadeBright : P.gold;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 2, 74 * tower.scale, 18 * tower.scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Floating directional chevron above the rotor.
    var tAsm = tower.assembly || JA.ASSEMBLIES[0];
    var ay = tower.y - (tAsm.mast + tAsm.radius + 26) * tower.scale - Math.sin(time * 4) * 4;
    ctx.globalAlpha = pulse;
    polygon(ctx, [[tower.x - 9, ay + 9], [tower.x + 9, ay + 9], [tower.x, ay - 3]], accent);
    ctx.globalAlpha = 1;

    // Selection plaque with live angle, wind speed, target and signed delta.
    var wind = Math.round(windStatus.speed);
    var label = tower.name.toUpperCase() + '  ·  ' + Math.round(tower.angle) + '° ' + JA.compassLabel(tower.angle)
      + '  ·  ' + wind + ' / ' + Math.round(tower.target) + ' kt  (' + JA.Wind.formatDelta(windStatus.delta) + ')';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    var tw = ctx.measureText(label).width;
    var pw = tw + 30;
    var px = Math.max(8, Math.min(W - pw - 8, tower.x - pw / 2));
    var py = tower.y + 14;
    roundedRect(ctx, px, py, pw, 28, 14, 'rgba(7, 26, 23, 0.92)', accent, 1.6 + flash * 1.2);
    ctx.fillStyle = accent;
    ctx.fillText(label, px + 15, py + 18);

    // On-canvas 0-90 angle indicator ribbon with live marker.
    var barX = px + 16;
    var barY = py + 37;
    var barW = pw - 32;
    line(ctx, barX, barY, barX + barW, barY, 'rgba(232, 204, 134, 0.30)', 3);
    var fillW = barW * (Math.max(0, Math.min(90, tower.angle)) / 90);
    line(ctx, barX, barY, barX + fillW, barY, accent, 3.5 + flash * 1.5);
    for (var tick = 0; tick <= 90; tick += 30) {
      var tx = barX + barW * (tick / 90);
      line(ctx, tx, barY - 4, tx, barY + 4, P.goldDim, 1);
    }
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.arc(barX + fillW, barY, 4 + flash * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.goldDim;
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('0°', barX, barY + 15);
    ctx.textAlign = 'center';
    ctx.fillText('45°', barX + barW / 2, barY + 15);
    ctx.textAlign = 'right';
    ctx.fillText('90°', barX + barW, barY + 15);
    ctx.textAlign = 'start';

    // Live adjustment readout near the rotor when dragging / adjusting.
    if (player.state === JA.PLAYER_STATE.ADJUSTING || player.dragging) {
      var readout = Math.round(tower.angle) + '°  →  ' + wind + ' kt  (' + JA.Wind.formatDelta(windStatus.delta) + ')';
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
      var rw = ctx.measureText(readout).width + 24;
      var rx = Math.max(8, Math.min(W - rw - 8, tower.x - rw / 2));
      var ry = tower.y - 236 * tower.scale;
      roundedRect(ctx, rx, ry, rw, 26, 13, 'rgba(7, 26, 23, 0.94)', accent, 1.5);
      ctx.fillStyle = P.cream;
      ctx.fillText(readout, rx + 12, ry + 17);
    }

    // Transient feedback message (calibrated / not aligned).
    if (player.flashMessage) {
      ctx.globalAlpha = Math.min(1, player.flashTimer * 1.5);
      ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      var fw = ctx.measureText(player.flashMessage).width + 30;
      var fx = Math.max(8, Math.min(W - fw - 8, tower.x - fw / 2));
      var fy = tower.y - 282 * tower.scale;
      roundedRect(ctx, fx, fy, fw, 30, 15, 'rgba(7, 26, 23, 0.95)', player.flashMessage.indexOf('calibrated') >= 0 ? P.jadeBright : '#e87e71', 1.5);
      ctx.fillStyle = P.cream;
      ctx.fillText(player.flashMessage, fx + 15, fy + 20);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  /**
   * Stage 1 tutorial bridge linking the two anemometer nodes.
   * Shows both live readings, their difference and the shared target so the
   * player can see the gauges converging as they turn the rotors.
   */
  Renderer.drawLevel1Balance = function (ctx, env) {
    var cfg = env.level1;
    var towers = env.towers;
    if (!cfg || !towers || towers.length !== 2) return;
    var a = towers[0];
    var b = towers[1];
    var sa = JA.Puzzle.readingOf(a);
    var sb = JA.Puzzle.readingOf(b);
    var diff = Math.abs(sa.speed - sb.speed);
    var balanced = a.calibrated && b.calibrated;
    var aligned = sa.level === 'green' && sb.level === 'green';
    var accent = balanced || aligned ? P.jadeBright
      : (sa.level === 'yellow' && sb.level === 'yellow') || diff <= JA.CALIBRATION.yellowTolerance
        ? P.gold : '#e87e71';

    var leftX = a.x + 58 * a.scale;
    var rightX = b.x - 58 * b.scale;
    var endY = a.y - (a.assembly.mast + a.assembly.radius + 30) * a.scale;
    var midX = (leftX + rightX) / 2;
    var apexY = 232;

    ctx.save();
    if (balanced || aligned) glow(ctx, midX, apexY, 120, 'rgba(124, 240, 195, 0.24)');
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = aligned || balanced ? 3 : 2;
    ctx.setLineDash(aligned || balanced ? [] : [8, 6]);
    ctx.lineDashOffset = -env.time * 18;
    ctx.beginPath();
    ctx.moveTo(leftX, endY);
    ctx.quadraticCurveTo(midX, apexY - 55, rightX, endY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Endpoint reading pips tied to each rotor.
    [[leftX, endY, sa], [rightX, endY, sb]].forEach(function (item) {
      var x = item[0], y = item[1], st = item[2];
      var pipColor = st.level === 'green' ? P.jadeBright : st.level === 'yellow' ? P.gold : '#e87e71';
      ctx.fillStyle = '#07201b';
      ctx.strokeStyle = pipColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pipColor;
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(Math.round(st.speed) + '', x, y + 4);
    });

    // Central shared-target plaque.
    var boxW = 306;
    var boxH = 62;
    var boxX = midX - boxW / 2;
    var boxY = apexY - 26;
    roundedRect(ctx, boxX, boxY, boxW, boxH, 14, 'rgba(7, 26, 23, 0.94)', accent, 1.8);
    ctx.textAlign = 'center';
    ctx.fillStyle = P.gold;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(balanced ? 'LESSON COMPLETE · HARMONY RESTORED' : 'EQUALIZE BOTH GAUGES · SHARED TARGET ' + Math.round(cfg.target) + ' kt', midX, boxY + 19);
    ctx.fillStyle = accent;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      JA.Wind.format(sa.speed) + '  ⟷  ' + JA.Wind.format(sb.speed) + '   ·   Δ ' + diff.toFixed(1) + ' kt',
      midX, boxY + 39
    );
    ctx.fillStyle = P.cream;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      balanced ? '✓ Both anemometers calibrated'
        : aligned ? '✓ Gauges aligned — press Confirm on each node'
          : cfg.hint,
      midX, boxY + 54
    );
    ctx.textAlign = 'start';
    ctx.restore();
  };

  /* --------------------------- foreground -------------------------------- */

  Renderer.drawForeground = function (ctx, w, h, time) {
    // Soft corner vignette frames the scene without hiding the towers.
    var vignette = ctx.createRadialGradient(w * 0.5, h * 0.48, h * 0.42, w * 0.5, h * 0.48, w * 0.72);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 12, 10, 0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Hanging jade vines in the upper corners.
    for (var side = 0; side < 2; side++) {
      var baseX = side === 0 ? 0 : w;
      var dir = side === 0 ? 1 : -1;
      for (var i = 0; i < 4; i++) {
        var x = baseX + dir * (16 + i * 22);
        var len = 62 + (i % 3) * 26;
        var sway = Math.sin(time * 0.9 + i * 1.3) * 4;
        ctx.strokeStyle = 'rgba(52, 179, 137, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + sway, len * 0.55, x + sway * 1.5, len);
        ctx.stroke();
        for (var j = 1; j <= 3; j++) {
          var ly = len * (j / 4);
          var lx = x + sway * (j / 3);
          polygon(ctx, [[lx, ly], [lx + dir * 11, ly + 6], [lx, ly + 9]], 'rgba(52, 179, 137, 0.55)');
        }
      }
    }
  };

  Renderer.drawMotes = function (ctx, motes, time) {
    ctx.save();
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var x = m.x + Math.sin(time * m.drift + m.phase) * 18;
      var y = m.y + Math.cos(time * m.drift * 0.7 + m.phase) * 12;
      var a = m.alpha * (0.55 + 0.45 * Math.sin(time * 2 + m.phase));
      glow(ctx, x, y, m.radius * 5, 'rgba(124, 240, 195, ' + (a * 0.35).toFixed(3) + ')');
      ctx.fillStyle = 'rgba(214, 255, 230, ' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * Rotating searchlight for advanced stages. Darkens everything outside the
   * sweeping cone so obscured towers and their gauges are hidden, while the
   * underlying simulation and player state continue to run normally.
   */
  Renderer.drawSpotlight = function (ctx, env) {
    var S = JA.SPOTLIGHT;
    var a = env.spotlight.angle;
    var half = JA.SPOTLIGHT_HALF_ANGLE(env.spotlight.level);
    var ox = S.originX;
    var oy = S.originY;
    var R = S.radius;
    var startPhi = Math.PI / 2 - (a - half);
    var endPhi = Math.PI / 2 - (a + half);

    ctx.save();
    // Shadow veil covering the whole scene except the beam sector.
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, R, startPhi, endPhi, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(2, 10, 9, ' + S.shadowAlpha + ')';
    ctx.fill('evenodd');

    // Warm luminous cone from the terrace searchlight lantern.
    var beam = ctx.createRadialGradient(ox, oy, 12, ox, oy, R);
    beam.addColorStop(0, 'rgba(255, 232, 176, 0.26)');
    beam.addColorStop(0.55, 'rgba(232, 204, 134, 0.10)');
    beam.addColorStop(1, 'rgba(232, 204, 134, 0)');
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, R, startPhi, endPhi, true);
    ctx.closePath();
    ctx.fillStyle = beam;
    ctx.fill();

    // Crisp golden beam edges.
    ctx.strokeStyle = 'rgba(232, 204, 134, 0.36)';
    ctx.lineWidth = 1.5;
    [startPhi, endPhi].forEach(function (phi) {
      line(ctx, ox, oy, ox + Math.cos(phi) * R, oy + Math.sin(phi) * R, 'rgba(232, 204, 134, 0.36)', 1.5);
    });

    // Hanging searchlight projector housing.
    glow(ctx, ox, oy, 46, 'rgba(255, 216, 148, 0.42)');
    polygon(ctx, [[ox - 16, oy - 18], [ox + 16, oy - 18], [ox + 10, oy + 6], [ox - 10, oy + 6]], P.stoneDark, P.gold, 1.5);
    ctx.fillStyle = P.lantern;
    ctx.beginPath();
    ctx.arc(ox, oy + 4, 7, 0, Math.PI * 2);
    ctx.fill();

    // Subtle silhouette markers for towers hidden in shadow (no gauge detail).
    for (var i = 0; i < env.towers.length; i++) {
      var t = env.towers[i];
      if (t.lit) continue;
      var asm = t.assembly || JA.ASSEMBLIES[0];
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = P.goldDim;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 6]);
      ctx.strokeRect(t.x - 46 * t.scale, t.y - (asm.mast + asm.radius + 8) * t.scale, 92 * t.scale, 250 * t.scale);
      ctx.setLineDash([]);
      ctx.fillStyle = P.goldDim;
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('☾ IN SHADOW', t.x, t.y - (asm.mast + asm.radius + 18) * t.scale);
      ctx.textAlign = 'start';
      ctx.restore();
    }
    ctx.restore();
  };

  /** Draw subtle wind particles drifting from each tower. */
  Renderer.drawWindParticles = function (ctx, particles, time) {
    if (!particles || !particles.length) return;
    ctx.save();
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = p.life;
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(124, 240, 195, ' + (a * 0.6).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2 + p.wind * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  /**
   * Hanging stone counterweights and their debris (drawn before the shadow
   * veil so stones in dark lanes are properly obscured).
   */
  Renderer.drawCounterweights = function (ctx, env) {
    var H = JA.COUNTERWEIGHT_FOR(env.level);
    var items = env.counterweights.items;
    var time = env.time;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var tower = env.towers[item.towerIndex];
      if (!tower) continue;
      var c = {
        x: tower.x,
        y: tower.y - (tower.assembly || JA.ASSEMBLIES[0]).mast * tower.scale
      };
      var warning = item.state === 'warning';
      var falling = item.state === 'falling';
      var rubble = item.state === 'rubble';
      var tremor = warning ? Math.sin(time * (16 + item.cracks * 26)) * item.shake : 0;
      var bx = tower.x + tremor;
      var by = item.y + (warning ? Math.cos(time * 21) * item.shake * 0.35 : 0);
      var hoist = rubble && item.timer > H.rubbleTime - 0.5
        ? (item.timer - (H.rubbleTime - 0.5)) / 0.5 : 0;
      var drawBlock = !rubble || hoist > 0;

      ctx.save();
      // Suspension chain and terrace pulley bracket.
      polygon(ctx, [[tower.x - 30, H.anchorY - 10], [tower.x + 30, H.anchorY - 10],
        [tower.x + 22, H.anchorY + 4], [tower.x - 22, H.anchorY + 4]], P.stoneDark, P.goldDim, 1.2);
      ctx.fillStyle = P.gold;
      ctx.beginPath();
      ctx.arc(tower.x, H.anchorY + 4, 4, 0, Math.PI * 2);
      ctx.fill();
      if (!rubble) {
        ctx.strokeStyle = warning ? 'rgba(232, 126, 113, 0.8)' : P.goldDim;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        line(ctx, tower.x, H.anchorY + 4, bx, by, ctx.strokeStyle, 2);
        ctx.setLineDash([]);
      } else if (hoist > 0) {
        line(ctx, tower.x, H.anchorY + 4, bx, by, P.goldDim, 2);
      } else {
        line(ctx, tower.x, H.anchorY + 4, tower.x + 5, H.anchorY + 26, P.goldDim, 1.5);
      }

      if (drawBlock) {
        var displayY = rubble ? H.restY + (1 - hoist) * 80 : by;
        ctx.globalAlpha = rubble ? hoist : 1;
        var warnColor = item.cracks > 0.55 ? '#e87e71' : P.gold;
        if (warning || falling) {
          glow(ctx, bx, displayY + H.blockHeight / 2, 42 + item.cracks * 22,
            item.cracks > 0.55 ? 'rgba(232, 126, 113, 0.38)' : 'rgba(232, 204, 134, 0.32)');
        }
        if (falling) {
          for (var s = -1; s <= 1; s++) {
            line(ctx, bx + s * 14, displayY - 34, bx + s * 14, displayY - 10,
              'rgba(232, 126, 113, 0.45)', 1.5);
          }
        }

        var stoneGrad = ctx.createLinearGradient(bx - 24, displayY, bx + 24, displayY + H.blockHeight);
        stoneGrad.addColorStop(0, P.stoneLight);
        stoneGrad.addColorStop(0.55, P.stone);
        stoneGrad.addColorStop(1, P.stoneDark);
        var w = H.blockWidth;
        var h = H.blockHeight;
        polygon(ctx, [
          [bx - w / 2, displayY], [bx + w / 2, displayY],
          [bx + w / 2 - 4, displayY + h], [bx - w / 2 + 4, displayY + h]
        ], stoneGrad, warning || falling ? warnColor : P.goldDim, warning ? 2 : 1.3);
        // Carved weight seal and gold binding straps.
        line(ctx, bx - w / 2 + 4, displayY + 10, bx + w / 2 - 4, displayY + 10, P.goldDim, 1);
        line(ctx, bx - w / 2 + 5, displayY + h - 9, bx + w / 2 - 5, displayY + h - 9, P.goldDim, 1);

        // Progressive crack network: more lines and hotter colour as warning builds.
        var crackCount = Math.min(5, Math.max(1, Math.round(item.cracks * 5)));
        var patterns = [
          [[-14, 2], [-6, 13], [-11, 24], [-3, h - 3]],
          [[13, 0], [5, 14], [12, 25], [6, h - 2]],
          [[-2, 0], [3, 11], [-4, 20]],
          [[-18, 18], [-8, 22], [-2, 33]],
          [[18, 16], [8, 21], [1, 31]]
        ];
        ctx.strokeStyle = item.cracks > 0.6 ? '#ff8a76' : warnColor;
        ctx.lineWidth = item.cracks > 0.6 ? 2 : 1.3;
        for (var k = 0; k < crackCount; k++) {
          var pts = patterns[k].map(function (p) { return [bx + p[0], displayY + p[1]]; });
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (var p2 = 1; p2 < pts.length; p2++) ctx.lineTo(pts[p2][0], pts[p2][1]);
          ctx.stroke();
        }
        if (warning) {
          ctx.fillStyle = warnColor;
          ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(Math.ceil(Math.max(0, H.warningTime - item.timer)) + 's', bx, displayY + h / 2 + 4);
          ctx.textAlign = 'start';
        }
        ctx.globalAlpha = 1;
      }

      // Shattered chunks resting near the struck rotor.
      if (rubble) {
        var fade = Math.max(0, 1 - item.timer / H.rubbleTime);
        ctx.globalAlpha = fade;
        for (var d = 0; d < item.debris.length; d++) {
          var piece = item.debris[d];
          var px = c.x + piece.dx;
          var py = c.y + 18 + piece.dy + (1 - fade) * 8;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(piece.rot);
          polygon(ctx, [[-piece.size / 2, -piece.size / 2], [piece.size / 2, -piece.size / 3],
            [piece.size / 3, piece.size / 2], [-piece.size / 2, piece.size / 3]],
            item.deflected ? P.jadeMid : P.stoneLight, item.deflected ? P.jadeBright : '#e87e71', 1);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  };

  /**
   * Telegraph overlay drawn after the spotlight veil so crack warnings remain
   * legible even when the threatened tower is inside a shadowed lane.
   */
  Renderer.drawCounterweightWarnings = function (ctx, env) {
    var H = JA.COUNTERWEIGHT_FOR(env.level);
    var items = env.counterweights.items;
    var time = env.time;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.state === 'idle') continue;
      var tower = env.towers[item.towerIndex];
      if (!tower) continue;
      var asm = tower.assembly || JA.ASSEMBLIES[0];
      var c = {
        x: tower.x,
        y: tower.y - asm.mast * tower.scale,
        radius: asm.radius * tower.scale + H.rotorPadding
      };
      var active = item.state === 'warning' || item.state === 'falling';
      var braced = env.player && env.player.selectedIndex === item.towerIndex;
      var color = braced || item.deflected ? P.jadeBright
        : (item.state === 'falling' || item.cracks > 0.6) ? '#ff7a6b' : P.gold;
      var pulse = 0.5 + 0.5 * Math.sin(time * 9);

      ctx.save();
      if (active) {
        // Vertical danger lane from the anchor down through the rotor.
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.25 + pulse * 0.25;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 7]);
        line(ctx, c.x - H.blockWidth / 2, H.anchorY, c.x - H.blockWidth / 2, c.y + c.radius, ctx.strokeStyle, 1.5);
        line(ctx, c.x + H.blockWidth / 2, H.anchorY, c.x + H.blockWidth / 2, c.y + c.radius, ctx.strokeStyle, 1.5);
        ctx.setLineDash([]);

        // Pulsing target ring around the rotor hit zone.
        ctx.globalAlpha = 0.55 + pulse * 0.35;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([9, 6]);
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius + 8 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      var badgeX = c.x + 52 * tower.scale;
      var badgeY = c.y - 18;
      roundedRect(ctx, badgeX - 34, badgeY - 11, 68, 22, 8,
        'rgba(7, 26, 23, 0.92)', color, 1.4);
      ctx.fillStyle = color;
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      var badgeText = (braced || item.deflected) ? '✓ BRACED'
        : item.state === 'rubble' ? '✕ IMPACT'
          : (active ? '⚠ ' + Math.ceil(Math.max(0, H.warningTime - item.timer)) + 's' : '✓ SAFE');
      ctx.fillText(badgeText, badgeX, badgeY + 3.5);
      ctx.textAlign = 'start';
      ctx.restore();
    }
  };

  /**
   * Multi-node equalization plaque (Stages 2 and 3). Drawn above the shadow
   * veil so the shared target stays legible, but individual readings and
   * spread are hidden while any node is obscured by the rotating searchlight.
   */
  Renderer.drawEqualizePlaque = function (ctx, env) {
    var cfg = env.equalize;
    var towers = env.towers;
    if (!cfg || !towers || towers.length < 2) return;
    var n = towers.length;
    var statuses = towers.map(function (t) { return JA.Puzzle.readingOf(t); });
    var lit = towers.map(function (t, i) { return t.lit !== false; });
    var allLit = lit.every(Boolean);
    var balanced = towers.every(function (t) { return t.calibrated; });
    var spread = Math.max.apply(null, statuses.map(function (s) { return s.speed; })) -
      Math.min.apply(null, statuses.map(function (s) { return s.speed; }));
    var equalized = allLit && spread <= JA.CALIBRATION.greenTolerance * 2;
    var accent = balanced || equalized ? P.jadeBright
      : (allLit && spread <= JA.CALIBRATION.yellowTolerance) ? P.gold : '#e87e71';

    var boxW = 200 + n * 150;
    var boxH = 58;
    var midX = W / 2;
    var boxX = midX - boxW / 2;
    var boxY = 150;

    ctx.save();
    if (balanced || equalized) glow(ctx, midX, boxY + boxH / 2, 130, 'rgba(124, 240, 195, 0.22)');
    roundedRect(ctx, boxX, boxY, boxW, boxH, 12, 'rgba(7, 26, 23, 0.94)', accent, 1.8);
    ctx.textAlign = 'center';
    ctx.fillStyle = P.gold;
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      balanced ? 'LESSON COMPLETE · ' + n + ' NODES IN HARMONY'
        : 'EQUALIZE ' + n + ' NODES · SHARED TARGET ' + Math.round(cfg.target) + ' kt',
      midX, boxY + 16
    );

    var chipY = boxY + 24;
    for (var i = 0; i < n; i++) {
      var cx = boxX + 90 + i * 150;
      var chipColor = !lit[i] ? '#3d4b48'
        : towers[i].calibrated ? P.jadeBright
          : statuses[i].level === 'green' ? P.jadeBright
            : statuses[i].level === 'yellow' ? P.gold : '#e87e71';
      var label = lit[i] ? (i + 1) + ' · ' + Math.round(statuses[i].speed) + ' kt' : (i + 1) + ' · ☾';
      roundedRect(ctx, cx - 56, chipY, 112, 19, 6, 'rgba(15, 44, 37, 0.82)', chipColor, 1);
      ctx.fillStyle = lit[i] ? chipColor : P.goldDim;
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(label, cx, chipY + 13);
    }

    ctx.fillStyle = accent;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      allLit
        ? 'Δ ' + spread.toFixed(1) + ' kt (max 3.0) · ' + statuses.filter(function (s) { return s.level === 'green'; }).length + ' / ' + n + ' aligned'
        : '☾ Spread hidden while a node is in shadow · brace cracking stones',
      midX, boxY + 53
    );
    ctx.textAlign = 'start';
    ctx.restore();
  };

  /** Master draw call for the full imperial terrace garden scene. */
  Renderer.drawScene = function (ctx, env) {
    var time = env.time;
    Renderer.drawSky(ctx, W, H, time);
    Renderer.drawClouds(ctx, env.clouds, W);
    Renderer.drawMountains(ctx, W, H, env.parallax, time);
    Renderer.drawDistantGarden(ctx, W, H, time);
    Renderer.drawWindStreaks(ctx, env.windStreaks);
    Renderer.drawTerraces(ctx, W, H);
    Renderer.drawJadeDecorations(ctx, W, H, time);
    Renderer.drawTowers(ctx, env.towers, time);
    if (env.level1) Renderer.drawLevel1Balance(ctx, env);
    if (env.counterweights) Renderer.drawCounterweights(ctx, env);
    if (env.player) Renderer.drawPlayerIndicators(ctx, env.player, time);
    Renderer.drawForeground(ctx, W, H, time);
    Renderer.drawMotes(ctx, env.motes, time);
    if (env.windParticles) Renderer.drawWindParticles(ctx, env.windParticles, time);
    if (env.spotlight) Renderer.drawSpotlight(ctx, env);
    if (env.counterweights) Renderer.drawCounterweightWarnings(ctx, env);
    if (env.equalize) Renderer.drawEqualizePlaque(ctx, env);
  };

  JA.Renderer = Renderer;
})(window);
