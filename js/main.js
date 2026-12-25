/**
 * main.js - bootstrap the game and wire the professional main menu,
 * modals, level selection, sound toggle, exit flow and button feedback.
 */
(function (global) {
  'use strict';

  var JA = global.JadeAnemometer;
  var Audio = JA.Audio;

  function init() {
    var canvas = document.getElementById('game-canvas');
    if (!canvas || !canvas.getContext) {
      console.error('Jade Anemometer: unable to initialize the game canvas.');
      return;
    }

    var ui = {
      hud: document.getElementById('hud-top'),
      hudStage: document.getElementById('hud-stage'),
      playerBar: document.getElementById('player-bar'),
      playerHUD: {
        name: document.getElementById('player-tower-name'),
        status: document.getElementById('player-status'),
        angle: document.getElementById('player-angle'),
        wind: document.getElementById('player-wind'),
        target: document.getElementById('player-target'),
        gauge: document.getElementById('player-gauge'),
        confirm: document.getElementById('confirm-button'),
        down: document.getElementById('angle-down'),
        up: document.getElementById('angle-up'),
        fine: document.getElementById('fine-toggle'),
        angleFill: document.getElementById('angle-fill'),
        angleMarker: document.getElementById('angle-marker'),
        roster: document.getElementById('tower-roster')
      },
      overlays: {
        menu: document.getElementById('menu-screen'),
        instructions: document.getElementById('instructions-screen'),
        levels: document.getElementById('levels-screen'),
        exitConfirm: document.getElementById('exit-screen'),
        farewell: document.getElementById('farewell-screen'),
        pause: document.getElementById('pause-screen')
      },
      play: document.getElementById('play-button'),
      instructions: document.getElementById('instructions-button'),
      levels: document.getElementById('levels-button'),
      sound: document.getElementById('sound-button'),
      soundIcon: document.getElementById('sound-icon'),
      soundLabel: document.getElementById('sound-label'),
      menuLevelBadge: document.getElementById('menu-level-badge'),
      exit: document.getElementById('exit-button'),
      instructionsClose: document.getElementById('instructions-close'),
      levelGrid: document.getElementById('level-grid'),
      levelsPlay: document.getElementById('levels-play'),
      levelsClose: document.getElementById('levels-close'),
      exitConfirm: document.getElementById('exit-confirm'),
      exitCancel: document.getElementById('exit-cancel'),
      reenter: document.getElementById('reenter-button'),
      pauseButton: document.getElementById('pause-button'),
      resume: document.getElementById('resume-button'),
      menuButton: document.getElementById('menu-button')
    };

    var activeModal = null;

    var game = new JA.Game({
      canvas: canvas,
      playerHUD: ui.playerHUD,
      onStateChange: function () {
        if (game.state !== JA.STATE.PLAYING) game.player.stopHold();
        syncUI();
      },
      onPlayerStateChange: function () {
        ui.playerHUD.status.dataset.state = game.player.state.toLowerCase();
      },
      onTowersChange: function (towers) {
        renderRoster(towers);
      }
    });

    /* --------------------------- tower roster ----------------------------- */

    function renderRoster(towers) {
      ui.playerHUD.roster.innerHTML = '';
      for (var i = 0; i < towers.length; i++) {
        (function (index, tower) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'roster-btn';
          btn.setAttribute('data-index', String(index));
          btn.setAttribute('aria-pressed', 'false');
          btn.setAttribute('aria-label', 'Select tower ' + (index + 1) + ': ' + tower.name);
          btn.innerHTML =
            '<span class="roster-num">' + (index + 1) + '</span>' +
            '<span class="roster-name">' + tower.name + '</span>' +
            '<span class="roster-dot" data-level="red"></span>';
          btn.addEventListener('click', function () {
            game.player.select(index);
          });
          ui.playerHUD.roster.appendChild(btn);
        })(i, towers[i]);
      }
      game.player.syncHUD();
    }

    /* ------------------------- overlay orchestration --------------------- */

    function syncUI() {
      var visible = null;
      if (game.state === JA.STATE.MENU) visible = activeModal || 'menu';
      else if (game.state === JA.STATE.PAUSED) visible = 'pause';
      else if (game.state === JA.STATE.EXITED) visible = 'farewell';

      Object.keys(ui.overlays).forEach(function (key) {
        ui.overlays[key].classList.toggle('hidden', key !== visible);
      });
      ui.hud.classList.toggle('hidden', game.state === JA.STATE.MENU || game.state === JA.STATE.EXITED);
      ui.playerBar.classList.toggle('hidden', game.state !== JA.STATE.PLAYING && game.state !== JA.STATE.PAUSED);
      ui.pauseButton.setAttribute('aria-label', game.state === JA.STATE.PAUSED ? 'Resume game' : 'Pause game');
      if (game.state !== JA.STATE.PLAYING) stopButtonHold();
    }

    function openModal(name) {
      if (game.state !== JA.STATE.MENU) return;
      activeModal = name;
      Audio.play('open');
      syncUI();
    }

    function closeModal() {
      if (!activeModal) return;
      activeModal = null;
      Audio.play('close');
      syncUI();
    }

    /* --------------------------- level grid ------------------------------ */

    function renderLevelGrid() {
      ui.levelGrid.innerHTML = '';
      JA.LEVELS.forEach(function (level) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card' + (game.selectedLevel === level.id ? ' is-selected' : '');
        card.setAttribute('data-level', String(level.id));
        card.setAttribute('aria-pressed', game.selectedLevel === level.id ? 'true' : 'false');
        card.innerHTML =
          '<div class="level-card-top">' +
            '<span class="level-number">STAGE ' + level.id + '</span>' +
            '<span class="level-difficulty">' + level.difficulty + '</span>' +
          '</div>' +
          '<span class="level-name">' + level.name + '</span>' +
          '<span class="level-description">' + level.description + '</span>' +
          (game.selectedLevel === level.id ? '<span class="level-selected-mark">✓ SELECTED</span>' : '');

        card.addEventListener('click', function () {
          game.setLevel(level.id);
          Audio.play('select');
          updateLevelUI();
        });
        ui.levelGrid.appendChild(card);
      });
    }

    function updateLevelUI() {
      var level = JA.LEVELS.filter(function (l) { return l.id === game.selectedLevel; })[0];
      ui.menuLevelBadge.textContent = 'Stage ' + game.selectedLevel;
      ui.hudStage.textContent = game.selectedLevel + ' / ' + JA.LEVELS.length;
      ui.levelsPlay.textContent = 'Play Stage ' + game.selectedLevel;
      renderLevelGrid();
    }

    /* -------------------------- sound toggle ----------------------------- */

    function updateSoundUI() {
      ui.sound.setAttribute('aria-pressed', Audio.enabled ? 'true' : 'false');
      ui.soundIcon.textContent = Audio.enabled ? '♪' : '✕';
      ui.soundLabel.textContent = Audio.enabled ? 'Sound: On' : 'Sound: Off';
    }

    /* ----------------------- button hover & ripple ----------------------- */

    document.addEventListener('pointerover', function (event) {
      var btn = event.target.closest && event.target.closest('.btn, .level-card, .btn-control, .roster-btn');
      var entering = !event.relatedTarget || !btn || !btn.contains(event.relatedTarget);
      if (btn && entering && Audio.ctx && Audio.ctx.state === 'running') Audio.play('hover');
    });

    var holdButton = null;
    var suppressButtonClick = null;

    function stopButtonHold() {
      if (holdButton) {
        holdButton.classList.remove('is-holding');
        holdButton = null;
      }
      game.player.stopHold();
    }

    global.addEventListener('pointerup', function () {
      if (holdButton) stopButtonHold();
    });
    global.addEventListener('pointercancel', function () {
      if (holdButton) stopButtonHold();
    });

    function wireStepButton(button, direction) {
      button.addEventListener('pointerdown', function (event) {
        event.preventDefault();
        holdButton = button;
        suppressButtonClick = button;
        button.classList.add('is-holding');
        game.player.nudge(direction);
        game.player.startHold(direction);
      });
      button.addEventListener('click', function () {
        if (suppressButtonClick === button) {
          suppressButtonClick = null;
          return;
        }
        game.player.nudge(direction);
      });
      button.addEventListener('pointerleave', function () {
        if (holdButton === button) stopButtonHold();
      });
    }

    document.addEventListener('pointerdown', function (event) {
      var btn = event.target.closest && event.target.closest('.btn, .level-card, .btn-control, .roster-btn');
      if (!btn) return;
      var rect = btn.getBoundingClientRect();
      var ripple = document.createElement('span');
      ripple.className = 'btn-ripple';
      var size = Math.max(rect.width, rect.height);
      ripple.style.width = size + 'px';
      ripple.style.height = size + 'px';
      ripple.style.left = (event.clientX - rect.left) + 'px';
      ripple.style.top = (event.clientY - rect.top) + 'px';
      btn.appendChild(ripple);
      ripple.addEventListener('animationend', function () { ripple.remove(); });
      setTimeout(function () { ripple.remove(); }, 600);
      btn.classList.add('is-clicked');
      setTimeout(function () { btn.classList.remove('is-clicked'); }, 160);
    });

    /* --------------------------- button actions -------------------------- */

    ui.play.addEventListener('click', function () {
      Audio.play('confirm');
      game.start();
    });

    ui.instructions.addEventListener('click', function () {
      openModal('instructions');
    });

    ui.instructionsClose.addEventListener('click', function () {
      closeModal();
    });

    ui.levels.addEventListener('click', function () {
      openModal('levels');
    });

    ui.levelsClose.addEventListener('click', function () {
      closeModal();
    });

    ui.levelsPlay.addEventListener('click', function () {
      Audio.play('confirm');
      activeModal = null;
      game.start();
    });

    ui.sound.addEventListener('click', function () {
      Audio.toggle();
      updateSoundUI();
    });

    ui.exit.addEventListener('click', function () {
      openModal('exitConfirm');
    });

    ui.exitCancel.addEventListener('click', function () {
      closeModal();
    });

    ui.exitConfirm.addEventListener('click', function () {
      Audio.play('exit');
      activeModal = null;
      game.exit();
      // Only attempt to close tabs opened by a script; otherwise show farewell screen.
      if (global.opener && !global.opener.closed) {
        try { global.close(); } catch (e) { /* browser blocked close */ }
      }
    });

    ui.reenter.addEventListener('click', function () {
      Audio.play('confirm');
      game.returnToMenu();
    });

    wireStepButton(ui.playerHUD.down, -1);
    wireStepButton(ui.playerHUD.up, 1);

    ui.playerHUD.fine.addEventListener('click', function () {
      game.player.setFineMode(!game.player.fineMode);
    });

    ui.playerHUD.confirm.addEventListener('click', function () {
      game.player.confirm();
    });

    ui.pauseButton.addEventListener('click', function () {
      Audio.play('click');
      game.togglePause();
    });

    ui.resume.addEventListener('click', function () {
      Audio.play('confirm');
      game.resume();
    });

    ui.menuButton.addEventListener('click', function () {
      Audio.play('close');
      activeModal = null;
      game.setState(JA.STATE.MENU);
    });

    /* ---------------------------- keyboard ------------------------------- */

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (activeModal) {
          event.preventDefault();
          closeModal();
        } else if (game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED) {
          event.preventDefault();
          game.togglePause();
        }
        return;
      }
      if ((event.key === 'p' || event.key === 'P') && !activeModal) {
        if (game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED) {
          event.preventDefault();
          game.togglePause();
        }
        return;
      }
      if ((event.key === 'm' || event.key === 'M') && !activeModal) {
        event.preventDefault();
        Audio.toggle();
        updateSoundUI();
        return;
      }
      if ((event.key === 'Enter' || event.key === ' ') && game.state === JA.STATE.MENU && !activeModal) {
        if (event.target.tagName !== 'BUTTON') {
          event.preventDefault();
          Audio.play('confirm');
          game.start();
        }
      }
    });

    updateLevelUI();
    updateSoundUI();
    syncUI();
    game.startLoop();
    JA.currentGame = game;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
