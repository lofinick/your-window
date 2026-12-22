import { civilAt } from './clock.mjs';
import { timeOf } from './light.mjs';

const two = number => String(number).padStart(2, '0');

// The same solar estimate drives both the palette and these inspectable times.
// Express each event in the local offset at the event, even on a DST change.
export function daylightFor(civil, sun, zone) {
  const midnight = Date.UTC(civil.year, civil.month - 1, civil.day) - civil.offset * 60000;
  const event = minute => {
    const instant = new Date(midnight + Math.round(minute) * 60000);
    return timeOf(civilAt(instant, zone).minute);
  };
  const polar = sun.halfDay === 720 ? 'day' : sun.halfDay === 0 ? 'night' : null;
  const offset = Math.abs((civil.minute - sun.noon + 2160) % 1440 - 720);
  return {
    date: [civil.year, two(civil.month), two(civil.day)].join('-'),
    localTime: timeOf(civil.minute),
    sunrise: polar ? null : event(sun.noon - sun.halfDay),
    solarNoon: event(sun.noon),
    sunset: polar ? null : event(sun.noon + sun.halfDay),
    daylightMinutes: Math.round(2 * sun.halfDay),
    isDay: polar ? polar === 'day' : offset <= sun.halfDay,
    polar,
  };
}
