// Optional. Nothing is fetched at import time. See docs/weather.md for terms,
// attribution, timeouts and how to supply a code from your own backend instead.
import {readLocation} from './clock.mjs';
import {weatherTheme} from './weather.mjs';

async function request(url, {fetchImpl = globalThis.fetch, signal} = {}) {
  const res = await fetchImpl(url, {
    credentials: 'omit', referrerPolicy: 'no-referrer', signal: signal ?? AbortSignal.timeout(8000)
  });
  if (!res.ok) throw new Error('Weather provider returned HTTP ' + res.status);
  return res.json();
}

// Return choices so the caller can disambiguate names before saving a location.
export async function findCities(name, options = {}) {
  if (typeof name !== 'string' || name.trim().length < 2) throw new TypeError('Enter a city name');
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({name: name.trim(), count: '5', language: options.language ?? 'en'});
  const data = await request(url, options);
  return (data.results ?? []).flatMap(row => {
    if (typeof row.name !== 'string' || !row.name.trim()) return [];
    const place = readLocation({
      label: [row.name, row.admin1, row.country].filter(Boolean).join(', '),
      latitude: row.latitude, longitude: row.longitude, timeZone: row.timezone
    });
    return place ? [place] : [];
  });
}

// One explicit request for a model estimate. Only the coordinates are sent.
export async function currentWeatherCode(place, options) {
  const city = readLocation(place);
  if (!city) throw new TypeError('Check the city label, coordinates and time zone');
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(city.latitude), longitude: String(city.longitude), current: 'weather_code'
  });
  const data = await request(url, options);
  const code = data.current?.weather_code;
  return Number.isInteger(code) && weatherTheme(code) ? code : null;
}
