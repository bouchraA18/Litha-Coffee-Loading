import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampProgress,
  DEFAULT_OPTIONS,
  THEMES,
  DRINKS,
  HUMOR_MESSAGES,
  LithaCoffeeLoaderElement
} from '../src/index.js';
import { createTemplateHtml } from '../src/template.js';

test('clampProgress bounds values between 0 and 100', () => {
  assert.equal(clampProgress(-15), 0);
  assert.equal(clampProgress(42.6), 43);
  assert.equal(clampProgress(150), 100);
  assert.equal(clampProgress(Number.NaN), 0);
  assert.equal(clampProgress('50'), 0);
});

test('DEFAULT_OPTIONS, THEMES, and DRINKS expose expected configurations', () => {
  assert.equal(DEFAULT_OPTIONS.theme, 'litha');
  assert.equal(DEFAULT_OPTIONS.drink, 'espresso');
  assert.equal(DEFAULT_OPTIONS.autoClose, false);
  assert.equal(DEFAULT_OPTIONS.showHotspots, false);
  assert.ok(Array.isArray(DEFAULT_OPTIONS.messages));

  assert.ok(THEMES.litha && THEMES.classic && THEMES.dark && THEMES.eco);
  assert.equal(THEMES.litha.brand, '#006638');
  assert.ok(DRINKS.espresso && DRINKS.lungo && DRINKS.cappuccino);
  assert.ok(DRINKS.espresso.maxFillRatio < DRINKS.lungo.maxFillRatio);
  assert.ok(DRINKS.cappuccino.milkFoamHeight > 0);
});

test('createTemplateHtml contains accessible dialog, progressbar, and SVG machine parts', () => {
  const html = createTemplateHtml();
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /role="progressbar"/);
  assert.match(html, /id="lcl-liquid-group"/);
  assert.match(html, /id="lcl-crema"/);
  assert.match(html, /id="lcl-milk"/);
  assert.match(html, /LITHA/);
});

test('LithaCoffeeLoaderElement manages phases, progress callbacks, and close lifecycle', () => {
  const events = [];
  const instance = new LithaCoffeeLoaderElement();

  assert.equal(instance._getPhase(), 'idle');

  instance.open({
    onProgress: (pct) => events.push(`progress:${pct}`),
    onReady: () => events.push('ready'),
    onClose: () => events.push('close')
  });

  assert.equal(instance._isOpen, true);
  assert.equal(instance._getPhase(), 'heating');

  instance.setProgress(65);
  assert.equal(instance._progress, 65);
  assert.equal(instance._isReady, false);
  assert.equal(instance._getPhase(), 'pouring');

  instance.complete();
  assert.equal(instance._progress, 100);
  assert.equal(instance._isReady, true);
  assert.equal(instance._getPhase(), 'ready');

  instance.close();
  assert.equal(instance._isOpen, false);
  assert.deepEqual(events, ['progress:65', 'ready', 'close']);
});

test('LithaCoffeeLoaderElement.wrap handles resolved and rejected promises cleanly', async () => {
  const instance = new LithaCoffeeLoaderElement();

  const result = await instance.wrap(async () => 'museum-2046');
  assert.equal(result, 'museum-2046');
  assert.equal(instance._isReady, true);
  assert.equal(instance._progress, 100);
  instance.close();

  let capturedError = null;
  instance.configure({
    onError: (msg) => {
      capturedError = msg;
    }
  });

  await assert.rejects(
    () => instance.wrap(Promise.reject(new Error('Network down'))),
    /Network down/
  );
  assert.equal(instance._isError, true);
  assert.equal(instance._getPhase(), 'error');
  assert.equal(capturedError, 'Network down');
  instance.close();
});

test('LithaCoffeeLoaderElement supports observedAttributes changes', () => {
  const instance = new LithaCoffeeLoaderElement();
  assert.ok(LithaCoffeeLoaderElement.observedAttributes.includes('theme'));
  assert.ok(LithaCoffeeLoaderElement.observedAttributes.includes('drink'));

  instance.attributeChangedCallback('theme', null, 'eco');
  instance.attributeChangedCallback('drink', null, 'cappuccino');
  instance.attributeChangedCallback('auto-close', null, 'true');
  instance.attributeChangedCallback('variant', null, 'fullscreen');

  assert.equal(instance._options.variant, 'fullscreen');
  assert.equal(instance._options.theme, 'eco');
  assert.equal(instance._options.drink, 'cappuccino');
  assert.equal(instance._options.autoClose, true);
  assert.equal(instance._options.variant, 'fullscreen');
});

test('Optional bonus features: sound defaults off, humor messages, colors override, indeterminate mode', () => {
  assert.equal(DEFAULT_OPTIONS.sound, false);
  assert.equal(DEFAULT_OPTIONS.humor, false);
  assert.equal(DEFAULT_OPTIONS.indeterminate, false);
  assert.ok(Array.isArray(HUMOR_MESSAGES) && HUMOR_MESSAGES.length >= 3);

  const instance = new LithaCoffeeLoaderElement();
  instance.configure({ colors: { accent: '#ff9900' }, humor: true });
  assert.equal(instance._getActivePalette().accent, '#ff9900');

  instance.open({ indeterminate: true });
  assert.ok(instance._autoProgressTimer !== null);
  instance.complete();
  assert.equal(instance._progress, 100);
  assert.equal(instance._autoProgressTimer, null);
  instance.close();
});
