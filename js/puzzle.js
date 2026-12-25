/**
 * puzzle.js - canonical puzzle model for equalization stages.
 *
 * Single source of truth for wind-speed readings, level objectives,
 * calibration preconditions and stage validation. Every consumer
 * (game completion, player confirm, renderer plaques, tutorial logic)
 * reads through JA.Puzzle.readingOf() so all UI always agrees.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var Wind = JA.Wind;
  var C = JA.CALIBRATION;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function gridAngles() {
    var a = [];
    for (var i = 0; i <= 18; i++) a.push(i * 5);
    return a;
  }

  /** Canonical wind-speed reading for a tower (cached sync value preferred). */
  function readingOf(tower) {
    if (tower && tower.wind && tower.windAt === tower.angle) return tower.wind;
    return Wind.status(tower);
  }

  /** Canonical current wind speed (knots) for a tower. */
  function speedOf(tower) {
    return readingOf(tower).speed;
  }

  function readingsOf(towers) {
    return towers.map(readingOf);
  }

  function isGreen(tower) {
    return readingOf(tower).level === 'green';
  }

  function isEqualize(towers) {
    return towers.length >= 2 && towers.every(function (t) { return Boolean(t.equalize); });
  }

  /** Equalize stages must keep a maximum spread between 3.0 kt. */
  function maxSpread() {
    return C.greenTolerance * 2;
  }

  function spreadOf(towers) {
    var speeds = readingsOf(towers).map(function (s) { return s.speed; });
    return Math.max.apply(null, speeds) - Math.min.apply(null, speeds);
  }

  /**
   * Full objective check: every tower calibrated, every gauge green, and
   * equalization stages within the shared spread bound.
   */
  function evaluateCompletion(towers) {
    if (!towers || !towers.length) return { ok: false, reason: 'no towers' };
    var rs = readingsOf(towers);
    var allCalibrated = towers.every(function (t) { return Boolean(t.calibrated); });
    var allGreen = rs.every(function (r) { return r.level === 'green'; });
    if (!allCalibrated || !allGreen) {
      return { ok: false, reason: allCalibrated ? 'not green' : 'not calibrated' };
    }
    if (isEqualize(towers)) {
      var spread = spreadOf(towers);
      if (spread > maxSpread()) return { ok: false, reason: 'spread', spread: spread };
      return { ok: true, equalize: true, spread: spread, readings: rs };
    }
    return { ok: true, equalize: false, readings: rs };
  }

  /**
   * Can this green tower be calibrated without breaking the equalization
   * spread once the already-calibrated nodes are included?
   */
  function canCalibrate(tower, towers) {
    if (!tower || !isGreen(tower)) return false;
    if (towers && isEqualize(towers)) {
      var speeds = towers.filter(function (t) { return t.calibrated; })
        .map(speedOf)
        .concat([speedOf(tower)]);
      if (Math.max.apply(null, speeds) - Math.min.apply(null, speeds) > maxSpread()) {
        return false;
      }
    }
    return true;
  }

  /** Nearest 5-degree rotor angle that lands inside the green band. */
  function calibrationAngle(tower) {
    var target = tower.target;
    var best = null;
    var bestErr = Infinity;
    gridAngles().forEach(function (a) {
      if (best !== null) return; // first grid angle inside the green band wins
      var err = Math.abs(Wind.speed(tower, a) - target);
      if (err <= C.greenTolerance) { best = a; return; }
      if (err < bestErr) { bestErr = err; }
    });
    if (best === null) {
      // No grid angle in band: fall back to the closest grid angle.
      gridAngles().forEach(function (a) {
        var err = Math.abs(Wind.speed(tower, a) - target);
        if (err < bestErr) { bestErr = err; best = a; }
      });
    }
    return best;
  }

  /** How far the current rotor must move to reach the green band. */
  function turnHint(tower) {
    if (isGreen(tower)) return null;
    var cal = calibrationAngle(tower);
    if (cal === null) return null;
    var delta = cal - (tower.angle || 0);
    if (delta > 0) return { direction: 'increase', degrees: Math.round(delta * 2) / 2 };
    if (delta < 0) return { direction: 'decrease', degrees: Math.round(-delta * 2) / 2 };
    return null;
  }

  /**
   * Snap a tower's target onto the 5-degree grid reading closest to it,
   * so the target is always achievable on the coarse adjustment grid.
   */
  function snapTarget(tower) {
    if (!tower || !tower.target) return null;
    var best = null;
    var bestErr = Infinity;
    gridAngles().forEach(function (a) {
      var err = Math.abs(Wind.speed(tower, a) - tower.target);
      if (err < bestErr) { bestErr = err; best = a; }
    });
    if (best === null) return null;
    return clamp(Math.round(Wind.speed(tower, best)), 5, 95);
  }

  /**
   * Structural validation of a stage's tower set: monotone non-saturating
   * wind curves, a green 5-degree-grid solution per tower, starting angles
   * outside the green band, and a shared target on equalization stages.
   */
  function validateStage(towers) {
    var report = { valid: true, issues: [], perTower: [] };
    if (!towers || !towers.length) {
      report.valid = false;
      report.issues.push('stage has no towers');
      return report;
    }
    var grid = gridAngles();
    if (isEqualize(towers)) {
      var targets = towers.map(function (t) { return t.target; });
      if (targets.some(function (t) { return t !== targets[0]; })) {
        report.valid = false;
        report.issues.push('equalize stage target differs between nodes');
      }
    }
    for (var i = 0; i < towers.length; i++) {
      var t = towers[i];
      var speeds = grid.map(function (a) { return Wind.speed(t, a); });
      for (var j = 0; j < speeds.length - 1; j++) {
        if (!(speeds[j] < speeds[j + 1])) {
          report.valid = false;
          report.issues.push('tower ' + (i + 1) + ' wind curve is not strictly increasing');
          break;
        }
      }
      for (var k = 0; k < speeds.length; k++) {
        if (!(speeds[k] > 0 && speeds[k] < 100)) {
          report.valid = false;
          report.issues.push('tower ' + (i + 1) + ' reading saturates the 0-100 kt gauge');
          break;
        }
      }
      var greenGrid = grid.filter(function (a) {
        return Math.abs(Wind.speed(t, a) - t.target) <= C.greenTolerance;
      });
      if (!greenGrid.length) {
        report.valid = false;
        report.issues.push('tower ' + (i + 1) + ' has no grid angle in the green band of ' + t.target + ' kt');
      }
      if (isGreen(t)) {
        report.valid = false;
        report.issues.push('tower ' + (i + 1) + ' starts already green');
      }
      report.perTower.push({ name: t.name, greenGrid: greenGrid, start: t.angle, startStatus: readingOf(t).level });
    }
    return report;
  }

  JA.Puzzle = {
    readingOf: readingOf,
    speedOf: speedOf,
    readingsOf: readingsOf,
    isGreen: isGreen,
    isEqualize: isEqualize,
    maxSpread: maxSpread,
    spreadOf: spreadOf,
    evaluateCompletion: evaluateCompletion,
    canCalibrate: canCalibrate,
    calibrationAngle: calibrationAngle,
    turnHint: turnHint,
    validateStage: validateStage,
    snapTarget: snapTarget
  };
})(window);
