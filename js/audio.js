/**
 * Audio - lightweight Web Audio API synthesizer for UI feedback.
 * No external audio files; respects the persisted sound preference.
 */
(function (global) {
  'use strict';

  var JA = (global.JadeAnemometer = global.JadeAnemometer || {});
  var STORAGE_KEY = 'jade-anemometer-sound';

  function loadPreference() {
    try {
      var saved = global.localStorage.getItem(STORAGE_KEY);
      return saved === null ? true : saved === 'on';
    } catch (e) {
      return true;
    }
  }

  function AudioManager() {
    this.enabled = loadPreference();
    this.ctx = null;
  }

  AudioManager.prototype.unlock = function () {
    if (!this.enabled) return;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
  };

  AudioManager.prototype.setEnabled = function (on) {
    this.enabled = Boolean(on);
    try {
      global.localStorage.setItem(STORAGE_KEY, this.enabled ? 'on' : 'off');
    } catch (e) {
      /* storage may be unavailable in private browsing */
    }
    if (this.enabled) {
      this.unlock();
      this.play('confirm');
    }
  };

  AudioManager.prototype.toggle = function () {
    this.setEnabled(!this.enabled);
    return this.enabled;
  };

  /** Play a short synthesized chime for a named UI event. */
  AudioManager.prototype.play = function (name) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    var notes = {
      click: [523.25, 0.08],
      hover: [659.25, 0.04],
      open: [440, 0.10],
      close: [392, 0.09],
      select: [587.33, 0.12],
      confirm: [659.25, 0.14],
      calibrate: [783.99, 0.18],
      error: [220, 0.14],
      crack: [311.13, 0.16],
      impact: [146.83, 0.22],
      brace: [880, 0.18],
      victory: [783.99, 0.30],
      exit: [329.63, 0.20],
      equalize: [523.25, 0.16],
      fail: [146.83, 0.18],
      warning: [246.94, 0.20]
    };
    var spec = notes[name] || notes.click;
    var now = this.ctx.currentTime;

    var self = this;
    function tone(freq, start, duration, gainPeak, type) {
      var osc = self.ctx.createOscillator();
      var gain = self.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(self.ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    tone(spec[0], now, spec[1], 0.06, 'triangle');
    if (name === 'confirm' || name === 'select') {
      tone(spec[0] * 1.5, now + 0.06, spec[1], 0.045, 'sine');
    }
    if (name === 'exit') {
      tone(spec[0] * 0.75, now + 0.10, 0.22, 0.04, 'sine');
    }
    if (name === 'crack') {
      tone(spec[0] * 0.6, now, 0.09, 0.05, 'sawtooth');
      tone(spec[0] * 0.45, now + 0.08, 0.12, 0.04, 'triangle');
    }
    if (name === 'impact') {
      tone(spec[0], now, 0.20, 0.08, 'sawtooth');
      tone(spec[0] * 0.5, now + 0.04, 0.24, 0.05, 'sine');
    }
    if (name === 'brace') {
      tone(spec[0], now, 0.12, 0.055, 'sine');
      tone(spec[0] * 1.25, now + 0.06, 0.16, 0.045, 'triangle');
    }
    if (name === 'victory') {
      var chord = [523.25, 659.25, 783.99, 1046.50];
      for (var i = 0; i < chord.length; i++) {
        tone(chord[i], now + i * 0.09, 0.34, 0.055, 'triangle');
      }
    }
  };

  JA.Audio = new AudioManager();
})(window);
