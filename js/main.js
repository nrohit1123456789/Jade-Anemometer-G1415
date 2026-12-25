/**
 * main.js - bootstrap the game and synchronize UI overlays with game state.
 */
(function (global) {
  'use strict';

  var JA = global.JadeAnemometer;

  function init() {
    var canvas = document.getElementById('game-canvas');
    if (!canvas || !canvas.getContext) {
      console.error('Jade Anemometer: unable to initialize the game canvas.');
      return;
    }

    var ui = {
      hud: document.getElementById('hud-top'),
      menu: document.getElementById('menu-screen'),
      pause: document.getElementById('pause-screen'),
      banner: document.getElementById('ready-banner'),
      start: document.getElementById('start-button'),
      pauseButton: document.getElementById('pause-button'),
      resume: document.getElementById('resume-button'),
      backToMenu: document.getElementById('menu-button')
    };

    var game = new JA.Game({
      canvas: canvas,
      onStateChange: function (state) {
        var inMenu = state === JA.STATE.MENU;
        var inPause = state === JA.STATE.PAUSED;
        ui.menu.classList.toggle('hidden', !inMenu);
        ui.pause.classList.toggle('hidden', !inPause);
        ui.hud.classList.toggle('hidden', inMenu);
        ui.banner.classList.toggle('hidden', state !== JA.STATE.PLAYING);
        ui.pauseButton.setAttribute('aria-label', inPause ? 'Resume game' : 'Pause game');
      }
    });

    ui.start.addEventListener('click', function () {
      game.start();
    });

    ui.pauseButton.addEventListener('click', function () {
      game.togglePause();
    });

    ui.resume.addEventListener('click', function () {
      game.resume();
    });

    ui.backToMenu.addEventListener('click', function () {
      game.setState(JA.STATE.MENU);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
        if (game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED) {
          event.preventDefault();
          game.togglePause();
        }
      } else if ((event.key === 'Enter' || event.key === ' ') && game.state === JA.STATE.MENU) {
        // Avoid double-firing when a focused Start button handles the key itself.
        if (event.target !== ui.start) {
          event.preventDefault();
          game.start();
        }
      }
    });

    game.startLoop();
    JA.currentGame = game;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
