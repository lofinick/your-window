import { themeAt } from '../src/theme.mjs';

// Same local date and clock time. Fixed UTC offsets here apply on this date only.
const cities = [
  ['Beijing', 39.90, 116.40, 'Asia/Shanghai', '+08:00'],
  ['Seattle', 47.61, -122.33, 'America/Los_Angeles', '-08:00'],
  ['Sydney', -33.87, 151.21, 'Australia/Sydney', '+11:00']
];

function sample(place, date, weatherCode, palette='snow') {
  const {theme, daylight: d, colors} = themeAt({place, date, theme: palette, weatherCode});
  return {
    place: place.label, date: d.date, local: d.localTime,
    rise: d.sunrise ?? d.polar, noon: d.solarNoon, set: d.sunset ?? d.polar,
    minutes: d.daylightMinutes, theme, background: colors['--yw-bg'], text: colors['--yw-text'],
  };
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Same instant · Original · 2026-12-18 09:00 UTC');
  console.table(cities.map(([label, latitude, longitude, timeZone]) =>
    sample({label, latitude, longitude, timeZone}, new Date('2026-12-18T09:00:00Z'), undefined, 'original')));
  console.log('Same local hour · After Snow · 2026-12-18 17:00 in each place');
  console.table(cities.map(([label, latitude, longitude, timeZone, offset]) =>
    sample({label, latitude, longitude, timeZone}, new Date('2026-12-18T17:00:00' + offset))));
  const seattle = {label: 'Seattle', latitude: 47.61, longitude: -122.33, timeZone: 'America/Los_Angeles'};
  console.table([0, 61, 73].map(code =>
    ({code, ...sample(seattle, new Date('2026-12-18T12:00:00-08:00'), code)})));
} else {
  const [label, lat, lon, timeZone, iso, code] = args;
  try {
    if (![5, 6].includes(args.length) || !lat.trim() || !lon.trim() || !/(Z|[+-]\d\d:\d\d)$/i.test(iso)) {
      throw new Error('Usage: node examples/inspect.mjs "Seattle" 47.61 -122.33 America/Los_Angeles 2026-12-18T12:00:00-08:00 [weatherCode]');
    }
    const place = {label, latitude: Number(lat), longitude: Number(lon), timeZone};
    console.log(JSON.stringify(sample(place, new Date(iso), code), null, 2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
