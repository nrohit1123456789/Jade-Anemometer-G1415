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
    PAUSED: 'PAUSED'
  });

  /** Jade, stone and imperial gold palette. */
  JA.PALETTE = Object.freeze({
    skyTop: '#071a17',
    skyMid: '#103b33',
    skyBottom: '#1e5b4b',
    mist: 'rgba(155, 224, 196, 0.14)',
    mountainFar: '#0d2b26',
    mountainMid: '#123a32',
    mountainNear: '#0a241f',
    terrace: '#183b32',
    terraceEdge: '#275a4b',
    jadeBright: '#6ce6b8',
    jadeMid: '#2fa77f',
    jadeDark: '#145240',
    gold: '#e8cc86',
    goldDim: 'rgba(232, 204, 134, 0.45)',
    cream: '#f5f1e4',
    stone: '#38524a',
    stoneDark: '#233731',
    wind: 'rgba(188, 240, 216, 0.5)'
  });

  /** Tuning values for the ambient animation on the title / ready screen. */
  JA.SETTINGS = Object.freeze({
    maxDelta: 0.05,
    windStreakCount: 28,
    rotorBaseSpeed: 0.65,
    gustStrength: 1.0
  });
})(window);
