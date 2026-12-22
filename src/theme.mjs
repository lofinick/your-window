import {civilAt, readLocation, sunOn} from './clock.mjs';
import {daylightFor} from './daylight.mjs';
import {weatherTheme} from './weather.mjs';
import {sceneAt} from './light.mjs';
import {applyScene} from './atmosphere.mjs';
import {contrast, windowPalette} from './palette.mjs';

// Main themes have a stable light and dark look. The city only affects solar mode.
const accents = {
  original: ['#4d4f6b','#d5ccf5'],
  summer: ['#42590e','#e6ed98'],
  snow: ['#355e82', '#a8d4f5'],
  clear: ['#82401f', '#ffc594'],
  evergreen: ['#164c4c', '#9fe3d4'],
};
export const themes = Object.freeze(Object.keys(accents));
export const beijing = Object.freeze({
  label: 'Beijing', latitude: 39.9, longitude: 116.4, timeZone: 'Asia/Shanghai',
});

const rgb = str => str.match(/[0-9]+/g).map(Number);
const hex = c => '#' + c.map(n => n.toString(16).padStart(2,'0')).join('');
const channels = color => {
  if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) {
    throw new TypeError('Accent must be a six-digit hex color such as #355e82');
  }
  return color.slice(1).match(/../g).map(pair => parseInt(pair,16));
};

// Keep the hue as long as possible. At the light/dark crossover even the
// brand color can need the full contrast of the strongest available ink.
function accentFor(color, ink, surfaces) {
  const initial = channels(color);
  for (let step=0;step<=64;step++) {
    const trial = initial.map((v,i)=>Math.round(v + (ink[i]-v)*step/64));
    if (surfaces.every(bg => contrast(bg,trial)>=4.5)) return hex(trial);
  }
  throw new RangeError('Insufficient contrast across surfaces');
}

export function colorsFor(light, accent) {
  const pair = accents[light.sceneId];
  if (!themes.includes(light.sceneId)) throw new RangeError('Choose original, summer, snow, clear or evergreen');
  const palette = windowPalette(light);
  const color = name => rgb(palette['--window-' + name]);
  const surfaces = ['wall','panel','field'].map(color);
  const ink = color('ink');
  const accentColor = accent ?? pair[light.lightInk ? 1 : 0];
  return {
    '--yw-bg': hex(color('wall')),
    '--yw-surface': hex(color('panel')),
    '--yw-field': hex(color('field')),
    '--yw-text': hex(color('muted')),
    '--yw-reading': hex(color('copy')),
    '--yw-strong': hex(ink),
    '--yw-accent': accentFor(accentColor, ink, surfaces),
    '--yw-on-accent': hex(color('wall')),
    '--yw-danger': hex(color('error')),
    '--yw-line': hex(color('rule')),
  };
}

export function themeAt({theme='original', date=new Date(), place=beijing, accent, weatherCode}={}) {
  if (!themes.includes(theme)) throw new RangeError('Choose original, summer, snow, clear or evergreen');
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) throw new TypeError('Expected a valid Date');
  const city = readLocation(place);
  if (!city) throw new TypeError('Check the city label, coordinates and IANA time zone');
  const civil = civilAt(date, city.timeZone);
  const solar = sunOn(civil, city);
  const daylight = daylightFor(civil, solar, city.timeZone);
  const selected = weatherTheme(weatherCode,daylight.daylightMinutes) ?? theme;
  const light = applyScene(sceneAt(Math.floor(civil.minute),solar), {id:selected});
  return {
    theme: selected, place: city, daylight,
    scheme: light.lightInk ? 'dark' : 'light', colors: colorsFor(light,accent), light,
  };
}

export function fixedTheme(theme, scheme='light', accent) {
  if (!themes.includes(theme)) throw new RangeError('Choose original, summer, snow, clear or evergreen');
  if (!['light','dark'].includes(scheme)) throw new RangeError('Choose light or dark');
  const light = applyScene(sceneAt(scheme === 'light' ? 720 : 0),{id:theme});
  return colorsFor(light,accent);
}
