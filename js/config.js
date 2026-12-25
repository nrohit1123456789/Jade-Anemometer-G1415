/**
 * Jade Anemometer - Shared configuration and constants.
 * Exposed on window.JadeAnemometer so the project works both from file://
 * and from a local static server without requiring a bundler.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});

  /** Logical design resolution; all canvas drawing uses these coordinates. */
  JA.VIEW = Object.freeze({
    width: 1280,
    height: 720
  });

  /** Game states used by the state machine in game.js. */
  JA.STATE = Object.freeze({
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    WON: 'WON',
    FAILED: 'FAILED',
    EXITED: 'EXITED'
  });

  /** Player interaction states during a stage. */
  JA.PLAYER_STATE = Object.freeze({
    IDLE: 'IDLE',
    SELECTING: 'SELECTING',
    ADJUSTING: 'ADJUSTING',
    CALIBRATED: 'CALIBRATED',
    COMPLETE: 'COMPLETE'
  });

  /** Calibration tuning shared by the player and renderer. */
  JA.CALIBRATION = Object.freeze({
    minAngle: 0,
    maxAngle: 90,
    step: 5,
    fineStep: 1,
    dragSensitivity: 0.36,
    greenTolerance: 1.5,
    yellowTolerance: 12
  });

  /** Smooth rotor-control tuning. */
  JA.CONTROLS = Object.freeze({
    coarseStep: 5,
    fineStep: 1,
    holdDelay: 0.26,
    holdRate: 28,
    fineHoldRate: 7,
    wheelEaseRate: 95,
    dragSensitivity: 0.36,
    dragFineSensitivity: 0.16,
    feedbackDuration: 0.35
  });

  /** Jade-tablet anemometer rotor tuning. */
  JA.ANEMOMETER = Object.freeze({
    minSpin: 0.25,
    windSpinScale: 0.038,
    gustAmplitude: 0.16,
    tiltRange: 0.42
  });

  var COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

  /** Convert a 0-90 rotor angle into a readable compass bearing. */
  JA.compassLabel = function (angle) {
    var index = Math.round(Math.max(0, Math.min(90, angle)) / 22.5) % 16;
    return COMPASS[index];
  };

  /** Stages available in the level selection menu. */
  JA.LEVELS = Object.freeze([
    { id: 1, name: 'Garden Introduction', difficulty: 'Easy', towers: 2, timeLimit: 120, maxHits: 0, description: 'Twin anemometer nodes: turn the rotors and equalize both wind gauges.' },
    { id: 2, name: 'Terrace Equilibrium', difficulty: 'Moderate', towers: 3, timeLimit: 150, maxHits: 3, description: 'Equalize three nodes to one reading under the sweeping beam while bracing cracking counterweights.' },
    { id: 3, name: 'Terrace Convergence', difficulty: 'Hard', towers: 4, timeLimit: 180, maxHits: 3, description: 'Equalize four nodes to one reading under the sweeping beam while bracing cracking counterweights.' },
    { id: 4, name: 'Imperial Wind Challenge', difficulty: 'Hard', towers: 5, timeLimit: 180, maxHits: 3, description: 'Spotlight and counterweights combine across a wider terrace.' },
    { id: 5, name: 'Master Convergence', difficulty: 'Master', towers: 6, timeLimit: 210, maxHits: 3, description: 'Equalize six nodes to one shared 52 kt target under the sweeping beam and cracking counterweights.' }
  ]);

  /** Jade, stone and imperial gold palette (consistent 2D vector style). */
  JA.PALETTE = Object.freeze({
    skyTop: '#061513',
    skyUpper: '#0b2622',
    skyMid: '#123c34',
    skyBottom: '#226451',
    moon: '#e9f7df',
    moonGlow: 'rgba(150, 238, 198, 0.30)',
    mist: 'rgba(155, 224, 196, 0.14)',
    cloud: 'rgba(120, 196, 168, 0.10)',
    mountainFar: '#0d2c27',
    mountainMid: '#123a32',
    mountainNear: '#0a241f',
    mountainRim: 'rgba(128, 218, 182, 0.28)',
    wall: '#16362e',
    wallCap: '#214a3e',
    terraceTop: '#31564b',
    terraceFront: '#214036',
    terraceDark: '#132a24',
    terraceEdge: '#3f6d5d',
    stoneLight: '#5c7d70',
    stone: '#3b5a4f',
    stoneDark: '#233b33',
    stoneDeep: '#152721',
    jadeBright: '#7cf0c3',
    jadeMid: '#34b389',
    jadeDark: '#155c47',
    jadeGlow: 'rgba(108, 230, 184, 0.28)',
    gold: '#e8cc86',
    goldDim: 'rgba(232, 204, 134, 0.45)',
    goldDeep: '#9c7e45',
    lantern: '#ffd894',
    lanternGlow: 'rgba(255, 198, 116, 0.26)',
    cream: '#f5f1e4',
    waterDeep: '#0c3a34',
    waterLight: '#1d6b5c',
    wind: 'rgba(188, 240, 216, 0.5)',
    shadow: 'rgba(3, 14, 12, 0.45)'
  });

  /** Decorative calibration towers shown behind the main menu. */
  JA.TOWERS = Object.freeze([
    { x: 260, y: 572, scale: 0.95, angle: 30, speed: 0.52, target: 42, baseWind: 46, name: 'West Pavilion' },
    { x: 640, y: 560, scale: 1.08, angle: 55, speed: 0.65, target: 58, baseWind: 50, name: 'Imperial Terrace' },
    { x: 1020, y: 572, scale: 0.95, angle: 75, speed: 0.48, target: 34, baseWind: 48, name: 'East Pavilion' }
  ]);

  /** Terrace positions for 2-6 interactive towers. */
  JA.TOWER_SLOTS = Object.freeze({
    2: [{ x: 420, y: 566, scale: 1.02 }, { x: 860, y: 566, scale: 1.02 }],
    3: [{ x: 260, y: 572, scale: 0.95 }, { x: 640, y: 560, scale: 1.08 }, { x: 1020, y: 572, scale: 0.95 }],
    4: [{ x: 200, y: 568, scale: 0.86 }, { x: 490, y: 560, scale: 0.86 }, { x: 790, y: 560, scale: 0.86 }, { x: 1080, y: 568, scale: 0.86 }],
    5: [{ x: 160, y: 568, scale: 0.78 }, { x: 400, y: 560, scale: 0.78 }, { x: 640, y: 556, scale: 0.78 }, { x: 880, y: 560, scale: 0.78 }, { x: 1120, y: 568, scale: 0.78 }],
    6: [{ x: 140, y: 568, scale: 0.72 }, { x: 336, y: 560, scale: 0.72 }, { x: 532, y: 556, scale: 0.72 }, { x: 748, y: 556, scale: 0.72 }, { x: 944, y: 560, scale: 0.72 }, { x: 1140, y: 568, scale: 0.72 }]
  });

  var TOWER_NAMES = ['West Pavilion', 'Jade Terrace', 'Imperial Spire', 'Lotus Watch', 'Cloud Gate', 'East Pavilion'];

  /** Stage 1: single-screen two-node introductory equalization puzzle. */
  JA.LEVEL1 = Object.freeze({
    target: 35,
    nodeNames: ['West Anemometer', 'East Anemometer'],
    startAngles: [15, 75],
    solutionAngles: [40, 25],
    hint: 'Turn each rotor until both gauges match the shared 35 kt reading.'
  });

  /** Stage 2: advanced multi-node terrace puzzle combining all three systems. */
  JA.LEVEL2 = Object.freeze({
    target: 52,
    nodeNames: ['West Terrace', 'Jade Terrace', 'East Terrace'],
    baseWinds: [56, 44, 40],
    startAngles: [10, 80, 15],
    solutionAngles: [35, 50, 60],
    hint: 'Match all three gauges to 52 kt while watching the beam and bracing cracking stones.'
  });

  /** Stage 3: larger four-node terrace convergence puzzle. */
  JA.LEVEL3 = Object.freeze({
    target: 52,
    nodeNames: ['West Pavilion', 'Jade Terrace', 'Imperial Spire', 'Lotus Watch'],
    baseWinds: [40, 50, 45, 40],
    startAngles: [35, 70, 25, 80],
    hint: 'Match all four gauges to 52 kt while watching the beam and bracing cracking stones.'
  });

  /** Stage 5: final six-node terrace convergence puzzle. */
  JA.LEVEL5 = Object.freeze({
    target: 52,
    nodeNames: ['West Pavilion', 'Jade Terrace', 'Imperial Spire', 'Lotus Watch', 'Cloud Gate', 'East Pavilion'],
    baseWinds: [40, 50, 50, 60, 60, 70],
    startAngles: [20, 70, 15, 65, 5, 85],
    hint: 'Match all six gauges to 52 kt while watching the beam and bracing cracking stones.'
  });

  /** Individual jade-tablet anemometer assemblies mounted on each tower. */
  JA.ASSEMBLIES = Object.freeze([
    { seal: 'I',   radius: 40, mast: 198, accent: '#7cf0c3', inlay: '#34b389', phase: 0.0 },
    { seal: 'II',  radius: 42, mast: 202, accent: '#9bf6d8', inlay: '#46c79a', phase: 0.9 },
    { seal: 'III', radius: 44, mast: 206, accent: '#f2d99b', inlay: '#c9a65e', phase: 1.8 },
    { seal: 'IV',  radius: 39, mast: 196, accent: '#8de6d0', inlay: '#2da98a', phase: 2.7 },
    { seal: 'V',   radius: 43, mast: 204, accent: '#d7f2b2', inlay: '#7dbb6e', phase: 3.6 },
    { seal: 'VI',  radius: 41, mast: 200, accent: '#b5f5e3', inlay: '#5cc9a6', phase: 4.5 }
  ]);

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /** Neutral-config helper retained for decorative or standalone rotors. */
  JA.windSpeedFor = function (baseWind, angle) {
    if (JA.Wind) {
      return JA.Wind.speed({ baseWind: baseWind, windConfig: { exposure: 1, stageWind: 1, sensitivity: 0.8 } }, angle);
    }
    return clamp(baseWind + (angle - 45) * 0.8, 0, 100);
  };

  /** Build the interactive tower set for a given stage (1-5). */
  JA.createLevelTowers = function (levelId) {
    if (levelId === 1) {
      var slots = JA.TOWER_SLOTS[2];
      return slots.map(function (slot, i) {
        var tower = {
          id: i + 1,
          name: JA.LEVEL1.nodeNames[i],
          x: slot.x,
          y: slot.y,
          scale: slot.scale,
          baseWind: 30 + ((i * 13 + 7) % 45),
          windConfig: JA.Wind.makeConfig(slot, i, 1),
          assembly: JA.ASSEMBLIES[i],
          target: JA.LEVEL1.target,
          equalize: true,
          angle: JA.LEVEL1.startAngles[i],
          speed: 0.45 + i * 0.05,
          spin: (JA.LEVEL1.startAngles[i] * Math.PI) / 180,
          spinRate: 0,
          tilt: 0,
          calibrated: false
        };
        return tower;
      });
    }
    if (levelId === 2) {
      var l2Slots = JA.TOWER_SLOTS[3];
      return l2Slots.map(function (slot, i) {
        var angle = JA.LEVEL2.startAngles[i];
        return {
          id: i + 1,
          name: JA.LEVEL2.nodeNames[i],
          x: slot.x,
          y: slot.y,
          scale: slot.scale,
          baseWind: JA.LEVEL2.baseWinds[i],
          windConfig: JA.Wind.makeConfig(slot, i, 2),
          assembly: JA.ASSEMBLIES[i],
          target: JA.LEVEL2.target,
          equalize: true,
          angle: angle,
          speed: 0.45 + i * 0.05,
          spin: (angle * Math.PI) / 180,
          spinRate: 0,
          tilt: 0,
          calibrated: false
        };
      });
    }
    if (levelId === 3) {
      var l3Slots = JA.TOWER_SLOTS[4];
      return l3Slots.map(function (slot, i) {
        var angle = JA.LEVEL3.startAngles[i];
        return {
          id: i + 1,
          name: JA.LEVEL3.nodeNames[i],
          x: slot.x,
          y: slot.y,
          scale: slot.scale,
          baseWind: JA.LEVEL3.baseWinds[i],
          windConfig: JA.Wind.makeConfig(slot, i, 3),
          assembly: JA.ASSEMBLIES[i],
          target: JA.LEVEL3.target,
          equalize: true,
          angle: angle,
          speed: 0.45 + i * 0.05,
          spin: (angle * Math.PI) / 180,
          spinRate: 0,
          tilt: 0,
          calibrated: false
        };
      });
    }
    if (levelId === 5) {
      var l5Slots = JA.TOWER_SLOTS[6];
      return l5Slots.map(function (slot, i) {
        var angle = JA.LEVEL5.startAngles[i];
        return {
          id: i + 1,
          name: JA.LEVEL5.nodeNames[i],
          x: slot.x,
          y: slot.y,
          scale: slot.scale,
          baseWind: JA.LEVEL5.baseWinds[i],
          windConfig: JA.Wind.makeConfig(slot, i, 5),
          assembly: JA.ASSEMBLIES[i],
          target: JA.LEVEL5.target,
          equalize: true,
          angle: angle,
          speed: 0.45 + i * 0.05,
          spin: (angle * Math.PI) / 180,
          spinRate: 0,
          tilt: 0,
          calibrated: false
        };
      });
    }
    var count = Math.min(6, Math.max(2, levelId + 1));
    var slots = JA.TOWER_SLOTS[count];
    var towers = [];
    for (var i = 0; i < count; i++) {
      var baseWind = 30 + ((i * 13 + levelId * 7) % 45);
      var config = JA.Wind.makeConfig(slots[i], i, levelId);
      var tower = {
        id: i + 1,
        name: TOWER_NAMES[i],
        x: slots[i].x,
        y: slots[i].y,
        scale: slots[i].scale,
        baseWind: baseWind,
        windConfig: config,
        assembly: JA.ASSEMBLIES[i],
        target: 50,
        angle: 45,
        speed: 0.45 + i * 0.05,
        spin: 0,
        spinRate: 0,
        tilt: 0,
        calibrated: false
      };
      // Target is an exact reading on the 5-degree adjustment grid, so every
      // tower is solvable with coarse keys/buttons as well as 1-degree fine
      // steps; snap the target so a grid solution is always green.
      var solutionAngle = 25 + ((i * 3 + levelId * 2) % 10) * 5;
      tower.target = clamp(Math.round(JA.Wind.speed(tower, solutionAngle)), 5, 95);
      var snapped = (JA.Puzzle && JA.Puzzle.snapTarget) ? JA.Puzzle.snapTarget(tower) : null;
      if (snapped !== null) tower.target = snapped;
      var offset = (i % 2 === 0 ? -1 : 1) * (18 + (i * 3 + levelId) % 10);
      var startAngle = clamp(Math.round((solutionAngle + offset) / 5) * 5, 0, 90);
      tower.angle = startAngle;
      tower.spin = (startAngle * Math.PI) / 180;
      towers.push(tower);
    }
    return towers;
  };

  /** Rotating searchlight that restricts visibility in advanced stages. */
  JA.SPOTLIGHT = Object.freeze({
    minLevel: 2,
    originX: 640,
    originY: 120,
    radius: 900,
    halfAngle: 0.44,
    penumbra: 0.10,
    sweepAmplitude: 1.08,
    baseSpeed: 0.42,
    levelSpeedStep: 0.06,
    shadowAlpha: 0.78
  });

  /**
   * Cracking stone counterweights (hazard tier 2, active from stage 2 onward).
   * Only one stone cracks at a time and every drop is telegraphed, so a
   * collision is always avoidable by selecting (bracing) the threatened node.
   */
  JA.COUNTERWEIGHT = Object.freeze({
    minLevel: 2,
    anchorY: 118,
    restY: 206,
    blockWidth: 48,
    blockHeight: 44,
    warningTime: 2.8,
    fallGravity: 1280,
    rubbleTime: 1.6,
    cooldown: 2.8,
    rotorPadding: 10,
    impactKnock: 12,
    initialDelay: 4.0
  });

  /**
   * Counterweight tuning for a stage. Advanced stages (4+) tighten the
   * warning window and recovery cooldown.
   */
  JA.COUNTERWEIGHT_FOR = function (level) {
    if (level !== undefined && level >= 4) {
      return Object.assign({}, JA.COUNTERWEIGHT, {
        warningTime: 2.4,
        initialDelay: 3.5,
        cooldown: 2.4
      });
    }
    return JA.COUNTERWEIGHT;
  };

  /** Half-angle for the rotating searchlight; narrowed for advanced stages. */
  JA.SPOTLIGHT_HALF_ANGLE = function (level) {
    if (level !== undefined && level >= 4) return 0.34;
    return JA.SPOTLIGHT.halfAngle;
  };

  /** Tuning values for the ambient animation on the title / ready screen. */
  JA.SETTINGS = Object.freeze({
    maxDelta: 0.05,
    windStreakCount: 28,
    cloudCount: 7,
    moteCount: 34,
    rotorBaseSpeed: 0.65,
    parallaxStrength: 18
  });
})(window);
