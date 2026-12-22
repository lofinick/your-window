// Palette choices are design decisions. These are Open-Meteo's numeric WMO codes.
// Unknown conditions keep the author's palette. No network or location access.
const groups = [
  ['clear', [0, 1, 2]],
  ['snow', [71, 73, 75, 77, 85, 86]],
  ['evergreen', [3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99]],
];
const palette = new Map(groups.flatMap(([id, codes]) => codes.map(code => [code, id])));

export function weatherTheme(code, daylightMinutes) {
  // Accept DOM strings without treating null, false or an empty string as code 0.
  if (typeof code === 'string' && /^(?:0|[1-9]\d?)$/.test(code)) code = Number(code);
  const group=palette.get(code);
  // Long, clear days feel different. This is a palette rule, not a season detector.
  if(group==='clear' && Number.isFinite(daylightMinutes) && daylightMinutes>=14*60)return 'summer';
  return group ?? null;
}
