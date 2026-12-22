// Geometry depends on the site owner's city. Device time has its own unlocated fallback.
const formatters = new Map();
const inRange = (value, low, high) => Number.isFinite(value) && value >= low && value <= high;
const wrap = (v, p) => ((v % p) + p) % p;
const rad = Math.PI / 180;
const horizon = .833; // apparent rise and set, degrees below the horizon
/** @typedef {{label: string, timeZone: string, latitude: number, longitude: number}} City */
/** @typedef {{year: number, month: number, day: number, offset: number}} CivilDay */
/** @typedef {{noon: number, low: number, high: number, halfDay: number}} SolarDay */

export function readLocation(raw) {
  if (!raw || typeof raw.label !== 'string' || !raw.label.trim() ||
      typeof raw.timeZone !== 'string' || !raw.timeZone ||
      !inRange(raw.latitude, -90, 90) || !inRange(raw.longitude, -180, 180)) return null;
  try { new Intl.DateTimeFormat('en', { timeZone: raw.timeZone }); }
  catch { return null; }
  return { label: raw.label.trim(), timeZone: raw.timeZone, latitude: raw.latitude, longitude: raw.longitude };
}

/** @param {Date} date @param {string} [zone] */
export function civilAt(date, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  if (!formatters.has(zone)) formatters.set(zone, new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, calendar: 'gregory', numberingSystem: 'latn', hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
  }));
  const p = Object.fromEntries(formatters.get(zone).formatToParts(date)
    .filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  const wallUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return { year: p.year, month: p.month, day: p.day, minute: p.hour * 60 + p.minute +
    (p.second + date.getMilliseconds() / 1000) / 60,
    offset: Math.round((wallUTC - date.getTime()) / 60000) };
}

// Daily declination and equation of time, after NOAA GML's General Solar Position Calculations.
/** @param {CivilDay} civil @param {City | null} city @returns {SolarDay | null} */
export function sunOn(civil, city) {
  if (!city) return null;
  const start = Date.UTC(civil.year, 0, 1);
  const days = (Date.UTC(civil.year + 1, 0, 1) - start) / 86400000;
  const day = (Date.UTC(civil.year, civil.month - 1, civil.day) - start) / 86400000;
  const g = 2 * Math.PI * day / days, s = Math.sin, c = Math.cos;
  const e = 229.18 * (.000075 + .001868*c(g) - .032077*s(g) - .014615*c(2*g) - .040849*s(2*g));
  const decl = .006918 - .399912*c(g) + .070257*s(g) - .006758*c(2*g) + .000907*s(2*g)
    - .002697*c(3*g) + .00148*s(3*g);
  const lat = city.latitude * rad;
  const low = s(lat)*s(decl), high = c(lat)*c(decl);
  const noon = 720 - 4 * city.longitude - e + civil.offset;
  const limit = (Math.sin(-horizon * rad) - low) / Math.max(1e-8, high);
  const halfDay = Math.acos(Math.max(-1, Math.min(1, limit))) / rad * 4;
  return { noon, low, high, halfDay };
}

export function lightTime(minute, sun) {
  const relative = wrap(minute - (sun?.noon ?? 720) + 720, 1440) - 720;
  const angle = relative * Math.PI / 720;
  if (!sun) return { hour: wrap(minute / 60, 24), angle, up: .72 * Math.cos(angle) };
  const up = sun.low + sun.high * Math.cos(angle);
  if (sun.halfDay < 1 || sun.halfDay > 719) {
    const hour = sun.halfDay < 1 ? 1.5 + 1.1*Math.cos(angle) : 12 + 3.5*Math.sin(angle);
    return { hour, angle, up };
  }
  const delta = Math.abs(relative);
  if (delta <= sun.halfDay) return { hour: 12 + 6 * relative / sun.halfDay, angle, up };

  // Map the colour stops in light.mjs to solar depression. A longer winter
  // night should not stretch the sunset across the whole evening.
  const depth = -Math.asin(Math.max(-1, Math.min(1, up))) / rad;
  const civil = Math.min(1, Math.max(0, (depth - horizon) / (6 - horizon)));
  const nautical = Math.min(1, Math.max(0, (depth - 6) / 6));
  const astronomical = Math.min(1, Math.max(0, (depth - 12) / 6));
  // Dawn keys 6 → 5 → 3.5 → 0, dusk keys 18 → 19.75 → 21.25 → 24.
  const hour = relative < 0
    ? 6 - civil - 1.5 * nautical - 3.5 * astronomical
    : 18 + 1.75 * civil + 1.5 * nautical + 2.75 * astronomical;
  return { hour: wrap(hour, 24), angle, up };
}

export const PASS_MS = 10000;
export const LOOKBACK = 120;
export function passMinute(anchor, elapsed) {
  const t = Math.max(0, Math.min(1, elapsed / PASS_MS));
  return anchor - LOOKBACK * (1 - t) ** 2;
}
