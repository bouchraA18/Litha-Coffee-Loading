import { THEMES, DRINKS, HUMOR_MESSAGES, DEFAULT_OPTIONS, clampProgress } from './themes.js';
import { STYLES } from './styles.js';
import { createTemplateHtml } from './template.js';
import { CoffeeScene3D } from './renderer3d.js';
import { CoffeeSoundEngine } from './sound.js';

export { THEMES, DRINKS, HUMOR_MESSAGES, DEFAULT_OPTIONS, clampProgress };
export { CoffeeScene3D } from './renderer3d.js';

const BaseHTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

const ATTR_MAP = {
  theme: { key: 'theme', type: 'string' },
  variant: { key: 'variant', type: 'string' },
  drink: { key: 'drink', type: 'string' },
  title: { key: 'title', type: 'string' },
  subtitle: { key: 'subtitle', type: 'string' },
  'ready-text': { key: 'readyText', type: 'string' },
  'button-text': { key: 'buttonText', type: 'string' },
  'auto-close': { key: 'autoClose', type: 'boolean' },
  'close-on-backdrop': { key: 'closeOnBackdrop', type: 'boolean' },
  'show-percent': { key: 'showPercent', type: 'boolean' },
  'show-hotspots': { key: 'showHotspots', type: 'boolean' },
  'show-assistant': { key: 'showAssistant', type: 'boolean' },
  humor: { key: 'humor', type: 'boolean' },
  indeterminate: { key: 'indeterminate', type: 'boolean' },
  sound: { key: 'sound', type: 'boolean' }
};

const UI_TOKEN_VARS = [
  ['brand', '--lcl-brand'],
  ['accentRgb', '--lcl-accent-rgb'],
  ['highlightRgb', '--lcl-highlight-rgb'],
  ['tintRgb', '--lcl-tint-rgb'],
  ['chipText', '--lcl-chip-text'],
  ['font', '--lcl-font'],
  ['backdropBg', '--lcl-backdrop-bg'],
  ['dialogBg', '--lcl-dialog-bg'],
  ['stageBg', '--lcl-stage-bg'],
  ['stageRadius', '--lcl-stage-radius'],
  ['sceneMask', '--lcl-scene-mask'],
  ['shadowRgb', '--lcl-shadow-rgb'],
  ['titleGrad', '--lcl-title-grad'],
  ['barGrad', '--lcl-bar-grad'],
  ['statusGrad', '--lcl-status-grad'],
  ['ctaBg', '--lcl-cta-bg'],
  ['ctaText', '--lcl-cta-text'],
  ['ctaIconBg', '--lcl-cta-icon-bg'],
  ['ctaIconText', '--lcl-cta-icon-text'],
  ['bot1', '--lcl-bot-1'],
  ['bot2', '--lcl-bot-2'],
  ['bot3', '--lcl-bot-3'],
  ['glow1', '--lcl-glow-1'],
  ['glow2', '--lcl-glow-2']
];

const LIQUID_EMPTY_Y = 94;
const LIQUID_TRAVEL_Y = 88;
const CLOSE_ANIMATION_MS = 260;

/**
 * Custom Web Component `<litha-coffee-loader>`.
 * Renders an interactive 3D WebGL Litha Espresso coffee machine with drag-to-rotate,
 * 3D-tracked glowing hotspots, vertical telemetry gauge, and graceful SVG fallback.
 */
export class LithaCoffeeLoaderElement extends BaseHTMLElement {
  static get observedAttributes() {
    return Object.keys(ATTR_MAP);
  }

  constructor() {
    super();
    this._options = { ...DEFAULT_OPTIONS };
    this._progress = 0;
    this._isOpen = false;
    this._isReady = false;
    this._isError = false;
    this._customStatus = null;
    this._autoCloseTimer = null;
    this._closeAnimTimer = null;
    this._messageTimer = null;
    this._autoProgressTimer = null;
    this._messageIndex = 0;
    this._previousFocus = null;
    this._scene3d = null;
    this._sound = new CoffeeSoundEngine();
    this._hotspotEls = new Map();

    this._onKeyDown = (event) => {
      if (!this._isOpen) return;
      if (event.key === 'Escape' && (this._isReady || this._isError)) {
        event.preventDefault();
        this.close();
        return;
      }
      if (event.key === 'Tab') {
        this._trapFocus(event);
      }
    };

    if (typeof this.attachShadow === 'function') {
      this._root = this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = STYLES;
      const wrapper = document.createElement('div');
      wrapper.innerHTML = createTemplateHtml();
      this._root.append(style, wrapper);
      this._bindDom();
    }
  }

  connectedCallback() {
    this._syncAllAttributes();
    this._applyTheme();
    this._renderText();
  }

  disconnectedCallback() {
    this._clearTimers();
    this._sound.dispose();
    if (this._scene3d) {
      this._scene3d.dispose();
      this._scene3d = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this._onKeyDown);
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    const mapping = ATTR_MAP[name];
    if (!mapping) return;
    const value =
      mapping.type === 'boolean'
        ? newValue !== null && newValue !== 'false'
        : (newValue ?? DEFAULT_OPTIONS[mapping.key]);
    this.configure({ [mapping.key]: value });
  }

  _syncAllAttributes() {
    if (typeof this.hasAttribute !== 'function') return;
    for (const [attr, mapping] of Object.entries(ATTR_MAP)) {
      if (!this.hasAttribute(attr)) continue;
      const raw = this.getAttribute(attr);
      const val = mapping.type === 'boolean' ? raw !== 'false' : raw;
      this._options[mapping.key] = val;
    }
  }

  _bindDom() {
    this._backdrop = this._root.querySelector('.backdrop');
    this._dialog = this._root.querySelector('.dialog');
    this._titleEl = this._root.getElementById('lcl-title');
    this._subtitleEl = this._root.getElementById('lcl-subtitle');
    this._canvasEl = this._root.getElementById('lcl-canvas');
    this._hotspotsLayer = this._root.getElementById('lcl-hotspots');
    this._fallbackSvg = this._root.getElementById('lcl-fallback');
    this._liquidGroupEl = this._root.getElementById('lcl-liquid-group');
    this._cremaGroupEl = this._root.getElementById('lcl-crema-group');
    this._cremaEl = this._root.getElementById('lcl-crema');
    this._milkGroupEl = this._root.getElementById('lcl-milk-group');
    this._milkEl = this._root.getElementById('lcl-milk');
    this._pillTextEl = this._root.getElementById('lcl-pill-text');
    this._progressBarWrap = this._root.getElementById('lcl-progressbar');
    this._barEl = this._root.getElementById('lcl-bar');
    this._percentEl = this._root.getElementById('lcl-percent');
    this._telemetryValEl = this._root.getElementById('lcl-telemetry-val');
    this._telemetrySubEl = this._root.getElementById('lcl-telemetry-sub');
    this._telemetryFillEl = this._root.getElementById('lcl-telemetry-fill');
    this._telemetryMarkerEl = this._root.getElementById('lcl-telemetry-marker');
    this._statusEl = this._root.getElementById('lcl-status');
    this._closeBtn = this._root.getElementById('lcl-close');
    this._closeLabelEl = this._root.getElementById('lcl-close-label');
    this._iconCloseBtn = this._root.getElementById('lcl-icon-close');
    this._botDockEl = this._root.getElementById('lcl-bot-dock');
    this._botNameEl = this._root.getElementById('lcl-bot-name');
    this._botMsgEl = this._root.getElementById('lcl-bot-msg');

    for (const el of this._root.querySelectorAll('[data-hotspot]')) {
      this._hotspotEls.set(el.getAttribute('data-hotspot'), el);
    }

    this._closeBtn.addEventListener('click', () => this.close());
    if (this._iconCloseBtn) {
      this._iconCloseBtn.addEventListener('click', () => this.close());
    }
    this._backdrop.addEventListener('click', (event) => {
      if (
        event.target === this._backdrop &&
        this._options.closeOnBackdrop &&
        (this._isReady || this._isError)
      ) {
        this.close();
      }
    });

    this._init3D();
  }

  _init3D() {
    if (!this._canvasEl || this._scene3d) return;
    const scene = new CoffeeScene3D(this._canvasEl, {
      onHotspots: (points) => this._updateHotspots(points)
    });
    if (scene.supported) {
      this._scene3d = scene;
      this._canvasEl.hidden = false;
      if (this._fallbackSvg) this._fallbackSvg.setAttribute('hidden', '');
    } else {
      this._canvasEl.hidden = true;
      if (this._hotspotsLayer) this._hotspotsLayer.hidden = true;
      if (this._fallbackSvg) this._fallbackSvg.removeAttribute('hidden'); // SVG elements have no .hidden property
    }
  }

  _updateHotspots(points) {
    if (!this._options.showHotspots) return;
    for (const pt of points) {
      const el = this._hotspotEls.get(pt.id);
      if (!el) continue;
      if (!pt.visible) {
        el.style.opacity = '0';
        continue;
      }
      el.style.opacity = '1';
      el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-6px, -50%)`;
    }
  }

  _trapFocus(event) {
    if (!this._dialog) return;
    const focusables = [this._closeBtn].filter(
      (el) => el && (this._isReady || this._isError) && !el.disabled
    );
    if (focusables.length === 0) {
      event.preventDefault();
      this._dialog.focus();
      return;
    }
    const active = this._root?.activeElement;
    if (active !== focusables[0]) {
      event.preventDefault();
      focusables[0].focus();
    }
  }

  _clearTimers() {
    clearTimeout(this._autoCloseTimer);
    clearTimeout(this._closeAnimTimer);
    clearInterval(this._messageTimer);
    clearInterval(this._autoProgressTimer);
    this._autoCloseTimer = null;
    this._closeAnimTimer = null;
    this._messageTimer = null;
    this._autoProgressTimer = null;
  }

  _emit(name, detail = {}) {
    if (typeof this.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
      this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
    }
  }

  /**
   * Configure loader options dynamically.
   * @param {Partial<typeof DEFAULT_OPTIONS>} options
   */
  configure(options = {}) {
    this._options = { ...this._options, ...options };
    this._applyTheme();
    this._renderText();
    this._renderProgress();
  }

  _getActivePalette() {
    const base = THEMES[this._options.theme] || THEMES.litha;
    if (this._options.colors && typeof this._options.colors === 'object') {
      return { ...base, ...this._options.colors };
    }
    return base;
  }

  _applyTheme() {
    if (this._backdrop) {
      this._backdrop.setAttribute(
        'data-variant',
        this._options.variant === 'fullscreen' ? 'fullscreen' : 'modal'
      );
    }
    if (this._hotspotsLayer) {
      const show = Boolean(this._options.showHotspots && this._scene3d?.supported);
      this._hotspotsLayer.hidden = !show;
    }
    if (!this.style) return;
    const palette = this._getActivePalette();
    this.style.setProperty('--lcl-bg', palette.bg);
    this.style.setProperty('--lcl-bg-glow', palette.bgGlow);
    this.style.setProperty('--lcl-surface', palette.surface);
    this.style.setProperty('--lcl-text', palette.text);
    this.style.setProperty('--lcl-muted', palette.muted);
    this.style.setProperty('--lcl-accent', palette.accent);
    this.style.setProperty('--lcl-accent-hover', palette.accentHover);
    this.style.setProperty('--lcl-accent-contrast', palette.accentContrast);
    this.style.setProperty('--lcl-warm', palette.warmAccent);
    this.style.setProperty('--lcl-machine', palette.machine);
    this.style.setProperty('--lcl-machine-dark', palette.machineDark);
    this.style.setProperty('--lcl-chrome', palette.chrome);
    this.style.setProperty('--lcl-chrome-light', palette.chromeLight);
    this.style.setProperty('--lcl-coffee-top', palette.coffeeTop);
    this.style.setProperty('--lcl-coffee-bottom', palette.coffeeBottom);
    this.style.setProperty('--lcl-crema', palette.crema);
    this.style.setProperty('--lcl-crema-light', palette.cremaLight);
    this.style.setProperty('--lcl-milk-foam', palette.milkFoam);
    this.style.setProperty('--lcl-glass-border', palette.glassBorder);
    this.style.setProperty('--lcl-led-heat', palette.ledHeat);
    this.style.setProperty('--lcl-led-ready', palette.ledReady);
    // Optional UI tokens: a theme (or `colors`) may restyle the whole dialog, not just the scene
    for (const [key, cssVar] of UI_TOKEN_VARS) {
      if (palette[key]) this.style.setProperty(cssVar, palette[key]);
      else this.style.removeProperty(cssVar);
    }
  }

  _getPhase() {
    if (this._isError) return 'error';
    if (this._isReady) return 'ready';
    if (!this._isOpen) return 'idle';
    if (this._progress <= 3) return 'heating';
    return 'pouring';
  }

  _renderText() {
    if (!this._root) return;
    this._titleEl.textContent = this._options.title;
    this._subtitleEl.textContent = this._options.subtitle || '';
    this._percentEl.hidden = !this._options.showPercent;

    if (this._botDockEl) {
      this._botDockEl.hidden = !this._options.showAssistant;
      this._botNameEl.textContent = this._options.assistantName || 'BARISTA-IA 2046';
      if (this._isError) {
        this._botMsgEl.textContent = this._customStatus || this._options.errorText;
      } else if (this._isReady) {
        this._botMsgEl.textContent = this._options.assistantReadyText || this._options.readyText;
      } else {
        this._botMsgEl.textContent = this._options.assistantBrewText;
      }
    }

    if (this._isError) {
      this._pillTextEl.textContent = 'Erreur';
      (this._closeLabelEl || this._closeBtn).textContent = this._options.errorButtonText;
      this._statusEl.textContent = this._customStatus || this._options.errorText;
      return;
    }

    const drink = DRINKS[this._options.drink] || DRINKS.espresso;
    this._pillTextEl.textContent = `${drink.label} prêt`;
    (this._closeLabelEl || this._closeBtn).textContent = this._options.buttonText;

    if (this._isReady) {
      this._statusEl.textContent = this._customStatus || this._options.readyText;
      return;
    }

    if (this._customStatus) {
      this._statusEl.textContent = this._customStatus;
      return;
    }

    const msgs = this._options.humor ? HUMOR_MESSAGES : this._options.messages;
    this._statusEl.textContent =
      Array.isArray(msgs) && msgs.length > 0
        ? msgs[this._messageIndex % msgs.length]
        : '';
  }

  _renderProgress() {
    if (!this._root) return;
    const pct = this._progress;
    const drink = DRINKS[this._options.drink] || DRINKS.espresso;
    const palette = this._getActivePalette();
    const phase = this._getPhase();

    if (this._options.sound) {
      if (phase === 'pouring') {
        this._sound.startPouring();
      } else {
        this._sound.stopPouring();
      }
    }

    this._barEl.style.transform = `scaleX(${pct / 100})`;
    this._percentEl.textContent = `${pct} %`;
    this._progressBarWrap.setAttribute('aria-valuenow', String(pct));

    if (this._telemetryValEl) {
      this._telemetryValEl.textContent = phase === 'ready' ? 'PRÊT' : `${pct} %`;
      this._telemetrySubEl.textContent =
        phase === 'ready' ? `${drink.label} · 93 °C` : phase === 'heating' ? 'Préchauffage · 93 °C' : '9.0 bar · 93 °C';
      this._telemetryFillEl.style.transform = `scaleY(${pct / 100})`;
      const markerY = -((pct / 100) * 236);
      this._telemetryMarkerEl.style.transform = `translateY(${markerY.toFixed(1)}px)`;
    }

    if (this._scene3d?.supported) {
      this._scene3d.setState({
        progress: pct,
        phase,
        maxFillRatio: drink.maxFillRatio,
        hasMilkFoam: drink.milkFoamHeight > 0,
        drinkLabel: drink.label,
        palette
      });
    }

    // Also keep SVG fallback synced
    if (this._liquidGroupEl) {
      const targetTopOffset = LIQUID_TRAVEL_Y * (1 - drink.maxFillRatio);
      const currentOffset =
        LIQUID_EMPTY_Y - ((LIQUID_EMPTY_Y - targetTopOffset) * pct) / 100;
      this._liquidGroupEl.style.transform = `translateY(${currentOffset.toFixed(2)}px)`;
      this._cremaEl.setAttribute('height', String(drink.cremaHeight));
      this._cremaGroupEl.setAttribute('opacity', pct >= 12 ? '1' : '0');
      const showMilk = drink.milkFoamHeight > 0 && pct >= 55;
      this._milkEl.setAttribute('height', String(drink.milkFoamHeight || 0));
      this._milkGroupEl.setAttribute('opacity', showMilk ? '1' : '0');
    }

    this._dialog.setAttribute('data-phase', phase);
  }

  /**
   * Open the coffee loader modal or fullscreen showcase.
   * @param {Partial<typeof DEFAULT_OPTIONS>} [options]
   */
  open(options) {
    this._clearTimers();

    if (options) {
      this._options = { ...this._options, ...options };
    }
    this._applyTheme();

    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      this._previousFocus = document.activeElement;
    }

    this._isOpen = true;
    this._isReady = false;
    this._isError = false;
    this._customStatus = null;
    this._progress = 0;
    this._messageIndex = 0;

    if (this._backdrop) {
      this._backdrop.setAttribute('data-closing', 'false');
      this._backdrop.setAttribute('data-open', 'true');
    }

    this._renderText();
    this._renderProgress();
    if (this._scene3d?.supported) {
      this._scene3d.start();
    }

    if (this._dialog && typeof this._dialog.focus === 'function') {
      this._dialog.focus();
    }

    const activeMsgs = this._options.humor ? HUMOR_MESSAGES : this._options.messages;
    if (Array.isArray(activeMsgs) && activeMsgs.length > 1) {
      this._messageTimer = setInterval(() => {
        if (!this._isReady && !this._isError && !this._customStatus) {
          this._messageIndex += 1;
          this._renderText();
        }
      }, this._options.messageInterval);
    }

    if (this._options.indeterminate) {
      this.startAutoProgress(220, 92);
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this._onKeyDown);
    }

    this._emit('litha:open', { options: { ...this._options } });
  }

  /**
   * Update loading percentage (0 to 100) with an optional status message.
   * @param {number} value
   * @param {string} [statusMessage]
   */
  setProgress(value, statusMessage) {
    if (this._isError) return;
    if (typeof statusMessage === 'string') {
      this._customStatus = statusMessage;
      this._renderText();
    }

    this._progress = clampProgress(value);
    if (typeof this._options.onProgress === 'function') {
      this._options.onProgress(this._progress);
    }
    this._emit('litha:progress', { progress: this._progress });

    if (this._progress >= 100 && !this._isReady) {
      this.complete();
      return;
    }
    this._renderProgress();
  }

  /**
   * Smoothly simulate indeterminate progress up to `maxCap` (default 92%).
   * @param {number} [intervalMs=220]
   * @param {number} [maxCap=92]
   */
  startAutoProgress(intervalMs = 220, maxCap = 92) {
    clearInterval(this._autoProgressTimer);
    const cap = clampProgress(maxCap);
    this._autoProgressTimer = setInterval(() => {
      if (!this._isOpen || this._isReady || this._isError) {
        clearInterval(this._autoProgressTimer);
        this._autoProgressTimer = null;
        return;
      }
      if (this._progress >= cap) return;
      const remaining = cap - this._progress;
      const step = Math.max(1, Math.round(remaining * 0.14));
      this.setProgress(Math.min(cap, this._progress + step));
    }, intervalMs);
  }

  /**
   * Wrap a Promise or async function with the coffee loader lifecycle.
   * @template T
   * @param {Promise<T> | (() => Promise<T>)} task
   * @param {Partial<typeof DEFAULT_OPTIONS>} [options]
   * @returns {Promise<T>}
   */
  async wrap(task, options) {
    this.open(options);
    this.startAutoProgress();
    try {
      const promise = typeof task === 'function' ? task() : task;
      const result = await promise;
      this.complete();
      return result;
    } catch (error) {
      this.fail(error?.message);
      throw error;
    }
  }

  /**
   * Mark loading as complete: coffee is ready to drink.
   * @param {string} [readyMessage]
   */
  complete(readyMessage) {
    clearInterval(this._messageTimer);
    clearInterval(this._autoProgressTimer);
    this._messageTimer = null;
    this._autoProgressTimer = null;

    this._progress = 100;
    this._isReady = true;
    this._isError = false;
    this._customStatus = typeof readyMessage === 'string' ? readyMessage : null;

    this._renderText();
    this._renderProgress();

    if (this._options.sound) {
      this._sound.playReadyChime();
    }

    if (typeof this._options.onReady === 'function') {
      this._options.onReady();
    }
    this._emit('litha:ready');

    if (this._options.autoClose) {
      clearTimeout(this._autoCloseTimer);
      this._autoCloseTimer = setTimeout(() => this.close(), this._options.autoCloseDelay);
    }
  }

  /**
   * Transition the loader into a recoverable error state.
   * @param {string} [errorMessage]
   */
  fail(errorMessage) {
    this._clearTimers();
    this._sound.stopPouring();
    this._isError = true;
    this._isReady = false;
    this._customStatus = typeof errorMessage === 'string' && errorMessage ? errorMessage : null;

    this._renderText();
    this._renderProgress();

    if (this._closeBtn && typeof this._closeBtn.focus === 'function') {
      this._closeBtn.focus();
    }

    if (typeof this._options.onError === 'function') {
      this._options.onError(errorMessage);
    }
    this._emit('litha:error', { message: this._customStatus || this._options.errorText });
  }

  /**
   * Close the loader smoothly, pause the 3D render loop, and restore focus.
   */
  close() {
    if (!this._isOpen && !this._backdrop) return;
    this._clearTimers();
    this._sound.stopPouring();
    const wasOpen = this._isOpen;
    this._isOpen = false;

    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this._onKeyDown);
    }

    const finalizeClose = () => {
      if (this._scene3d) {
        this._scene3d.stop();
      }
      if (this._backdrop) {
        this._backdrop.setAttribute('data-open', 'false');
        this._backdrop.setAttribute('data-closing', 'false');
      }
      if (this._previousFocus && typeof this._previousFocus.focus === 'function') {
        this._previousFocus.focus();
      }
      this._previousFocus = null;
      if (wasOpen && typeof this._options.onClose === 'function') {
        this._options.onClose();
      }
      if (wasOpen) {
        this._emit('litha:close');
      }
    };

    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (this._backdrop && wasOpen && !reduceMotion) {
      this._backdrop.setAttribute('data-closing', 'true');
      this._backdrop.setAttribute('data-open', 'false');
      this._closeAnimTimer = setTimeout(finalizeClose, CLOSE_ANIMATION_MS);
    } else {
      finalizeClose();
    }
  }
}

/**
 * Register the `<litha-coffee-loader>` custom element safely.
 * @param {string} [tagName='litha-coffee-loader']
 */
export function registerCoffeeLoader(tagName = 'litha-coffee-loader') {
  if (
    typeof customElements !== 'undefined' &&
    !customElements.get(tagName)
  ) {
    customElements.define(tagName, LithaCoffeeLoaderElement);
  }
}

/**
 * Create and mount a reusable Litha Coffee Loader instance.
 * @param {Partial<typeof DEFAULT_OPTIONS>} [options]
 */
export function createCoffeeLoader(options = {}) {
  if (typeof document === 'undefined') {
    throw new Error('createCoffeeLoader requires a browser DOM environment.');
  }
  registerCoffeeLoader();
  const element = document.createElement('litha-coffee-loader');
  element.configure(options);
  document.body.appendChild(element);

  return {
    element,
    configure: (nextOptions) => element.configure(nextOptions),
    open: (overrideOptions) => element.open(overrideOptions),
    setProgress: (value, statusMessage) => element.setProgress(value, statusMessage),
    startAutoProgress: (intervalMs, maxCap) => element.startAutoProgress(intervalMs, maxCap),
    wrap: (task, overrideOptions) => element.wrap(task, overrideOptions),
    complete: (readyMessage) => element.complete(readyMessage),
    fail: (errorMessage) => element.fail(errorMessage),
    close: () => element.close(),
    destroy: () => {
      element.close();
      element.remove();
    }
  };
}

registerCoffeeLoader();
