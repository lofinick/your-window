import { inkChannel } from './light.mjs';

// Public presets describe the two colours at solar noon. Edit the swatches here
// to tune the whole site without touching the clock, camera or window geometry.
// A preset is a design choice. The optional weather input selects a preset upstream.
export const scenes = [
  { id: 'winter', zh: '北京冬日', en: 'Beijing winter', wall: '#becbd8', sun: '#f9fcff', strength: 1, softness: .34 },
  { id: 'snow', zh: '雪后初霁', en: 'After snow', wall: '#d8e3ec', sun: '#ffffff', strength: .94, softness: .62 },
  { id: 'clear', zh: '冬日暖阳', en: 'Winter sun', wall: '#d5cabb', sun: '#fff7dc', strength: .98, softness: .23 },
  { id: 'evergreen', zh: '常青', en: 'Evergreen', wall: '#a6b9bd', sun: '#e6f3f4', strength: .53, softness: .92 },
  { id: 'summer', zh: '夏至', en: 'Summer', wall: '#d8e2b8', sun: '#fffbd6', strength: .99, softness: .18 },
  { id: 'original', zh: '原色', en: 'Original', wall: '#cfd1cc', sun: '#fbfaf2', strength: 1, softness: .5 },
];

// Library default. The author’s homepage explicitly chooses After Snow.
export const defaultSceneId = 'original';
const fallback = scenes.find(item => item.id === defaultSceneId);

const unit = n => Math.max(0, Math.min(1, n));
const hex = (value, fallback) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
  ? value.toLowerCase() : fallback;
const amount = (value, fallback) => Number.isFinite(value) ? unit(value) : fallback;

/** @typedef {{id: string, wall: string, sun: string, strength: number, softness: number}} SceneConfig */

/** @param {unknown} [raw] @returns {SceneConfig} */
export function normalizeScene(raw) {
  const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const preset = scenes.find(item => item.id === data.id) ?? fallback;
  return {
    id: preset.id,
    wall: hex(data.wall, preset.wall),
    sun: hex(data.sun, preset.sun),
    strength: amount(data.strength, preset.strength),
    softness: amount(data.softness, preset.softness),
  };
}

const rgb = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function ease(a, b, n) {
  const t = unit((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// Each pair describes [wall, light]. Once the sun sets, cold reflected
// skylight lifts the snowy scene while a rain cloud dims the window.
const horizons = {
  winter: { dawn: ['#abbccd', '#e6f1fc'], dusk: ['#a2b2c5', '#fff1e4'], night: ['#19232e', '#657e9b'] },
  snow:   { dawn: ['#bfcede', '#f8fbff'], dusk: ['#bfccdc', '#fffcf7'], night: ['#293649', '#8399b5'] },
  clear:  { dawn: ['#c6bdb4', '#ffe6c4'], dusk: ['#b9a08b', '#ffdbad'], night: ['#231f22', '#9d8570'] },
  summer: { dawn: ['#f3dcba', '#fff1d1'], dusk: ['#f1b98d', '#ffe8ae'], night: ['#19383a', '#678d95'] },
  evergreen: { dawn: ['#8a9da6', '#cddee4'], dusk: ['#8697a1', '#c8d5db'], night: ['#15272a', '#698487'] },
};

// A swatch edit adjusts the complete day. Weighting by each channel's
// exposure keeps the hue visible in the evening without lighting up midnight.
function tint(channels, from, to) {
  if (from === to) return channels.slice();
  const a = rgb(from), b = rgb(to);
  return channels.map((n, i) => Math.min(255, a[i] ? n * b[i] / a[i] : b[i]));
}

function field(base, config, preset, key) {
  const { hour } = base;
  const noon = rgb(preset[key]);
  let channels = base[key];
  if (preset.id !== 'original') {
    const index = key === 'sun' ? 1 : 0;
    const { dawn, dusk, night } = horizons[preset.id];
    const distance = Math.abs(hour - 12);
    const edge = (hour < 12 ? dawn : dusk)[index];
    const day = mix(noon, rgb(edge), ease(0, 6, distance));
    channels = mix(day, rgb(night[index]), ease(6, 8.8, distance));
  }
  return tint(channels, preset[key], config[key]);
}

// Use the luminance of the actual painted wall for the ink crossover.
function luminance(wall) {
  return wall.reduce((sum, channel, i) => {
    const x = Math.round(channel) / 255;
    const linear = x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
    return sum + linear * [.2126, .7152, .0722][i];
  }, 0);
}

// Custom swatches can invert the contrast of a window over the text. Use
// the existing twilight mask to limit that light behind the copy. Bound each
// channel separately so every intermediate shade of a coloured beam is safe.
function protectCopy(scene) {
  const { wall, sun, lightInk, strength, twilight } = scene;
  if (!strength || twilight === 1) return twilight;
  const limit = lightInk ? Math.max : Math.min;
  const edge = wall.map((v, i) => limit(v, sun[i]));
  const ink = inkChannel(scene);
  // windowPalette starts with 85% ink, then increases contrast if needed.
  const copy = luminance(wall.map(v => .15 * Math.round(v) + .85 * ink)) + .05;
  // Match the maximum surface opacity used by HomeWallpaper.
  const opacity = (lightInk ? .51 : .78) * strength;
  const readable = mask => {
    const background = luminance(mix(wall, edge, opacity * (1 - mask))) + .05;
    return (lightInk ? copy / background : background / copy) >= 4.6;
  };
  if (readable(twilight)) return twilight;
  let low = twilight, high = 1;
  for (let i = 0; i < 10; i++) {
    const mid = (low + high) / 2;
    if (readable(mid)) high = mid;
    else low = mid;
  }
  return high;
}

/** @param {ReturnType<typeof import('./light.mjs').sceneAt>} baseLight @param {unknown} [config] */
export function applyScene(baseLight, config) {
  const settings = normalizeScene(config);
  const { id, strength, softness } = settings;
  const preset = scenes.find(item => item.id === id);
  const wall = field(baseLight, settings, preset, 'wall');
  const sun = field(baseLight, settings, preset, 'sun');
  const scene = { ...baseLight, wall, sun, sceneId: id, strength, softness };
  const custom = settings.wall !== preset.wall || settings.sun !== preset.sun;
  if (id === 'original' && !custom) return scene;
  const l = luminance(wall);
  scene.lightInk = l < .1791;
  scene.twilight = ease(.025, .14, l) * (1 - ease(.22, .35, l));
  if (custom) scene.twilight = protectCopy(scene);
  return scene;
}
