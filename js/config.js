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
    EXITED: 'EXITED'
  });

  /** Stages available in the level selection menu. */
  JA.LEVELS = Object.freeze([
    { id: 1, name: 'Garden Introduction', difficulty: 'Easy', towers: 2, description: 'A calm terrace to learn the jade rotors and wind gauges.' },
    { id: 2, name: 'Rotating Spotlight', difficulty: 'Moderate', towers: 3, description: 'Only towers caught in the turning beam can be calibrated.' },
    { id: 3, name: 'Cracking Counterweights', difficulty: 'Challenging', towers: 4, description: 'Brace weakening stone weights while balancing the wind.' },
    { id: 4, name: 'Imperial Wind Challenge', difficulty: 'Hard', towers: 5, description: 'Spotlight and counterweights combine across a wider terrace.' },
    { id: 5, name: 'Master Anemometer', difficulty: 'Master', towers: 6, description: 'The full imperial trial: crosswinds, shadow and stone alike.' }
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

  /** Decorative calibration towers placed on the main terrace. */
  JA.TOWERS = Object.freeze([
    { x: 260, y: 572, scale: 0.95, angle: 0.35, speed: 0.52, target: 42, name: 'West Pavilion' },
    { x: 640, y: 560, scale: 1.08, angle: 1.20, speed: 0.65, target: 58, name: 'Imperial Terrace' },
    { x: 1020, y: 572, scale: 0.95, angle: 2.10, speed: 0.48, target: 34, name: 'East Pavilion' }
  ]);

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
