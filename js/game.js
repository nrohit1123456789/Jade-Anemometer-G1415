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
    this.onFrame = options.onFrame || function () {};
    this.playerHUD = options.playerHUD || null;
    this.state = JA.STATE.MENU;
    this.selectedLevel = 1;
    this.time = 0;
    this.rotorAngle = 0;
    this.lastFrame = 0;
    this.running = false;
    this.targetParallax = 0;
    this.parallax = 0;
    this.spotlightActive = false;
    this.spotlightAngle = 0;

    this.windStreaks = this.createWindStreaks(JA.SETTINGS.windStreakCount);
    this.clouds = this.createClouds(JA.SETTINGS.cloudCount);
    this.motes = this.createMotes(JA.SETTINGS.moteCount);
    this.towers = this.decorativeTowers();
    this.player = new JA.Player(this);
    this.hazards = new JA.CounterweightSystem(this);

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
    this.towers = JA.createLevelTowers(this.selectedLevel);
    this.spotlightActive = this.selectedLevel >= JA.SPOTLIGHT.minLevel;
    this.spotlightAngle = 0;
    for (var i = 0; i < this.towers.length; i++) {
      this.towers[i].lit = this.isTowerLit(this.towers[i]);
    }
    this.hazards.reset();
    this.player.reset();
    this.onTowersChange(this.towers);
    this.setState(JA.STATE.PLAYING);
  };

  /** Check whether every required gauge is equalized and locked in. */
  Game.prototype.evaluateCompletion = function () {
    if (this.state !== JA.STATE.PLAYING || !this.towers.length) return false;
    var equalize = this.towers.length >= 2 && this.towers.every(function (t) { return Boolean(t.equalize); });
    var statuses = this.towers.map(function (t) {
      return JA.Wind.status(t);
    });
    var aligned = this.towers.every(function (t, i) {
      return t.calibrated && statuses[i].level === 'green';
    });
    if (!aligned) return false;

    var speeds = statuses.map(function (s) { return s.speed; });
    var spread = Math.max.apply(null, speeds) - Math.min.apply(null, speeds);
    if (equalize && spread > JA.CALIBRATION.greenTolerance * 2) return false;

    this.winSummary = {
      level: this.selectedLevel,
      equalize: equalize,
      spread: Math.round(spread * 10) / 10,
      readings: this.towers.map(function (t, i) {
        return {
          name: t.name,
          speed: statuses[i].speed,
          target: statuses[i].target,
          delta: statuses[i].delta
        };
      })
    };
    Audio.play('victory');
    this.setState(JA.STATE.WON);
    this.onWin(this.winSummary);
    return true;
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
    return Math.abs(delta) <= S.halfAngle;
  };

  Game.prototype.update = function (dt) {
    if (this.state === JA.STATE.PAUSED || this.state === JA.STATE.EXITED) return;
    this.time += dt;
    this.rotorAngle += JA.SETTINGS.rotorBaseSpeed * dt;
    this.parallax += (this.targetParallax - this.parallax) * Math.min(1, dt * 2.5);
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
      var wind = JA.Wind.speed(tower, tower.angle);
      var A = JA.ANEMOMETER;
      var gust = Math.sin(this.time * 1.7 + t * 1.3) * A.gustAmplitude;
      tower.spinRate = A.minSpin + wind * A.windSpinScale + gust;
      tower.spin = ((tower.spin || 0) + tower.spinRate * dt) % (Math.PI * 2);
      tower.tilt = Math.sin(this.time * 1.3 + t * 0.9) * A.tiltRange * (0.35 + wind / 150);
      tower.lit = this.isTowerLit(tower);
    }
    this.player.update(dt);
    this.hazards.update(dt);
    for (var h = 0; h < this.towers.length; h++) {
      if (this.towers[h].hitFlash > 0) this.towers[h].hitFlash = Math.max(0, this.towers[h].hitFlash - dt);
      if (this.towers[h].braceFlash > 0) this.towers[h].braceFlash = Math.max(0, this.towers[h].braceFlash - dt);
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
      parallax: this.parallax,
      windStreaks: this.windStreaks,
      clouds: this.clouds,
      motes: this.motes,
      towers: this.towers,
      player: this.state === JA.STATE.PLAYING || this.state === JA.STATE.PAUSED ? this.player : null,
      level1: (this.selectedLevel === 1 && this.towers.length === 2 && this.towers[0].equalize)
        ? JA.LEVEL1 : null,
      level2: (this.selectedLevel === 2 && this.towers.length === 3 && this.towers[0].equalize)
        ? JA.LEVEL2 : null,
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
