/**
 * CanvasManager - handles HiDPI canvas sizing and responsive scaling.
 * Keeps a fixed logical coordinate system (1280 x 720) and fits it inside
 * the available viewport with uniform scaling and centered letterboxing.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});

  function CanvasManager(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = JA.VIEW.width;
    this.height = JA.VIEW.height;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;
    this.resize = this.resize.bind(this);
    this.resize();
  }

  CanvasManager.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var cssWidth = Math.max(1, Math.round(rect.width || global.innerWidth));
    var cssHeight = Math.max(1, Math.round(rect.height || global.innerHeight));
    var dpr = Math.min(global.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.dpr = dpr;

    // Always contain the entire logical view so nothing is clipped on narrow screens.
    this.scale = Math.min(cssWidth / this.width, cssHeight / this.height);
    this.offsetX = (cssWidth - this.width * this.scale) / 2;
    this.offsetY = (cssHeight - this.height * this.scale) / 2;
    this.cssWidth = cssWidth;
    this.cssHeight = cssHeight;
    if (this.canvas.parentElement) {
      this.canvas.parentElement.classList.toggle('is-compact', cssWidth < 600);
    }
  };

  /** Prepare the context in logical coordinates and clear the full canvas. */
  CanvasManager.prototype.beginFrame = function () {
    var ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);

    // Draw the deep backdrop behind the letterbox margins.
    ctx.fillStyle = JA.PALETTE.skyTop;
    ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

    ctx.setTransform(
      this.dpr * this.scale,
      0,
      0,
      this.dpr * this.scale,
      this.dpr * this.offsetX,
      this.dpr * this.offsetY
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.width, this.height);
    ctx.clip();
  };

  CanvasManager.prototype.endFrame = function () {
    this.ctx.restore();
  };

  /** Convert a client pointer position into logical canvas coordinates. */
  CanvasManager.prototype.toLogical = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.scale,
      y: (clientY - rect.top - this.offsetY) / this.scale
    };
  };

  JA.CanvasManager = CanvasManager;
})(window);
