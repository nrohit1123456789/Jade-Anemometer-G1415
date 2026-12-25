/**
 * Wind - deterministic wind-speed calculation system.
 * Speed is derived from each tower's configuration (exposure, sensitivity,
 * stage wind) and its current rotor angle, and drives every gauge in the game.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});

  var LIMITS = Object.freeze({
    min: 0,
    max: 100,
    pivotAngle: 45,
    precision: 10
  });

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function round1(value) {
    return Math.round(value * LIMITS.precision) / LIMITS.precision;
  }

  var Wind = {
    LIMITS: LIMITS,

    /** Normalize a rotor angle to the physical 0-90 degree range. */
    normalizeAngle: function (angle) {
      return clamp(Number(angle) || 0, LIMITS.min, 90);
    },

    /** Build a deterministic wind configuration for a tower slot and stage. */
    makeConfig: function (slot, index, levelId) {
      var stageWind = 0.92 + (levelId - 1) * 0.05; // 0.92 .. 1.12 across stages
      var heightExposure = (720 - slot.y) / 720;
      var exposure = 0.88 + (slot.scale - 0.72) * 0.55
        + (index % 2 === 0 ? 0.04 : -0.02)
        + heightExposure * 0.25;
      var sensitivity = 0.68 + ((index + levelId) % 4) * 0.08;
      return {
        stageWind: round1(stageWind * 100) / 100,
        exposure: round1(exposure * 100) / 100,
        sensitivity: round1(sensitivity * 100) / 100,
        phase: index * 0.8 + levelId * 0.3
      };
    },

    /** Ambient wind at the tower's location before rotor incidence. */
    ambient: function (tower) {
      var c = tower.windConfig || {};
      var stageWind = c.stageWind !== undefined ? c.stageWind : 1;
      var exposure = c.exposure !== undefined ? c.exposure : 1;
      return clamp((tower.baseWind || 50) * stageWind * exposure, LIMITS.min, LIMITS.max);
    },

    /**
     * Rotor sensitivity scale that keeps every curve inside the 0-100 kt
     * gauge: a single positive factor applied to the whole curve, so no
     * reading plateaus flat at the clamp bounds and the speed curve stays
     * strictly monotonic in the rotor angle.
     */
    fitScale: function (tower) {
      var amb = this.ambient(tower);
      if (!isFinite(amb)) return 1;
      var head = Math.min((LIMITS.max - 1 - amb) / (LIMITS.pivotAngle - LIMITS.min),
        (amb - 1) / (LIMITS.pivotAngle - LIMITS.min));
      if (!(head > 0)) return 0.5;
      var c = tower.windConfig || {};
      var stageWind = c.stageWind !== undefined ? c.stageWind : 1;
      var base = c.sensitivity !== undefined ? c.sensitivity : 0.8;
      var maxRaw = base * stageWind * 1.12; // max incidence factor is 1.12
      if (!(maxRaw > 0)) return 1;
      return head / maxRaw > 1 ? 1 : head / maxRaw;
    },

    /** Rotor sensitivity in knots per degree, including incidence curvature. */
    sensitivity: function (tower, angle) {
      var c = tower.windConfig || {};
      var stageWind = c.stageWind !== undefined ? c.stageWind : 1;
      var base = c.sensitivity !== undefined ? c.sensitivity : 0.8;
      var incidence = 0.88 + 0.24 * Math.abs(Math.sin((LIMITS.pivotAngle - this.normalizeAngle(angle)) * Math.PI / 180));
      return base * stageWind * incidence * this.fitScale(tower);
    },

    /** Accurate wind speed (knots) for a tower configuration at a rotor angle. */
    speed: function (tower, angle) {
      var a = this.normalizeAngle(angle === undefined ? tower.angle : angle);
      var raw = this.ambient(tower) + (a - LIMITS.pivotAngle) * this.sensitivity(tower, a);
      return clamp(round1(raw), LIMITS.min, LIMITS.max);
    },

    /** Gauge reading and classification relative to the tower's target. */
    status: function (tower, speed) {
      var s = speed === undefined ? this.speed(tower, tower.angle) : speed;
      var delta = round1(s - tower.target);
      var absDelta = Math.abs(delta);
      var cal = JA.CALIBRATION || { greenTolerance: 1.5, yellowTolerance: 12 };
      var level = absDelta <= cal.greenTolerance ? 'green'
        : absDelta <= cal.yellowTolerance ? 'yellow' : 'red';
      return {
        speed: s,
        target: tower.target,
        delta: delta,
        absDelta: absDelta,
        level: level,
        fraction: clamp(s / LIMITS.max, 0, 1)
      };
    },

    /** Find the rotor angle (to 0.5°) that best matches the tower's target. */
    solutionAngle: function (tower) {
      var best = 0;
      var bestError = Infinity;
      for (var a = 0; a <= 90; a += 0.5) {
        var error = Math.abs(this.speed(tower, a) - tower.target);
        if (error < bestError) {
          bestError = error;
          best = a;
        }
      }
      return best;
    },

    format: function (speed) {
      return Math.round(speed) + ' kt';
    },

    formatDelta: function (delta) {
      return (delta > 0 ? '+' : delta < 0 ? '−' : '') + Math.abs(delta).toFixed(1) + ' kt';
    }
  };

  JA.Wind = Wind;
})(window);
