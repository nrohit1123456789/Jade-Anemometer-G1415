/**
 * Player - tower selection, calibration and responsive input handling.
 * Supports mouse, touch and keyboard with explicit player states.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var PS = JA.PLAYER_STATE;
  var C = JA.CALIBRATION;
  var CT = JA.CONTROLS;
  var Audio = JA.Audio;

  function clampAngle(angle) {
    return Math.max(C.minAngle, Math.min(C.maxAngle, angle));
  }

  function Player(game) {
    this.game = game;
    this.canvas = game.canvasManager.canvas;
    this.state = PS.IDLE;
    this.selectedIndex = -1;
    this.hoveredIndex = -1;
    this.dragging = false;
    this.dragStartY = 0;
    this.dragStartAngle = 0;
    this.flashMessage = '';
    this.flashTimer = 0;
    this.lastAdjustSound = 0;
    this.fineMode = false;
    this.hold = null;
    this.wheelTarget = null;
    this.adjustFlash = 0;
    this.adjustedThisLevel = false;
    this.lastLightSig = null;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onBlur = this.onBlur.bind(this);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    global.addEventListener('pointerup', this.onPointerUp);
    global.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    global.addEventListener('blur', this.onBlur);
  }

  Player.prototype.towers = function () {
    return this.game.towers;
  };

  Player.prototype.selected = function () {
    return this.selectedIndex >= 0 ? this.towers()[this.selectedIndex] : null;
  };

  Player.prototype.setState = function (next) {
    if (this.state === next) return;
    this.state = next;
    if (this.game.onPlayerStateChange) this.game.onPlayerStateChange(next);
  };

  Player.prototype.windSpeed = function (tower) {
    return JA.Puzzle.speedOf(tower);
  };

  Player.prototype.windStatus = function (tower) {
    return JA.Puzzle.readingOf(tower);
  };

  Player.prototype.gaugeState = function (tower) {
    return this.windStatus(tower).level;
  };

  Player.prototype.hitTest = function (pt) {
    var towers = this.towers();
    for (var i = towers.length - 1; i >= 0; i--) {
      var t = towers[i];
      var asm = t.assembly || JA.ASSEMBLIES[0];
      var halfW = Math.max(62, asm.radius * 1.5) * t.scale;
      var top = t.y - (asm.mast + asm.radius + 24) * t.scale;
      var bottom = t.y + 12;
      if (pt.x >= t.x - halfW && pt.x <= t.x + halfW && pt.y >= top && pt.y <= bottom) return i;
    }
    return -1;
  };

  Player.prototype.flash = function (message, duration) {
    this.flashMessage = message;
    this.flashTimer = duration || 1.8;
  };

  Player.prototype.select = function (index, silent) {
    var towers = this.towers();
    if (index < 0 || index >= towers.length) return;
    this.stopHold();
    this.selectedIndex = index;
    var tower = towers[index];
    this.setState(tower.calibrated ? PS.CALIBRATED : PS.SELECTING);
    if (!silent) {
      Audio.play('select');
      this.flash('Selected ' + (index + 1) + ' · ' + tower.name + ' (' + (index + 1) + ' / ' + towers.length + ')', 1.2);
    }
    this.syncHUD();
  };

  Player.prototype.cycle = function (direction) {
    var count = this.towers().length;
    if (!count) return;
    var next = this.selectedIndex < 0
      ? (direction > 0 ? 0 : count - 1)
      : (this.selectedIndex + direction + count) % count;
    this.select(next);
  };

  Player.prototype.stepSize = function () {
    return this.fineMode ? CT.fineStep : CT.coarseStep;
  };

  Player.prototype.setFineMode = function (on) {
    this.fineMode = Boolean(on);
    Audio.play('select');
    this.flash(this.fineMode ? 'Fine control: 1° steps' : 'Standard control: 5° steps', 1.3);
    this.syncHUD();
  };

  Player.prototype.adjust = function (delta, silent, keepWheel) {
    var tower = this.selected();
    if (!tower || tower.calibrated) return;
    var next = clampAngle(Math.round((tower.angle + delta) * 10) / 10);
    if (next === tower.angle) return;
    tower.angle = next;
    if (!keepWheel) this.wheelTarget = null;
    this.adjustFlash = CT.feedbackDuration;
    this.adjustedThisLevel = true;
    this.setState(PS.ADJUSTING);
    var now = performance.now();
    if (!silent && now - this.lastAdjustSound > 90) {
      Audio.play('click');
      this.lastAdjustSound = now;
    }
    this.syncHUD();
  };

  Player.prototype.nudge = function (direction) {
    this.adjust(direction * this.stepSize());
  };

  Player.prototype.startHold = function (direction) {
    this.hold = { direction: direction, elapsed: 0, active: false };
  };

  Player.prototype.stopHold = function () {
    this.hold = null;
    this.wheelTarget = null;
  };

  Player.prototype.onBlur = function () {
    this.stopHold();
  };

  Player.prototype.confirm = function () {
    if (this.game.state !== JA.STATE.PLAYING) return false;
    var tower = this.selected();
    if (!tower) {
      this.flash('Select a tower first', 1.4);
      Audio.play('error');
      return false;
    }
    if (tower.calibrated) {
      this.flash('Tower already calibrated', 1.2);
      return true;
    }
    if (this.gaugeState(tower) !== 'green') {
      var hint = JA.Puzzle.turnHint(tower);
      var msg;
      if (this.game.spotlightActive && !this.game.isTowerLit(tower)) {
        msg = 'Not aligned — the searchlight hides this reading.';
      } else if (hint) {
        msg = 'Not aligned — ' + (hint.direction === 'increase'
          ? 'turn rotor up about ' + hint.degrees + '°'
          : 'turn rotor down about ' + hint.degrees + '°') +
          ' to ' + JA.Wind.format(tower.target);
      } else {
        msg = 'Not aligned — match the green band of ' + JA.Wind.format(tower.target);
      }
      this.flash(msg, 1.7);
      Audio.play('error');
      return false;
    }
    if (!JA.Puzzle.canCalibrate(tower, this.towers())) {
      var spreadNow = JA.Puzzle.spreadOf(this.towers());
      this.flash('Spread too wide — this node is ' + spreadNow.toFixed(1) + ' kt from the others (max ' + JA.Puzzle.maxSpread() + ' kt).', 1.8);
      Audio.play('error');
      return false;
    }
    tower.calibrated = true;
    Audio.play('calibrate');
    var doneCount = this.towers().filter(function (t) { return t.calibrated; }).length;
    var allDone = doneCount === this.towers().length;
    this.setState(allDone ? PS.COMPLETE : PS.CALIBRATED);
    if (allDone) {
      this.flash('All gauges equalized — stage complete!', 1.8);
    } else {
      this.flash(tower.name + ' equalized · ' + doneCount + ' / ' + this.towers().length + ' nodes balanced', 1.6);
    }
    this.syncHUD();
    this.game.evaluateCompletion();
    if (!this.game.winSummary) {
      // Stage not won yet; play fail if spread exceeded
      var res = this.game.evaluateCompletion(this.towers);
      if (!res.ok && res.reason === 'spread') {
        Audio.play('fail');
      }
    }
    return true;
  };

  /** Reset player interaction state when a stage starts or restarts. */
  Player.prototype.reset = function () {
    this.selectedIndex = -1;
    this.hoveredIndex = -1;
    this.dragging = false;
    this.flashMessage = '';
    this.flashTimer = 0;
    this.fineMode = false;
    this.adjustFlash = 0;
    this.adjustedThisLevel = false;
    this.lastLightSig = null;
    this.stopHold();
    this.setState(PS.IDLE);
    this.syncHUD();
  };

  Player.prototype.onPointerDown = function (event) {
    if (this.game.state !== JA.STATE.PLAYING) return;
    var pt = this.game.canvasManager.toLogical(event.clientX, event.clientY);
    var index = this.hitTest(pt);
    if (index < 0) {
      this.dragging = false;
      return;
    }
    this.select(index);
    this.dragging = true;
    this.dragStartY = pt.y;
    this.dragStartAngle = this.towers()[index].angle;
    this.canvas.classList.add('is-dragging');
    if (this.canvas.setPointerCapture) {
      try { this.canvas.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }
    }
  };

  Player.prototype.onPointerMove = function (event) {
    if (this.game.state !== JA.STATE.PLAYING) return;
    var pt = this.game.canvasManager.toLogical(event.clientX, event.clientY);
    this.hoveredIndex = this.hitTest(pt);
    this.canvas.classList.toggle('is-hovering-tower', this.hoveredIndex >= 0);
    if (this.dragging && this.selectedIndex >= 0) {
      var sensitivity = (event.shiftKey || this.fineMode) ? CT.dragFineSensitivity : CT.dragSensitivity;
      var delta = (this.dragStartY - pt.y) * sensitivity;
      var targetAngle = clampAngle(this.dragStartAngle + delta);
      var tower = this.selected();
      if (tower) {
        var rounded = Math.round(targetAngle / C.fineStep) * C.fineStep;
        if (rounded !== tower.angle) this.adjust(rounded - tower.angle);
      }
    }
  };

  Player.prototype.onPointerUp = function () {
    if (!this.dragging) return;
    this.dragging = false;
    this.canvas.classList.remove('is-dragging');
    var tower = this.selected();
    if (tower) this.setState(tower.calibrated ? PS.CALIBRATED : PS.SELECTING);
  };

  Player.prototype.onWheel = function (event) {
    if (this.game.state !== JA.STATE.PLAYING) return;
    event.preventDefault();
    var pt = this.game.canvasManager.toLogical(event.clientX, event.clientY);
    var index = this.hitTest(pt);
    if (index >= 0 && index !== this.selectedIndex) this.select(index, true);
    var tower = this.selected();
    if (!tower || tower.calibrated) return;
    var direction = event.deltaY < 0 ? 1 : -1;
    var current = this.wheelTarget !== null ? this.wheelTarget : tower.angle;
    this.wheelTarget = clampAngle(current + direction * this.stepSize());
    this.adjustFlash = CT.feedbackDuration;
    this.setState(PS.ADJUSTING);
    // Begin easing immediately so feedback is visible on the same frame.
    this.updateWheel(1 / 60);
  };

  Player.prototype.updateWheel = function (dt) {
    if (this.wheelTarget === null) return;
    var tower = this.selected();
    if (!tower || tower.calibrated || this.wheelTarget === tower.angle) {
      this.wheelTarget = null;
      return;
    }
    var delta = this.wheelTarget - tower.angle;
    var maxStep = CT.wheelEaseRate * dt;
    var move = Math.abs(delta) <= maxStep ? delta : Math.sign(delta) * maxStep;
    this.adjust(move, true, true);
    if (Math.abs(this.wheelTarget - tower.angle) < 0.1) {
      tower.angle = this.wheelTarget;
      this.wheelTarget = null;
      this.syncHUD();
    }
  };

  Player.prototype.onKeyDown = function (event) {
    if (this.game.state !== JA.STATE.PLAYING) return;
    var key = event.key;
    var step = event.shiftKey ? CT.fineStep : this.stepSize();
    var count = this.towers().length;
    if (/^[1-6]$/.test(key)) {
      event.preventDefault();
      this.select(Number(key) - 1);
    } else if (key === 'w' || key === 'W' || key === 'ArrowUp' || (key === 'Tab' && event.shiftKey)) {
      event.preventDefault();
      this.cycle(-1);
    } else if (key === 's' || key === 'S' || key === 'ArrowDown' || key === 'Tab') {
      event.preventDefault();
      this.cycle(1);
    } else if (key === 'Home') {
      event.preventDefault();
      this.select(0);
    } else if (key === 'End') {
      event.preventDefault();
      this.select(count - 1);
    } else if (key === 'a' || key === 'A' || key === 'ArrowLeft') {
      event.preventDefault();
      if (event.repeat) return;
      if (!this.hold || this.hold.direction !== -1) {
        this.adjust(-step);
        this.startHold(-1);
      }
    } else if (key === 'd' || key === 'D' || key === 'ArrowRight') {
      event.preventDefault();
      if (event.repeat) return;
      if (!this.hold || this.hold.direction !== 1) {
        this.adjust(step);
        this.startHold(1);
      }
    } else if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      this.stopHold();
      this.confirm();
    } else if (key === 'r' || key === 'R') {
      event.preventDefault();
      this.stopHold();
      this.game.restartLevel();
    }
  };

  Player.prototype.onKeyUp = function (event) {
    var key = event.key;
    if (key === 'a' || key === 'A' || key === 'ArrowLeft' ||
        key === 'd' || key === 'D' || key === 'ArrowRight') {
      this.stopHold();
    }
  };

  Player.prototype.update = function (dt) {
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.flashTimer === 0) this.flashMessage = '';
    }
    if (this.adjustFlash > 0) {
      this.adjustFlash = Math.max(0, this.adjustFlash - dt);
    }
    if (this.game.state !== JA.STATE.PLAYING) return;

    if (this.hold) {
      this.hold.elapsed += dt;
      if (this.hold.elapsed >= CT.holdDelay) {
        this.hold.active = true;
        var rate = this.fineMode ? CT.fineHoldRate : CT.holdRate;
        this.adjust(this.hold.direction * rate * dt);
      }
    }
    this.updateWheel(dt);

    // Keep light-status HUD and roster indicators in sync with the sweeping beam.
    var sig = this.game.spotlightActive
      ? this.towers().map(function (t) { return t.lit ? '1' : '0'; }).join('')
      : null;
    if (sig !== this.lastLightSig) {
      this.lastLightSig = sig;
      this.syncHUD();
    }
  };

  /** Push current selection/calibration telemetry into the control bar. */
  Player.prototype.syncHUD = function () {
    var hud = this.game.playerHUD;
    if (!hud) return;
    var tower = this.selected();
    var labels = {};
    labels[PS.IDLE] = 'Idle';
    labels[PS.SELECTING] = 'Selecting';
    labels[PS.ADJUSTING] = 'Adjusting';
    labels[PS.CALIBRATED] = 'Calibrated';
    labels[PS.COMPLETE] = 'Stage Complete';

    hud.status.textContent = labels[this.state] || this.state;
    hud.status.dataset.state = this.state.toLowerCase();
    hud.name.textContent = tower ? tower.name : 'Select a tower';
    hud.angle.textContent = tower ? Math.round(tower.angle) + '° ' + JA.compassLabel(tower.angle) : '--°';
    if (hud.angleFill) {
      var pct = tower ? Math.max(0, Math.min(100, (tower.angle / 90) * 100)) : 0;
      hud.angleFill.style.width = pct + '%';
      hud.angleMarker.style.left = pct + '%';
    }
    if (hud.fine) {
      hud.fine.setAttribute('aria-pressed', this.fineMode ? 'true' : 'false');
      hud.fine.textContent = this.fineMode ? 'Fine 1°' : 'Standard 5°';
      hud.fine.classList.toggle('is-active', this.fineMode);
    }
    hud.down.querySelector('.btn-control-step').textContent = this.fineMode ? '1°' : '5°';
    hud.up.querySelector('.btn-control-step').textContent = this.fineMode ? '1°' : '5°';

    var active = tower || this.towers()[0];
    var status = tower ? this.windStatus(tower) : null;
    var ambient = active ? JA.Wind.ambient(active) : 0;
    var lit = Boolean(tower && this.game.isTowerLit(tower));
    var obscured = Boolean(tower && this.game.spotlightActive && !lit);
    var topWind = document.getElementById('hud-wind');
    if (topWind) {
      topWind.textContent = obscured ? '?? · ? kt' : (status ? JA.Wind.format(status.speed) : JA.Wind.format(ambient));
      topWind.dataset.level = obscured ? 'shadow' : (status ? status.level : 'neutral');
    }
    hud.wind.textContent = obscured ? '?? · ? kt' : (status ? JA.Wind.format(status.speed) : JA.Wind.format(ambient));
    hud.target.textContent = obscured ? '?? · ? kt' : (active ? JA.Wind.format(active.target) : '--');
    hud.gauge.dataset.level = obscured ? 'shadow' : (status ? status.level : 'neutral');
    hud.gauge.textContent = obscured
      ? '☾ Obscured — gauge hidden'
      : (status
        ? (status.level === 'green'
          ? '✓ Aligned (' + JA.Wind.formatDelta(status.delta) + ')'
          : JA.Wind.formatDelta(status.delta) + (status.delta > 0 ? ' ↓' : ' ↑'))
        : 'No selection');
    if (hud.light) {
      hud.light.classList.toggle('hidden', !this.game.spotlightActive);
      hud.lightValue.textContent = lit ? 'In beam' : 'In shadow';
      hud.light.dataset.level = lit ? 'lit' : 'shadow';
    }
    // Level display
    if (hud.level) {
      hud.level.textContent = this.game.selectedLevel;
      hud.level.dataset.level = this.game.selectedLevel >= 5 ? 'completed' : '';
    }
    // Objective text
    if (hud.objectiveText) {
      var obj = this.game.objectiveText || this.game.objectiveTextForLevel(this.game.selectedLevel);
      hud.objectiveText.textContent = obj;
    }
    hud.confirm.disabled = !tower || tower.calibrated;
    hud.down.disabled = !tower || tower.calibrated;
    hud.up.disabled = !tower || tower.calibrated;

    if (hud.roster) {
      var buttons = hud.roster.querySelectorAll('.roster-btn');
      for (var i = 0; i < buttons.length; i++) {
        var btn = buttons[i];
        var t = this.towers()[i];
        if (!t) continue;
        var st = this.windStatus(t);
        var inShadow = this.game.spotlightActive && !this.game.isTowerLit(t);
        var hz = this.game.hazards;
        var warning = Boolean(hz && hz.active && hz.activeIndex >= 0 &&
          hz.items[hz.activeIndex].towerIndex === i && hz.items[hz.activeIndex].state === 'warning');
        btn.classList.toggle('is-selected', i === this.selectedIndex);
        btn.classList.toggle('is-calibrated', t.calibrated);
        btn.classList.toggle('is-in-shadow', inShadow);
        btn.classList.toggle('is-warning', warning);
        btn.dataset.shadow = inShadow ? 'true' : 'false';
        btn.dataset.warning = warning ? 'true' : 'false';
        btn.setAttribute('aria-pressed', i === this.selectedIndex ? 'true' : 'false');
        btn.title = t.name + (inShadow ? ' (in shadow)' : ' (in beam)');
        var dot = btn.querySelector('.roster-dot');
        if (dot) dot.dataset.level = inShadow && !t.calibrated ? 'shadow' : (t.calibrated ? 'calibrated' : st.level);
      }
    }

    if (this.game.onHUDChange) this.game.onHUDChange();
  };

  JA.Player = Player;
})(window);
