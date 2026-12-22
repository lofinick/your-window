import assert from 'node:assert/strict';
import test from 'node:test';
import { applyScene, normalizeScene, scenes } from '../src/atmosphere.mjs';
import { sunOn } from '../src/clock.mjs';
import { sceneAt } from '../src/light.mjs';
import { contrast, windowPalette } from '../src/palette.mjs';

const solar = month => sunOn({ year: 2026, month, day: 18, offset: 480 }, { latitude: 39.9, longitude: 116.4 });
const winter = solar(12);
const rgb = hex => hex.slice(1).match(/../g).map(pair => parseInt(pair, 16));

test('only the five editable scene fields survive a round trip through untrusted settings', () => {
  const defaults = normalizeScene();
  assert.equal(defaults.id, 'original');
  assert.deepEqual(Object.keys(defaults).sort(), ['id', 'softness', 'strength', 'sun', 'wall']);
  for (const input of [null, false, [], 'evergreen', { id: '__proto__' }, { id: 'toString' }]) {
    assert.deepEqual(normalizeScene(input), defaults);
  }
  const evergreen = normalizeScene({ id: 'evergreen' });
  assert.deepEqual(normalizeScene({
    id: 'evergreen', wall: 'url(x)', sun: '#123', strength: '0', softness: Infinity, extra: 3,
  }), evergreen);
  const edited = normalizeScene({ id: 'evergreen', wall: '#AAbB44', strength: -2, softness: 1.5 });
  assert.deepEqual(edited, { ...evergreen, wall: '#aabb44', strength: 0, softness: 1 });
  assert.deepEqual(normalizeScene(JSON.parse(JSON.stringify(edited))), edited);
});

test('the original scene preserves the complete solar track without sharing mutable colours', () => {
  for (let minute = 0; minute < 1440; minute += 7) {
    const original = sceneAt(minute, winter);
    const scene = applyScene(original, { id: 'original' });
    assert.deepEqual(scene, { ...original, sceneId: 'original', strength: 1, softness: .5 });
    assert.notEqual(scene.wall, original.wall);
    assert.notEqual(scene.sun, original.sun);
  }
});

test('each scene has editable noon colours, a cool night and the same astronomical geometry', () => {
  assert.deepEqual(scenes.map(scene => scene.id), ['winter', 'snow', 'clear', 'evergreen', 'summer', 'original']);
  const noon = sceneAt(winter.noon, winter);
  const initial = structuredClone(noon);
  for (const preset of scenes) {
    const display = applyScene(noon, preset);
    const night = applyScene(sceneAt(0, winter), preset);
    assert.deepEqual(display.wall.map(Math.round), rgb(preset.wall));
    assert.deepEqual(display.sun.map(Math.round), rgb(preset.sun));
    assert.ok(night.wall.every((channel, index) => display.wall[index] - channel > 100));
    for (const field of ['day', 'az', 'hour', 'altitude', 'label']) assert.equal(display[field], noon[field]);
    const edit = applyScene(noon, { ...preset, wall: '#f0f0f0', sun: '#110077' });
    assert.deepEqual(edit.wall.map(Math.round), [240, 240, 240]);
    assert.deepEqual(edit.sun.map(Math.round), [17, 0, 119]);
  }
  const late = sceneAt(16 * 60 + 40, winter);
  assert.deepEqual(applyScene(late), applyScene(late, { id: 'original' }));
  const snow = applyScene(late, { id: 'snow' });
  assert.ok(snow.wall[2] > snow.wall[0] + 20);
  const dusk = applyScene(late, { id: 'winter' });
  assert.ok(dusk.wall[2] > dusk.wall[0] + 20);
  assert.ok(dusk.sun[0] > dusk.wall[0] + 65);
  assert.deepEqual(noon, initial);
});

function checkInk(scene) {
  const palette = windowPalette(scene);
  const channels = name => palette['--window-' + name].match(/\d+/g).map(Number);
  const wall = channels('wall');
  assert.deepEqual(wall, scene.wall.map(Math.round));
  for (const background of [wall, channels('panel'), channels('field')]) {
    for (const name of ['ink', 'copy', 'muted', 'link', 'error']) {
      assert.ok(contrast(channels(name), background) >= 4.5, scene.sceneId + ' ' + scene.hour + ' ' + name);
    }
  }
  // Maximum direct light at the reading column, with the twilight mask in place.
  const beam = (scene.lightInk ? .51 : .78) * .93 * scene.strength * (1 - scene.twilight);
  const lit = scene.wall.map((v, i) => Math.round(v + (scene.sun[i] - v) * beam));
  assert.ok(contrast(channels('copy'), lit) >= 4.5, scene.sceneId + ' ' + scene.hour + ' over window');
}

test('all presets keep body text legible across Beijing sunrise and sunset in both seasons', () => {
  for (const day of [winter, solar(6)]) {
    for (let minute = 0; minute < 1440; minute++) {
      const light = sceneAt(minute, day);
      for (const preset of scenes) checkInk(applyScene(light, preset));
    }
  }
});

test('custom high-contrast and opposing colours stay legible under the projection', () => {
  const pairs = [['#ffffff', '#000000'], ['#000000', '#ffffff'], ['#543067', '#feffae'], ['#00ff00', '#ee0022']];
  for (const [wall, sun] of pairs) {
    for (let minute = 0; minute < 1440; minute += 3) {
      checkInk(applyScene(sceneAt(minute, winter), { id: 'winter', wall, sun }));
    }
  }
});
