/**
 * hazards.js - cracking stone counterweights (hazard tier 2).
 *
 * A single hanging stone cracks over an uncalibrated tower at a time. The
 * warning telegraph gives the player ample time to select (brace) that node;
 * bracing always deflects the falling stone, so collisions are never
 * unavoidable. Failed braces jolt the rotor angle, creating pressure without
 * destroying already-calibrated towers or locking out progress.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var Audio = JA.Audio;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /** World-space centre of a tower's jade anemometer rotor. */
  function rotorCenter(game, tower) {
    var asm = tower.assembly || JA.ASSEMBLIES[0];
    return {
      x: tower.x,
      y: tower.y - asm.mast * tower.scale,
      radius: asm.radius * tower.scale + JA.COUNTERWEIGHT.rotorPadding
    };
  }

  function CounterweightSystem(game) {
    this.game = game;
    this.active = false;
    this.items = [];
    this.activeIndex = -1;
    this.lastTarget = -1;
    this.timer = JA.COUNTERWEIGHT_FOR(this.game.selectedLevel).initialDelay;
    this.hitCount = 0;
    this.braceCount = 0;
  }

  CounterweightSystem.prototype.reset = function () {
    var H = JA.COUNTERWEIGHT_FOR(this.game.selectedLevel);
    var level = this.game.selectedLevel;
    this.active = level >= H.minLevel;
    this.items = [];
    this.activeIndex = -1;
    this.lastTarget = -1;
    this.timer = H.initialDelay;
    this.hitCount = 0;
    this.braceCount = 0;

    if (!this.active) return;
    var towers = this.game.towers;
    // Every tower in a hazard stage has its own cracking counterweight lane.
    for (var i = 0; i < towers.length; i++) {
      this.items.push({
        towerIndex: i,
        state: 'idle',
        timer: 0,
        y: H.restY,
        vy: 0,
        cracks: 0.12,
        shake: 0,
        collided: false,
        deflected: false,
        debris: []
      });
    }
  };

  /** Geometric AABB (falling block) vs circle (rotor assembly) collision test. */
  CounterweightSystem.prototype.checkCollision = function (item) {
    var H = JA.COUNTERWEIGHT_FOR(this.game.selectedLevel);
    var tower = this.game.towers[item.towerIndex];
    if (!tower) return false;
    var c = rotorCenter(this.game, tower);
    var left = c.x - H.blockWidth / 2;
    var right = c.x + H.blockWidth / 2;
    var top = item.y;
    var bottom = item.y + H.blockHeight;
    var nearestX = clamp(c.x, left, right);
    var nearestY = clamp(c.y, top, bottom);
    var dx = c.x - nearestX;
    var dy = c.y - nearestY;
    return dx * dx + dy * dy <= c.radius * c.radius;
  };

  CounterweightSystem.prototype.resolveImpact = function (item) {
    var H = JA.COUNTERWEIGHT_FOR(this.game.selectedLevel);
    var tower = this.game.towers[item.towerIndex];
    if (!tower) return;
    var braced = this.game.player.selectedIndex === item.towerIndex || tower.calibrated;
    item.collided = true;
    item.debris = [];
    for (var d = 0; d < 7; d++) {
      item.debris.push({
        dx: (d - 3) * 13 + (d % 2 ? 4 : -4),
        dy: (d % 3) * 9 - 6,
        size: 8 + (d % 3) * 4,
        rot: (d - 3) * 0.24
      });
    }

    if (braced) {
      item.deflected = true;
      this.braceCount++;
      tower.braceFlash = 0.6;
      Audio.play('brace');
      this.game.player.flash('Braced! ' + tower.name + ' counterweight deflected', 1.4);
    } else {
      this.hitCount++;
      var sol = JA.Wind.solutionAngle ? JA.Wind.solutionAngle(tower) : 45;
      var dir = sol > tower.angle ? -1 : 1;
      var knocked = tower.angle + dir * H.impactKnock;
      // At a 0°/90° boundary, jolt inward instead of producing no visible hit.
      if (knocked < JA.CALIBRATION.minAngle || knocked > JA.CALIBRATION.maxAngle) {
        knocked = tower.angle - dir * (H.impactKnock * 0.5);
      }
      tower.angle = clamp(Math.round(knocked * 10) / 10,
        JA.CALIBRATION.minAngle, JA.CALIBRATION.maxAngle);
      tower.hitFlash = 0.9;
      // Drop any pending rotate/hold input so it cannot fight the jolt.
      this.game.player.stopHold();
      this.game.syncTowers();
      this.game.player.syncHUD();
      Audio.play('impact');
      this.game.player.flash('Stone struck ' + tower.name + '! Rotor jolted — realign.', 1.8);
      this.game.player.syncHUD();
    }
  };

  CounterweightSystem.prototype.pickTarget = function () {
    var towers = this.game.towers;
    var candidates = [];
    for (var i = 0; i < this.items.length; i++) {
      var item = this.items[i];
      var tower = towers[item.towerIndex];
      if (item.state === 'idle' && tower && !tower.calibrated) candidates.push(i);
    }
    if (!candidates.length) return -1;
    // Prefer a different tower from the last one and vary the order.
    var fresh = candidates.filter(function (i) { return i !== this.lastTarget; }, this);
    var pool = fresh.length ? fresh : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  CounterweightSystem.prototype.update = function (dt) {
    if (!this.active || this.game.state !== JA.STATE.PLAYING) return;
    var H = JA.COUNTERWEIGHT_FOR(this.game.selectedLevel);

    if (this.activeIndex >= 0) {
      var item = this.items[this.activeIndex];
      var tower = this.game.towers[item.towerIndex];
      // Completing a node during a warning immediately protects it.
      if (tower && tower.calibrated && item.state === 'warning') {
        item.deflected = true;
      }

      if (item.state === 'warning') {
        item.timer += dt;
        var progress = clamp(item.timer / H.warningTime, 0, 1);
        item.cracks = 0.12 + 0.88 * progress;
        item.shake = progress * progress * 4.5;
        if (item.timer >= H.warningTime) {
          item.state = 'falling';
          item.timer = 0;
          item.vy = 40;
          item.shake = 0;
        }
      } else if (item.state === 'falling') {
        item.vy += H.fallGravity * dt;
        item.y += item.vy * dt;
        if (!item.collided && this.checkCollision(item)) {
          this.resolveImpact(item);
          item.state = 'rubble';
          item.timer = 0;
        } else if (item.y > this.game.towers[item.towerIndex].y) {
          item.state = 'rubble';
          item.timer = 0;
        }
      } else if (item.state === 'rubble') {
        item.timer += dt;
        if (item.timer >= H.rubbleTime) {
          item.state = 'idle';
          item.timer = 0;
          item.y = H.restY;
          item.vy = 0;
          item.cracks = 0.12;
          item.shake = 0;
          item.collided = false;
          item.deflected = false;
          item.debris = [];
          this.activeIndex = -1;
          this.timer = H.cooldown;
          this.game.onHUDChange();
        }
      }
      return;
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      var next = this.pickTarget();
      if (next < 0) {
        this.timer = 1.0;
        return;
      }
      this.activeIndex = next;
      this.lastTarget = this.items[next].towerIndex;
      var active = this.items[next];
      active.state = 'warning';
      active.timer = 0;
      active.cracks = 0.12;
      active.deflected = this.game.player.selectedIndex === active.towerIndex;
      active.collided = false;
      Audio.play('crack');
      this.game.onHUDChange();
    }
  };

  /** Snapshot used by the HUD banner and automated verification. */
  CounterweightSystem.prototype.status = function () {
    if (!this.active) return { active: false, hits: this.hitCount, braces: this.braceCount, banner: null };
    var item = this.activeIndex >= 0 ? this.items[this.activeIndex] : null;
    var tower = item ? this.game.towers[item.towerIndex] : null;
    var banner = null;
    if (item && tower) {
      var H = JA.COUNTERWEIGHT_FOR(this.game.selectedLevel);
      var progress = item.state === 'warning'
        ? clamp(item.timer / H.warningTime, 0, 1) : 1;
      banner = {
        state: item.state,
        deflected: item.deflected,
        towerIndex: item.towerIndex,
        name: tower.name,
        progress: progress,
        remaining: Math.max(0, H.warningTime - item.timer),
        braced: this.game.player.selectedIndex === item.towerIndex,
        message: item.state === 'warning'
          ? (this.game.player.selectedIndex === item.towerIndex
            ? 'Bracing ' + tower.name + ' — hold position'
            : 'Cracking above ' + tower.name + ' — select node ' + (item.towerIndex + 1) + ' to brace')
          : item.state === 'falling'
            ? 'Stone falling on ' + tower.name + '!'
            : (item.deflected ? 'Deflected — ' + tower.name + ' held firm' : 'Impact! ' + tower.name + ' rotor jolted')
      };
    }
    return {
      active: true,
      hits: this.hitCount,
      braces: this.braceCount,
      activeIndex: this.activeIndex,
      items: this.items.map(function (i) {
        return { towerIndex: i.towerIndex, state: i.state, cracks: i.cracks, deflected: i.deflected };
      }),
      banner: banner
    };
  };

  JA.CounterweightSystem = CounterweightSystem;
})(window);
