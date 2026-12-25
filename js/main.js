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
      hudLevel: document.getElementById('hud-level'),
      hudTime: document.getElementById('hud-time'),
      hudTimerPill: document.getElementById('hud-timer-pill'),
      hudObjectiveText: document.getElementById('hud-objective-text'),
      playerBar: document.getElementById('player-bar'),
      playerHUD: {
        name: document.getElementById('player-tower-name'),
        status: document.getElementById('player-status'),
        level: document.getElementById('hud-level'),
        objectiveText: document.getElementById('hud-objective-text'),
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
        light: document.getElementById('hud-light'),
        lightValue: document.getElementById('hud-light-value'),
        roster: document.getElementById('tower-roster')
      },
      overlays: {
        menu: document.getElementById('menu-screen'),
        instructions: document.getElementById('instructions-screen'),
        levels: document.getElementById('levels-screen'),
        exitConfirm: document.getElementById('exit-screen'),
        farewell: document.getElementById('farewell-screen'),
        pause: document.getElementById('pause-screen'),
        success: document.getElementById('success-screen'),
        failure: document.getElementById('failure-screen'),
        tutorial: document.getElementById('tutorial-screen')
      },
      play: document.getElementById('play-button'),
      instructions: document.getElementById('instructions-button'),
      tutorialButton: document.getElementById('tutorial-button'),
      levels: document.getElementById('levels-button'),
      sound: document.getElementById('sound-button'),
      soundIcon: document.getElementById('sound-icon'),
      soundLabel: document.getElementById('sound-label'),
      menuLevelBadge: document.getElementById('menu-level-badge'),
      exit: document.getElementById('exit-button'),
      instructionsClose: document.getElementById('instructions-close'),
      tutorialClose: document.getElementById('tutorial-close'),
      tutorialPrev: document.getElementById('tutorial-prev'),
      tutorialNext: document.getElementById('tutorial-next'),
      tutorialProgressText: document.getElementById('tutorial-progress-text'),
      tutorialContent: document.querySelector('#tutorial-screen .tutorial-content'),
      levelGrid: document.getElementById('level-grid'),
      levelsPlay: document.getElementById('levels-play'),
      levelsClose: document.getElementById('levels-close'),
      exitConfirm: document.getElementById('exit-confirm'),
      exitCancel: document.getElementById('exit-cancel'),
      reenter: document.getElementById('reenter-button'),
      pauseButton: document.getElementById('pause-button'),
      resume: document.getElementById('resume-button'),
      menuButton: document.getElementById('menu-button'),
      tutorial: document.getElementById('tutorial-coach'),
      tutorialStep: document.getElementById('tutorial-step'),
      tutorialTitle: document.getElementById('tutorial-title'),
      tutorialBody: document.getElementById('tutorial-body'),
      tutorialDots: document.getElementById('tutorial-dots'),
      tutorialToggle: document.getElementById('tutorial-toggle'),
      successTitle: document.getElementById('success-title'),
      successEyebrow: document.getElementById('success-eyebrow'),
      successSubtitle: document.getElementById('success-subtitle'),
      successReadings: document.getElementById('success-readings'),
      successNext: document.getElementById('success-next'),
      successReplay: document.getElementById('success-replay'),
      successMenu: document.getElementById('success-menu'),
      failureEyebrow: document.getElementById('failure-eyebrow'),
      failureTitle: document.getElementById('failure-title'),
      failureSubtitle: document.getElementById('failure-subtitle'),
      failureDetails: document.getElementById('failure-details'),
      failureRetry: document.getElementById('failure-retry'),
      failureMenu: document.getElementById('failure-menu'),
      hazardBanner: document.getElementById('hazard-banner'),
      hazardIcon: document.getElementById('hazard-icon'),
      hazardName: document.getElementById('hazard-name'),
      hazardTimer: document.getElementById('hazard-timer'),
      hazardMessage: document.getElementById('hazard-message'),
      hazardBar: document.getElementById('hazard-bar')
    };

    var activeModal = null;
    var tutorialDismissed = false;

    var TUTORIAL_STEPS = [
      {
        title: 'Select an anemometer node',
        body: 'Click either jade tower or press 1 / 2 to choose the West or East node. Each node has a jade-tablet anemometer with a rotor (0°–90°) and a wind-speed gauge.'
      },
      {
        title: 'Turn the rotor angle',
        body: 'Use − / + buttons, A / D or ← / → to rotate 0°–90°. Hold a key or button for smooth motion; turning right raises the wind reading. The gauge glows green when within ±1.5 kt of the target.'
      },
      {
        title: 'Equalize both wind gauges',
        body: 'Both nodes share one ' + JA.LEVEL1.target + ' kt target. Bring each gauge into the green band so West and East read the same wind speed. The equalization plaque shows the shared target and live spread.'
      },
      {
        title: 'Confirm both nodes',
        body: 'Both gauges are aligned! Press Space or Confirm on each green node to complete the lesson. A calibrated node stays green even if you later adjust it.'
      },
      {
        title: 'Lesson complete — gauges in harmony',
        body: 'Both anemometers read the shared ' + JA.LEVEL1.target + ' kt wind. Try Stage 2 for a new challenge, or restart with R.'
      }
    ];

    /* ----------------------- full tutorial screen ------------------------ */
    var TUTORIAL_PAGES = [
      { title: 'What is a Jade Anemometer?', body: 'Each tower carries a jade-tablet anemometer. Its rotor angle (0°–90°) controls how much wind the gauge reads. Your job is to tune every tower so its wind-speed gauge lands in the green band at the target reading.' },
      { title: 'Select a Tower', body: 'Click/tap a tower on the terrace, use the roster buttons, press 1–6 to jump directly, or use W/S/Tab to cycle. The selected tower shows a highlight and its readings appear in the control bar.' },
      { title: 'Adjust Rotor Angle', body: 'Use A/D or Left/Right arrows to turn the rotor. Hold for smooth movement. You can also use the −/+ buttons, drag on the control area, or use the mouse wheel. Press Shift or toggle Fine mode for 1° precision.' },
      { title: 'Read the Gauge', body: 'The gauge shows current wind speed vs target. Green = within ±1.5 kt (aligned). Yellow = close. Red = far off. The angle indicator shows 0°–90°.' },
      { title: 'Confirm Calibration', body: 'When a tower is in the green band, press Space or click Confirm to lock it in. A confirmed tower stays calibrated as long as it remains green. If it drifts out, you must realign it.' },
      { title: 'Wind-Speed Equalization (Stages 1–3,5)', body: 'Some stages require all towers to match one shared target (52 kt in Stages 2/3/5, 35 kt in Stage 1). Every tower must be green and the spread between towers must be within 3.0 kt before all can be confirmed.' },
      { title: 'Independent Targets (Stage 4)', body: 'Stage 4 gives each tower its own target. There is no shared spread rule, but every tower must be calibrated to its own green band.' },
      { title: 'Spotlight & Shadow (Stage 2+)', body: 'A rotating searchlight sweeps the terrace. Towers outside the beam are in shadow: their readings are hidden on the plaque, but the tower still works. You can select and adjust shadowed towers by memory/feel and by watching the control bar when selected.' },
      { title: 'Cracking Counterweights (Stage 2+)', body: 'Stone counterweights crack above uncalibrated towers. When a warning appears, select that tower to brace it before the timer ends. A braced/selected tower deflects the stone safely. If you ignore it, the stone hits and jolts the rotor angle, costing time and progress.' },
      { title: 'Win & Lose Conditions', body: 'Win: calibrate every required tower (all green, confirmed; equalization stages also within spread). Lose: run out of time, or take too many unbraced counterweight hits (Stages 2–5 allow 3 hits). The timer is shown in the HUD.' },
      { title: 'Controls Summary', body: 'Mouse/touch: click tower to select, drag/wheel/± buttons to adjust, Confirm button to lock. Keyboard: 1–6 select tower, W/S/Tab cycle, A/D or ←/→ adjust, Shift=fine, Space=confirm, R=restart, P/Esc=pause, M=mute, Enter=next/retry on end screens.' },
      { title: 'Strategy Tips', body: 'Start with the easiest tower to read. In equalization stages, bring towers close together before confirming. When a counterweight warning appears, switch to that tower immediately to brace it. Use Fine mode (1°) for final alignment.' }
    ];
    var tutorialPage = 0;

    function renderTutorialPage() {
      if (!ui.tutorialContent) return;
      var total = TUTORIAL_PAGES.length;
      if (tutorialPage < 0) tutorialPage = 0;
      if (tutorialPage >= total) tutorialPage = total - 1;
      var page = TUTORIAL_PAGES[tutorialPage];
      ui.tutorialContent.innerHTML = '<h3>' + (tutorialPage + 1) + '. ' + page.title + '</h3><p>' + page.body + '</p>';
      if (ui.tutorialProgressText) ui.tutorialProgressText.textContent = 'Step ' + (tutorialPage + 1) + ' of ' + total;
      if (ui.tutorialPrev) ui.tutorialPrev.disabled = tutorialPage === 0;
      if (ui.tutorialNext) ui.tutorialNext.querySelector ? (ui.tutorialNext.textContent = tutorialPage === total - 1 ? 'Done' : 'Next →') : (ui.tutorialNext.textContent = 'Next');
    }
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
        tutorialDismissed = false;
        ui.tutorialToggle.textContent = 'Hide';
        ui.tutorialToggle.setAttribute('aria-label', 'Hide tutorial guide');
        renderRoster(towers);
      },
      onHUDChange: function () {
        updateTimerHUD();
        updateTutorial();
      },
      onWin: function (summary) {
        populateSuccess(summary);
      },
      onFail: function (summary) {
        populateFailure(summary);
      },
      onFrame: function () {
        updateHazardBanner();
        updateTimerHUD();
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

    /* ---------------------- stage 1 tutorial coach ----------------------- */

    function tutorialStepIndex() {
      var towers = game.towers;
      var player = game.player;
      if (towers.length !== 2 || !towers[0].equalize) return -1;
      if (towers[0].calibrated && towers[1].calibrated) return 4;
      if (player.selectedIndex < 0) return 0;
      if (!player.adjustedThisLevel) return 1;
      var bothGreen = towers.every(function (t) {
        return JA.Puzzle.readingOf(t).level === 'green';
      });
      return bothGreen ? 3 : 2;
    }

    function updateTutorial() {
      var active = game.selectedLevel === 1 &&
        (game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED) &&
        !tutorialDismissed;
      ui.tutorial.classList.toggle('hidden', !active);
      if (!active) return;
      var step = tutorialStepIndex();
      if (step < 0) return;
      var data = TUTORIAL_STEPS[step];
      var done = game.towers.filter(function (t) { return t.calibrated; }).length;
      ui.tutorial.dataset.step = String(Math.min(step + 1, 4));
      ui.tutorialStep.textContent = step === 4 ? 'COMPLETE' : 'STEP ' + (step + 1) + ' / 4';
      ui.tutorialTitle.textContent = data.title;
      ui.tutorialBody.textContent = (step === 2 || step === 3)
        ? data.body + ' (' + done + ' / ' + game.towers.length + ' balanced)'
        : data.body;
      var dots = ui.tutorialDots.children;
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('is-done', i < step || step === 4);
        dots[i].classList.toggle('is-current', i === step && step < 4);
      }
    }

    /* --------------------- counterweight hazard banner ------------------- */

    var lastHazardSig = '';
    function updateHazardBanner() {
      var playing = game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED;
      var status = playing && game.hazards ? game.hazards.status() : null;
      var banner = status && status.banner;
      var visible = Boolean(banner);
      ui.hazardBanner.classList.toggle('hidden', !visible);
      if (!visible) {
        lastHazardSig = '';
        return;
      }
      var level = banner.deflected || banner.braced || banner.state === 'rubble' && banner.deflected
        ? 'safe' : (banner.state === 'warning' ? 'warning' : 'danger');
      var pct = Math.round(banner.progress * 100);
      var timer = banner.state === 'warning' ? banner.remaining.toFixed(1) + 's' : (banner.deflected ? '✓' : '!');
      var sig = [level, banner.name, banner.message, timer, pct].join('|');
      if (sig === lastHazardSig) return;
      lastHazardSig = sig;
      ui.hazardBanner.dataset.level = level;
      ui.hazardBanner.dataset.state = banner.state;
      ui.hazardIcon.textContent = level === 'safe' ? '✓' : '⚠';
      ui.hazardName.textContent = banner.name;
      ui.hazardTimer.textContent = timer;
      ui.hazardMessage.textContent = banner.message;
      ui.hazardBar.style.width = pct + '%';
    }

    function formatTime(sec) {
      sec = Math.max(0, Math.ceil(sec));
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function updateTimerHUD() {
      if (!ui.hudTime) return;
      var playing = game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED || game.state === JA.STATE.FAILED || game.state === JA.STATE.WON;
      if (!playing) {
        ui.hudTime.textContent = '--:--';
        if (ui.hudTimerPill) ui.hudTimerPill.dataset.urgency = 'normal';
        return;
      }
      ui.hudTime.textContent = formatTime(game.timeRemaining);
      var urgent = game.timeRemaining <= 15 ? 'critical' : (game.timeRemaining <= 30 ? 'warning' : 'normal');
      if (ui.hudTimerPill) ui.hudTimerPill.dataset.urgency = urgent;
    }

    /* ------------------------- success screen ---------------------------- */

    function populateSuccess(summary) {
      if (!summary) return;
      var isFinal = game.selectedLevel >= JA.LEVELS.length;
      ui.successEyebrow.textContent = isFinal ? 'Imperial Trial Complete' : 'Stage ' + summary.level + ' Cleared';
      ui.successTitle.textContent = summary.equalize ? 'Garden in Balance' : 'Anemometers Calibrated';
      ui.successSubtitle.textContent = summary.equalize
        ? 'All ' + summary.readings.length + ' wind-speed gauges are equalized within the green band — maximum spread ' + summary.spread.toFixed(1) + ' kt.'
        : 'Every required wind-speed gauge is calibrated and aligned.';

      ui.successReadings.innerHTML = '';
      summary.readings.forEach(function (r) {
        var row = document.createElement('div');
        row.className = 'success-row';
        row.innerHTML =
          '<span class="success-check" aria-hidden="true">✓</span>' +
          '<span class="success-name">' + r.name + '</span>' +
          '<span class="success-value">' + JA.Wind.format(r.speed) + '</span>' +
          '<span class="success-target">target ' + JA.Wind.format(r.target) + '</span>';
        ui.successReadings.appendChild(row);
      });

      ui.successNext.querySelector('.btn-label').textContent = isFinal ? 'All Stages Cleared' : 'Next Stage → ' + (summary.level + 1);
      ui.successNext.disabled = isFinal;
      ui.successReplay.querySelector('.btn-label').textContent = 'Restart Stage ' + summary.level;
    }

    function populateFailure(summary) {
      if (!summary) return;
      var levelCfg = JA.LEVELS.filter(function (l) { return l.id === summary.level; })[0];
      var levelName = levelCfg ? levelCfg.name : ('Stage ' + summary.level);
      ui.failureEyebrow.textContent = 'Stage ' + summary.level + ' Failed';
      ui.failureTitle.textContent = 'The Garden Falls Out of Balance';
      ui.failureSubtitle.textContent = summary.reason + (summary.detail ? ' ' + summary.detail : '');

      ui.failureDetails.innerHTML = '';
      var rows = [
        { label: 'Stage', value: levelName },
        { label: 'Time left', value: formatTime(summary.timeRemaining) + ' / ' + formatTime(summary.timeLimit) }
      ];
      if (summary.maxHits > 0) {
        rows.push({ label: 'Counterweight hits', value: String(summary.hits) + ' / ' + String(summary.maxHits) });
      }
      rows.forEach(function (r) {
        var row = document.createElement('div');
        row.className = 'success-row';
        row.innerHTML =
          '<span class="success-check" aria-hidden="true">•</span>' +
          '<span class="success-name">' + r.label + '</span>' +
          '<span class="success-value">' + r.value + '</span>' +
          '<span class="success-target"></span>';
        ui.failureDetails.appendChild(row);
      });

      if (game.towers && game.towers.length) {
        game.towers.forEach(function (t) {
          var reading = JA.Puzzle.readingOf(t);
          var ok = t.calibrated && reading.level === 'green';
          var row = document.createElement('div');
          row.className = 'success-row';
          row.innerHTML =
            '<span class="success-check" aria-hidden="true" style="color:' + (ok ? '#7cf0c3' : '#e8cc86') + '">' + (ok ? '✓' : '○') + '</span>' +
            '<span class="success-name">' + t.name + '</span>' +
            '<span class="success-value">' + JA.Wind.format(reading.speed) + '</span>' +
            '<span class="success-target">' + (ok ? 'calibrated' : ('target ' + JA.Wind.format(reading.target))) + '</span>';
          ui.failureDetails.appendChild(row);
        });
      }

      ui.failureRetry.querySelector('.btn-label').textContent = 'Retry Stage ' + summary.level;
    }
    /* ------------------------- overlay orchestration --------------------- */

    function syncUI() {
      var visible = null;
      if (game.state === JA.STATE.MENU) visible = activeModal || 'menu';
      else if (game.state === JA.STATE.PAUSED) visible = 'pause';
      else if (game.state === JA.STATE.WON) visible = 'success';
      else if (game.state === JA.STATE.FAILED) visible = 'failure';
      else if (game.state === JA.STATE.EXITED) visible = 'farewell';

      Object.keys(ui.overlays).forEach(function (key) {
        ui.overlays[key].classList.toggle('hidden', key !== visible);
      });
      ui.hud.classList.toggle('hidden', game.state === JA.STATE.MENU || game.state === JA.STATE.EXITED);
      ui.playerBar.classList.toggle('hidden', game.state !== JA.STATE.PLAYING && game.state !== JA.STATE.PAUSED);
      ui.pauseButton.setAttribute('aria-label', game.state === JA.STATE.PAUSED ? 'Resume game' : 'Pause game');
      if (game.state !== JA.STATE.PLAYING) stopButtonHold();
      if (ui.hudStage) ui.hudStage.textContent = game.selectedLevel + ' / ' + JA.LEVELS.length;
      if (ui.hudLevel) ui.hudLevel.textContent = String(game.selectedLevel);
      if (ui.hudObjectiveText) ui.hudObjectiveText.textContent = game.objectiveText || game.objectiveTextForLevel(game.selectedLevel) || '';
      if (game.state === JA.STATE.WON && game.winSummary) populateSuccess(game.winSummary);
      if (game.state === JA.STATE.FAILED && game.failSummary) populateFailure(game.failSummary);
      updateTimerHUD();
      updateTutorial();
      updateHazardBanner();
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

    ui.tutorialButton.addEventListener('click', function () {
      tutorialPage = 0;
      renderTutorialPage();
      openModal('tutorial');
    });

    ui.tutorialClose.addEventListener('click', function () {
      closeModal();
    });

    ui.tutorialPrev.addEventListener('click', function () {
      tutorialPage = Math.max(0, tutorialPage - 1);
      renderTutorialPage();
      Audio.play('click');
    });

    ui.tutorialNext.addEventListener('click', function () {
      if (tutorialPage >= TUTORIAL_PAGES.length - 1) {
        closeModal();
        return;
      }
      tutorialPage = Math.min(TUTORIAL_PAGES.length - 1, tutorialPage + 1);
      renderTutorialPage();
      Audio.play('click');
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

    ui.tutorialToggle.addEventListener('click', function () {
      tutorialDismissed = !tutorialDismissed;
      ui.tutorialToggle.textContent = tutorialDismissed ? 'Show guide' : 'Hide';
      ui.tutorialToggle.setAttribute('aria-label', tutorialDismissed ? 'Show tutorial guide' : 'Hide tutorial guide');
      updateTutorial();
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

    ui.successNext.addEventListener('click', function () {
      Audio.play('confirm');
      activeModal = null;
      game.startLevel(Math.min(JA.LEVELS.length, game.selectedLevel + 1));
    });

    ui.successReplay.addEventListener('click', function () {
      Audio.play('confirm');
      activeModal = null;
      game.restartLevel();
    });

    ui.successMenu.addEventListener('click', function () {
      Audio.play('close');
      activeModal = null;
      game.setState(JA.STATE.MENU);
    });

    ui.failureRetry.addEventListener('click', function () {
      Audio.play('confirm');
      activeModal = null;
      game.restartLevel();
    });

    ui.failureMenu.addEventListener('click', function () {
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
        } else if (game.state === JA.STATE.WON || game.state === JA.STATE.FAILED) {
          event.preventDefault();
          Audio.play('close');
          game.setState(JA.STATE.MENU);
        } else if (game.state === JA.STATE.PLAYING || game.state === JA.STATE.PAUSED) {
          event.preventDefault();
          game.togglePause();
        }
        return;
      }
      if (game.state === JA.STATE.WON) {
        if (event.key === 'Enter' && game.selectedLevel < JA.LEVELS.length) {
          event.preventDefault();
          Audio.play('confirm');
          game.startLevel(game.selectedLevel + 1);
          return;
        }
        if (event.key === 'r' || event.key === 'R') {
          event.preventDefault();
          Audio.play('confirm');
          game.restartLevel();
          return;
        }
      }
      if (game.state === JA.STATE.FAILED) {
        if (event.key === 'Enter' || event.key === 'r' || event.key === 'R') {
          event.preventDefault();
          Audio.play('confirm');
          game.restartLevel();
          return;
        }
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

    /* ----------------------- canvas mouse controls ------------------------ */
    function canvasPoint(event) {
      return game.canvasManager.toLogical(event.clientX, event.clientY);
    }

    function pickTowerAt(x, y) {
      var towers = game.towers || [];
      var best = -1;
      var bestDist = Infinity;
      for (var i = 0; i < towers.length; i++) {
        var t = towers[i];
        var dx = x - t.x;
        var dy = y - (t.y - 140 * t.scale);
        var dist = Math.sqrt(dx * dx + dy * dy);
        var radius = 110 * (t.scale || 1);
        if (dist < radius && dist < bestDist) {
          best = i;
          bestDist = dist;
        }
      }
      return best;
    }

    canvas.addEventListener('click', function (event) {
      if (game.state !== JA.STATE.PLAYING && game.state !== JA.STATE.PAUSED) return;
      var pt = canvasPoint(event);
      var idx = pickTowerAt(pt.x, pt.y);
      if (idx >= 0) {
        game.player.select(idx);
      }
    });

    // Drag on canvas to adjust selected tower (supplements player wheel/keyboard controls)
    var dragState = null;
    canvas.addEventListener('pointerdown', function (event) {
      if (game.state !== JA.STATE.PLAYING) return;
      if (event.button !== 0) return;
      var pt = canvasPoint(event);
      var idx = pickTowerAt(pt.x, pt.y);
      if (idx >= 0) {
        game.player.select(idx);
        dragState = { pointerId: event.pointerId, lastY: pt.y, moved: false };
        canvas.setPointerCapture(event.pointerId);
      }
    });
    canvas.addEventListener('pointermove', function (event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      var pt = canvasPoint(event);
      var dy = dragState.lastY - pt.y;
      if (Math.abs(dy) >= 6) {
        var steps = Math.trunc(dy / 6);
        if (steps !== 0) {
          game.player.adjust(steps * (game.player.fineMode ? 1 : 2));
          dragState.lastY = pt.y;
          dragState.moved = true;
        }
      }
    });
    canvas.addEventListener('pointerup', function (event) {
      if (dragState && event.pointerId === dragState.pointerId) dragState = null;
    });
    canvas.addEventListener('pointercancel', function () {
      dragState = null;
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
