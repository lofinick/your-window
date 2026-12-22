// Use the source module with a bundler, or unpack the standalone file instead.
import { mount } from '../src/browser.mjs';

export function attachSite(element, getPlace, getWeather) {
  return mount(element, {
    // The host can read a saved city or an existing API. Return
    // {label, latitude, longitude, timeZone}. The site decides what to share.
    place: getPlace,
    // Receives {place, at, timeMode}. Return one numeric weather code.
    weather: getWeather,
    theme: 'auto',
    fallback: 'snow',
    time: 'auto',
    tokensOnly: true,
  });
}
