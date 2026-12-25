/**
 * Game - core loop, state machine and ambient simulation for Jade Anemometer.
 * Phase 1 establishes the playable shell; gameplay systems are layered on
 * in later phases without changing this public interface.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});

  function Game(options) {
    this.canvasManager = new JA.CanvasManager(options.canvas);
    this.onStateChange = options.onStateChange || function () {};
    this.state = JA.STATE.MENU;
    this.time = 0;
    this.rotorAngle = 0;
    this.lastFrame = 0;
    this.running = false;
    this.windStreaks = this.createWindStreaks(JA.SETTINGS.windStreakCount);

    this.tick = this.tick.bind(this);
    this.handleResize = this.canvasManager.resize.bind(this.canvasManager);
    this.handleVisibility = this.handleVisibility.bind(this);

    global.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  Game.prototype.createWindStreaks = function (count) {
    var streaks = [];
    for (var i = 0; i < count; i++) {
      streaks.push({
        x: Math.random() * JA.VIEW.width,
        y: 80 + Math.random() * (JA.VIEW.height * 0.76),
        speed: 55 + Math.random() * 115,
        length: 40 + Math.random() * 90,
        width: 1 + Math.random() * 1.8,
        alpha: 0.12 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2
      });
    }
    return streaks;
  };

  Game.prototype.setState = function (next) {
    if (this.state === next) return;
    this.state = next;
    this.onStateChange(next);
  };

  Game.prototype.start = function () {
    this.setState(JA.STATE.PLAYING);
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
    if (document.hidden) this.pause();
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
    requestAnimationFrame(this.tick);
  };

  Game.prototype.update = function (dt) {
    if (this.state === JA.STATE.PAUSED) return;
    this.time += dt;

    var w = JA.VIEW.width;
    for (var i = 0; i < this.windStreaks.length; i++) {
      var s = this.windStreaks[i];
      s.x += s.speed * dt;
      s.phase += dt * 1.6;
      if (s.x - s.length > w) {
        s.x = -20;
        s.y = 80 + Math.random() * (JA.VIEW.height * 0.76);
      }
    }

    // Gentle gust modulation keeps the anemometer rotor alive visually.
    var gust = 0.7 + 0.3 * Math.sin(this.time * 0.8);
    this.rotorAngle += JA.SETTINGS.rotorBaseSpeed * gust * dt;
  };

  Game.prototype.render = function () {
    var cm = this.canvasManager;
    var ctx = cm.ctx;
    var w = cm.width;
    var h = cm.height;
    var R = JA.Renderer;

    cm.beginFrame();
    R.drawSky(ctx, w, h);
    R.drawMountains(ctx, w, h);
    R.drawWindStreaks(ctx, this.windStreaks, w, h);
    R.drawTerrace(ctx, w, h);
    R.drawAnemometer(ctx, w * 0.5, h * 0.46, this.rotorAngle, this.state === JA.STATE.MENU ? 1.15 : 0.9);
    cm.endFrame();
  };

  JA.Game = Game;
})(window);
