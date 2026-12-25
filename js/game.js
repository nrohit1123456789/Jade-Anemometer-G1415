/**
 * Game - core loop, state machine and imperial terrace environment.
 * Phase 2 establishes the atmospheric garden, stone platforms, jade
 * decorations and calibration towers; gameplay systems follow in later phases.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var Audio = JA.Audio;

  function Game(options) {
    this.canvasManager = new JA.CanvasManager(options.canvas);
    this.onStateChange = options.onStateChange || function () {};
    this.onPlayerStateChange = options.onPlayerStateChange || function () {};
    this.onTowersChange = options.onTowersChange || function () {};
    this.onHUDChange = options.onHUDChange || function () {};
    this.onWin = options.onWin || function () {};
    this.onFail = options.onFail || function () {};
    this.onFrame = options.onFrame || function () {};
    this.playerHUD = options.playerHUD || null;
    this.state = JA.STATE.MENU;
    this.selectedLevel = 1;
    this.time = 0;
    this.timeRemaining = 0;
    this.timeLimit = 0;
    this.failReason = null;
    this.failSummary = null;
    this.rotorAngle = 0;
    this.lastFrame = 0;
    this.running = false;
    this.targetParallax = 0;
    this.parallax = 0;
    this.spotlightActive = false;
    this.spotlightAngle = 0;
    this.lastTowerSyncSig = null;

    this.windStreaks = this.createWindStreaks(JA.SETTINGS.windStreakCount);
    this.clouds = this.createClouds(JA.SETTINGS.cloudCount);
    this.motes = this.createMotes(JA.SETTINGS.moteCount);
    this.towers = this.decorativeTowers();
    this.player = new JA.Player(this);
    this.hazards = new JA.CounterweightSystem(this);
    this.windParticles = [];

    this.tick = this.tick.bind(this);
    this.handleResize = this.canvasManager.resize.bind(this.canvasManager);
    this.handleVisibility = this.handleVisibility.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);

    global.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.canvasManager.canvas.addEventListener('pointermove', this.handlePointerMove);
  }

  Game.prototype.createWindStreaks = function (count) {
    var streaks = [];
    for (var i = 0; i < count; i++) {
      streaks.push({
        x: Math.random() * JA.VIEW.width,
        y: 100 + Math.random() * (JA.VIEW.height * 0.55),
        speed: 55 + Math.random() * 115,
        length: 40 + Math.random() * 90,
        width: 1 + Math.random() * 1.8,
        alpha: 0.10 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2
      });
    }
    return streaks;
  };

  Game.prototype.createClouds = function (count) {
    var clouds = [];
    for (var i = 0; i < count; i++) {
      clouds.push({
        x: (i / count) * JA.VIEW.width + Math.random() * 90,
        y: 70 + Math.random() * 210,
        speed: 5 + Math.random() * 9,
        scale: 0.55 + Math.random() * 0.85,
        alpha: 0.05 + Math.random() * 0.08
      });
    }
    return clouds;
  };

  Game.prototype.createMotes = function (count) {
    var motes = [];
    for (var i = 0; i < count; i++) {
      motes.push({
        x: 80 + Math.random() * (JA.VIEW.width - 160),
        y: 160 + Math.random() * (JA.VIEW.height - 240),
        radius: 1 + Math.random() * 1.6,
        alpha: 0.25 + Math.random() * 0.5,
        drift: 0.4 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2
      });
    }
    return motes;
  };

  Game.prototype.decorativeTowers = function () {
    return JA.TOWERS.map(function (t, i) {
      return {
        x: t.x, y: t.y, scale: t.scale, angle: t.angle, speed: t.speed,
        target: t.target, baseWind: t.baseWind, name: t.name,
        windConfig: JA.Wind.makeConfig({ x: t.x, y: t.y, scale: t.scale }, i, 1),
        assembly: JA.ASSEMBLIES[i],
        spin: (t.angle * Math.PI) / 180, tilt: 0, spinRate: 0, calibrated: false
      };
    });
  };

  Game.prototype.handlePointerMove = function (event) {
    var pt = this.canvasManager.toLogical(event.clientX, event.clientY);
    this.targetParallax = ((pt.x / JA.VIEW.width) - 0.5) * -2 * JA.SETTINGS.parallaxStrength;
  };

  Game.prototype.setState = function (next) {
    if (this.state === next) return;
    this.state = next;
    if (next === JA.STATE.MENU || next === JA.STATE.EXITED) {
      this.spotlightActive = false;
      this.spotlightAngle = 0;
      this.hazards.reset();
      this.towers = this.decorativeTowers();
      this.player.reset();
      this.onTowersChange(this.towers);
    }
    this.onStateChange(next);
  };

  Game.prototype.setLevel = function (id) {
    var level = JA.LEVELS.filter(function (l) { return l.id === id; })[0];
    if (!level) return false;
    this.selectedLevel = level.id;
    return true;
  };

  Game.prototype.startLevel = function (levelId) {
    this.setLevel(levelId);
    var levelCfg = JA.LEVELS.filter(function (l) { return l.id === this.selectedLevel; }, this)[0];
    this.timeLimit = levelCfg ? (levelCfg.timeLimit || 150) : 150;
    this.timeRemaining = this.timeLimit;
    this.failReason = null;
    this.failSummary = null;
    this.winSummary = null;
    this.towers = JA.createLevelTowers(this.selectedLevel);
    this.spotlightActive = this.selectedLevel >= JA.SPOTLIGHT.minLevel;
    this.spotlightAngle = 0;
    for (var i = 0; i < this.towers.length; i++) {
      this.towers[i].lit = this.isTowerLit(this.towers[i]);
    }
    // Initialize wind particles Tied to each tower's wind speed.
    this.windParticles = [];
    for (var i = 0; i < this.towers.length; i++) {
      var tower = this.towers[i];
      var w = JA.Puzzle.speedOf(tower);
      for (var p = 0; p < 8; p++) {
        this.windParticles.push({
          x: tower.x + (Math.random() - 0.5) * 80,
          y: tower.y + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 0.5 + w * 0.02,
          vy: (Math.random() - 0.5) * 0.3,
          life: 1,
          decay: 0.005 + Math.random() * 0.003,
          wind: w
        });
      }
    }
    this.syncTowers();
    this.hazards.reset();
    this.player.reset();
    this.objectiveText = this.objectiveTextForLevel(this.selectedLevel);
    this.onTowersChange(this.towers);
    if (this.state === JA.STATE.PLAYING) {
      // Already playing (restart/level switch) — force UI sync since setState would no-op.
      this.onStateChange(this.state);
    } else {
      this.setState(JA.STATE.PLAYING);
    }
  };

  /** Return a concise objective description for the given stage level. */
  Game.prototype.objectiveTextForLevel = function (level) {
    if (level === 1) {
      return 'Equalize both gauges to the shared reading then confirm';
    }
    if (level === 2 || level === 3) {
      return 'Equalize all towers to the shared 52 kt target within 3.0 kt spread';
    }
    if (level === 4) {
      return 'Bring each tower\'s gauge to its own 5°-grid target reading';
    }
    if (level === 5) {
      return 'Equalize six nodes to shared 52 kt target within 3.0 kt spread';
    }
    return 'Complete the stage';
  };

  /**
   * Refresh the canonical wind reading and spotlight state for every tower,
   * and enforce the invariant that a calibrated node always stays green.
   * Called every update so HUD, roster, plaques and canvas agree on the
   * same wind-speed reading.
   */
  Game.prototype.syncTowers = function () {
    var towers = this.towers;
    var sig = '';
    for (var i = 0; i < towers.length; i++) {
      var t = towers[i];
      t.wind = JA.Wind.status(t);
      t.windAt = t.angle;
      t.lit = this.isTowerLit(t);
      if (t.calibrated && t.wind.level !== 'green') {
        t.calibrated = false;
        if (this.player) this.player.flash(t.name + ' left the aligned band — realign.', 1.8);
      }
      sig += t.angle.toFixed(1) + '|' + (t.calibrated ? 1 : 0) + '|' +
        (t.wind ? t.wind.level : 'none') + '|' + (t.lit ? 1 : 0) + ';';
    }
    this.towerSyncSig = sig;
    return sig;
  };

  /** Check whether every required gauge is equalized and locked in. */
  Game.prototype.evaluateCompletion = function () {
    if (this.state !== JA.STATE.PLAYING || !this.towers.length) return false;
    var result = JA.Puzzle.evaluateCompletion(this.towers);
    if (!result.ok) return false;
    this.winSummary = {
      level: this.selectedLevel,
      equalize: result.equalize,
      spread: result.equalize ? result.spread : 0,
      readings: this.towers.map(function (t, i) {
        return {
          name: t.name,
          speed: result.readings[i].speed,
          target: result.readings[i].target,
          delta: result.readings[i].delta
        };
      })
    };
    Audio.play('victory');
    Audio.play('equalize');
    this.setState(JA.STATE.WON);
    this.onWin(this.winSummary);
    return true;
  };

  /** Trigger a stage failure with a reason. */
  Game.prototype.fail = function (reason, detail) {
    if (this.state !== JA.STATE.PLAYING) return false;
    var levelCfg = JA.LEVELS.filter(function (l) { return l.id === this.selectedLevel; }, this)[0];
    this.failReason = reason || 'The calibration could not be completed.';
    this.failSummary = {
      level: this.selectedLevel,
      reason: this.failReason,
      detail: detail || '',
      timeLimit: this.timeLimit,
      timeRemaining: Math.max(0, this.timeRemaining),
      hits: this.hazards ? this.hazards.hitCount : 0,
      maxHits: levelCfg ? (levelCfg.maxHits || 0) : 0
    };
    Audio.play('fail');
    this.setState(JA.STATE.FAILED);
    this.onFail(this.failSummary);
    return true;
  };

  /** Check lose conditions (timeout, too many counterweight hits). */
  Game.prototype.evaluateFailure = function () {
    if (this.state !== JA.STATE.PLAYING || !this.towers.length) return false;
    var levelCfg = JA.LEVELS.filter(function (l) { return l.id === this.selectedLevel; }, this)[0];
    var maxHits = levelCfg ? (levelCfg.maxHits || 0) : 0;

    if (this.timeRemaining <= 0) {
      return this.fail('Time ran out.', 'The terrace wind shifted before all anemometers were aligned.');
    }
    if (maxHits > 0 && this.hazards && this.hazards.hitCount >= maxHits) {
      return this.fail('Too many counterweight strikes.', 'Unbraced stones struck ' + this.hazards.hitCount + ' times. Brace threatened nodes by selecting them before impact.');
    }
    return false;
  };

  Game.prototype.restartLevel = function () {
    this.startLevel(this.selectedLevel);
  };

  Game.prototype.start = function () {
    this.startLevel(this.selectedLevel);
  };

  Game.prototype.exit = function () {
    this.setState(JA.STATE.EXITED);
  };

  Game.prototype.returnToMenu = function () {
    this.setState(JA.STATE.MENU);
  };

  Game.prototype.pause = function () {
    if (this.state === JA.STATE.PLAYING) this.setState(JA.STATE.PAUSED);
  };

  Game.prototype.resume = function () {
    if (this.state === JA.STATE.PAUSED) this.setState(JA.STATE.PLAYING);
  };

  Game.prototype.togglePause = function () {
    if (this.state === JA.STATE.PLAYING) this.pause();
    else if (this.state === JA.STATE.PAUSED) this.resume();
  };

  Game.prototype.handleVisibility = function () {
    if (document.hidden && this.state === JA.STATE.PLAYING) this.pause();
  };

  Game.prototype.startLoop = function () {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    requestAnimationFrame(this.tick);
  };

  Game.prototype.tick = function (now) {
    var dt = Math.min((now - this.lastFrame) / 1000, JA.SETTINGS.maxDelta);
    this.lastFrame = now;
    this.update(dt);
    this.render();
    this.onFrame();
    requestAnimationFrame(this.tick);
  };

  /** Is a tower's anemometer assembly currently inside the rotating beam? */
  Game.prototype.isTowerLit = function (tower) {
    var S = JA.SPOTLIGHT;
    if (!this.spotlightActive || !tower) return true;
    var asm = tower.assembly || JA.ASSEMBLIES[0];
    var dx = tower.x - S.originX;
    var dy = (tower.y - asm.mast * tower.scale) - S.originY;
    var bearing = Math.atan2(dx, dy);
    var delta = bearing - this.spotlightAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return Math.abs(delta) <= JA.SPOTLIGHT_HALF_ANGLE(this.selectedLevel);
  };

  Game.prototype.update = function (dt) {
    if (this.state === JA.STATE.PAUSED || this.state === JA.STATE.EXITED) return;
    // Single source of truth for wind readings: refresh every tower's
    // cached reading and spotlight state before anything consumes them.
    this.syncTowers();
    if (this.towerSyncSig !== this.lastTowerSyncSig) {
      this.lastTowerSyncSig = this.towerSyncSig;
      if (this.player && this.player.syncHUD) this.player.syncHUD();
    }
    this.time += dt;
    this.rotorAngle += JA.SETTINGS.rotorBaseSpeed * dt;
    this.parallax += (this.targetParallax - this.parallax) * Math.min(1, dt * 2.5);

    if (this.state === JA.STATE.PLAYING) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      // Update HUD timer display every frame via onHUDChange hook
      if (this.onHUDChange) this.onHUDChange();
      if (this.evaluateFailure()) return;
    }

    this.spotlightActive = (this.state === JA.STATE.PLAYING || this.state === JA.STATE.PAUSED) &&
      this.selectedLevel >= JA.SPOTLIGHT.minLevel;
    if (this.spotlightActive) {
      var S = JA.SPOTLIGHT;
      var speed = S.baseSpeed + (this.selectedLevel - S.minLevel) * S.levelSpeedStep;
      this.spotlightAngle = Math.sin(this.time * speed) * S.sweepAmplitude;
    } else {
      this.spotlightAngle = 0;
    }

    for (var t = 0; t < this.towers.length; t++) {
      var tower = this.towers[t];
      var wind = JA.Puzzle.speedOf(tower);
      var A = JA.ANEMOMETER;
      var gust = Math.sin(this.time * 1.7 + t * 1.3) * A.gustAmplitude;
      tower.spinRate = A.minSpin + wind * A.windSpinScale + gust;
      tower.spin = ((tower.spin || 0) + tower.spinRate * dt) % (Math.PI * 2);
      tower.tilt = Math.sin(this.time * 1.3 + t * 0.9) * A.tiltRange * (0.35 + wind / 150);
      tower.lit = this.isTowerLit(tower);
    }
    this.player.update(dt);
    this.hazards.update(dt);
    if (this.state === JA.STATE.PLAYING && this.evaluateFailure()) return;
    for (var h = 0; h < this.towers.length; h++) {
      if (this.towers[h].hitFlash > 0) this.towers[h].hitFlash = Math.max(0, this.towers[h].hitFlash - dt);
      if (this.towers[h].braceFlash > 0) this.towers[h].braceFlash = Math.max(0, this.towers[h].braceFlash - dt);
    }

    // Update wind particles tied to each tower's wind.
    for (var i = 0; i < this.windParticles.length; i++) {
      var p = this.windParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      p.vx += (Math.random() - 0.5) * 0.02 * dt;
      p.vy += (Math.random() - 0.5) * 0.01 * dt;
      if (p.life <= 0) {
        // Respawn near a tower
        var t = this.towers[Math.floor(Math.random() * this.towers.length)];
        var w = JA.Puzzle.speedOf(t);
        p.x = t.x + (Math.random() - 0.5) * 80;
        p.y = t.y + (Math.random() - 0.5) * 40;
        p.vx = (Math.random() - 0.5) * 0.5 + w * 0.02;
        p.vy = (Math.random() - 0.5) * 0.3;
        p.life = 1;
        p.decay = 0.005 + Math.random() * 0.003;
      }
    }

    var w = JA.VIEW.width;
    for (var i = 0; i < this.windStreaks.length; i++) {
      var s = this.windStreaks[i];
      s.x += s.speed * dt;
      s.phase += dt * 1.6;
      if (s.x - s.length > w) {
        s.x = -20;
        s.y = 100 + Math.random() * (JA.VIEW.height * 0.55);
      }
    }
    for (var c = 0; c < this.clouds.length; c++) {
      var cloud = this.clouds[c];
      cloud.x += cloud.speed * dt;
      if (cloud.x - 180 * cloud.scale > w) cloud.x = -180 * cloud.scale;
    }
  };

  Game.prototype.render = function () {
    var cm = this.canvasManager;
    cm.beginFrame();
    JA.Renderer.drawScene(cm.ctx, {
      time: this.time,
      level: this.selectedLevel,
      parallax: this.parallax,
      windStreaks: this.windStreaks,
      clouds: this.clouds,
      motes: this.motes,
      towers: this.towers,
      player: this.state === JA.STATE.PLAYING || this.state === JA.STATE.PAUSED ? this.player : null,
      level1: (this.selectedLevel === 1 && this.towers.length === 2 && this.towers[0].equalize)
        ? JA.LEVEL1 : null,
      equalize: (this.selectedLevel === 2 || this.selectedLevel === 3 || this.selectedLevel === 5) &&
        this.towers.length >= 2 && this.towers[0].equalize
        ? (this.selectedLevel === 2 ? JA.LEVEL2
          : (this.selectedLevel === 3 ? JA.LEVEL3 : JA.LEVEL5)) : null,
      spotlight: this.spotlightActive ? {
        angle: this.spotlightAngle,
        level: this.selectedLevel,
        lit: this.towers.map(function (t) { return Boolean(t.lit); })
      } : null,
      counterweights: this.hazards.active ? this.hazards : null
    });
    cm.endFrame();
  };

  JA.Game = Game;
})(window);
