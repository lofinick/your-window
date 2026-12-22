import {colorsFor, themeAt, themes} from '../src/theme.mjs';
import {civilAt, readLocation} from '../src/clock.mjs';
import {sceneAt, timeOf} from '../src/light.mjs';
import {applyScene} from '../src/atmosphere.mjs';
import {weatherTheme} from '../src/weather.mjs';

const fields = {
  place: {off: [], manual: ['label','latitude','longitude','timeZone'], auto: ['query']},
  time: {off: ['scheme'], manual: ['at','timeZone'], auto: ['timeZone']},
  weather: {off: [], manual: ['code'], auto: []},
  style: {off: [], manual: ['theme','accent'], auto: ['fallback','accent']},
};
const defaults = {place:'off', time:'off', weather:'off', style:'auto'};

function check(condition, message) {
  if (!condition) throw new TypeError(message);
}
function record(value, label) {
  check(value && typeof value === 'object' && !Array.isArray(value), label+' must be an object');
}
function explicitInstant(text) {
  const match = typeof text === 'string' && text.match(/^(\d{4})-(\d\d)-(\d\d)T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/);
  check(match, 'time.at must be an ISO date-time including seconds and Z or an offset');
  const [year,month,day]=match.slice(1,4).map(Number);
  const date = new Date(text);
  check(year>=1000 && month>=1 && month<=12 && day>0 &&
        day<=new Date(Date.UTC(year,month,0)).getUTCDate() && Number.isFinite(date.getTime()), 'Invalid time.at');
  return date;
}
export function validateRequest(request) {
  record(request,'request');
  check(Object.keys(request).every(k=>Object.hasOwn(fields,k)),'Expected only place, time, weather and style');
  const spec={};
  for(const name of Object.keys(fields)) {
    const item = Object.hasOwn(request,name) ? request[name] : {mode:defaults[name]};
    record(item,name);
    check(typeof item.mode==='string' && Object.hasOwn(fields[name],item.mode),'Invalid '+name+'.mode');
    const keys=fields[name][item.mode];
    check(Object.keys(item).every(key=>key==='mode'||keys.includes(key)), 'Unexpected field for '+name+'.'+item.mode);
    spec[name]={...item};
  }
  const {place,time,weather,style}=spec;
  if(place.mode==='manual') check(readLocation(place),'Check place.label, latitude, longitude and IANA time zone');
  if(place.query!==undefined) check(typeof place.query==='string' && place.query.trim().length>=2 && place.query.length<=128,'Invalid city query');
  if(time.scheme!==undefined) check(['light','dark'].includes(time.scheme),'Use a light or dark fixed scheme');
  if(time.mode==='manual') explicitInstant(time.at);
  if(time.timeZone!==undefined){
    check(typeof time.timeZone==='string' && time.timeZone.trim(),'Expected a time zone');
    try { new Intl.DateTimeFormat('en',{timeZone:time.timeZone}); }
    catch { throw new TypeError('Invalid time.timeZone'); }
  }
  if(weather.mode==='manual') check(Number.isInteger(weather.code) && weatherTheme(weather.code),'Unsupported weather.code');
  if(style.mode==='manual') check(themes.includes(style.theme),'Select original, summer, snow, clear or evergreen');
  if(style.fallback!==undefined) check(themes.includes(style.fallback),'Invalid style.fallback');
  if(style.accent!==undefined) check(typeof style.accent==='string' && /^#[0-9a-fA-F]{6}$/.test(style.accent),'Expected a six-digit hex accent');
  return spec;
}

function clockOnly(time, date) {
  // With no city, preserve a manual ISO string's own wall clock. Automatic
  // clock-only calls use the specified zone or UTC, never the server's zone.
  if(time.mode==='manual' && time.timeZone===undefined){
    const minute=Number(time.at.slice(11,13))*60+Number(time.at.slice(14,16));
    return {minute, date:time.at.slice(0,10), localTime:timeOf(minute)};
  }
  const civil=civilAt(date,time.timeZone??'UTC');
  const day=[civil.year,civil.month,civil.day].map(n=>String(n).padStart(2,'0')).join('-');
  return {minute:Math.floor(civil.minute), date:day, localTime:timeOf(civil.minute)};
}

// Providers are injected by the host, never supplied by the model as URLs.
// One call = one snapshot. There is no polling, tracking or persistent state.
export async function resolveWindow(request={}, providers={}) {
  return (await resolveScene(request, providers)).result;
}

// The browser needs the same unrounded light used to select the colors.
// The public JSON result stays independent of the canvas renderer.
export async function resolveScene(request={}, providers={}) {
  const {place,time,weather,style}=validateRequest(request);
  const decisions={place:'off',time:'off',weather:'off',style:'off'};
  const warnings=[];
  const result={theme:null,scheme:null,tokens:{},light:null,context:{},decisions,warnings};
  const skip=(field,option,reason)=>{ if(option.mode!=='off') decisions[field]=reason; };
  if(style.mode==='off'){
    skip('place',place,'unused');skip('time',time,'unused');skip('weather',weather,'unused');
    return {result,light:null};
  }
  const needsWeather=style.mode==='auto' && weather.mode==='auto';
  const needsPlace=time.mode!=='off'||needsWeather;
  let city=null, date=null;
  if(!needsPlace) skip('place',place,'unused');
  else if(place.mode==='manual'){
    city=readLocation(place);
    decisions.place='manual';
  } else if(place.mode==='auto'){
    try {
      const value=await providers.locate?.({query:place.query});
      city=readLocation(value);
    } catch { /* Provider errors can contain personal data. */ }
    decisions.place=city?'provider':'unavailable';
    if(!city) warnings.push('place_unavailable');
  }
  if(city)result.context.place=city;

  if(time.mode==='manual') date=explicitInstant(time.at);
  if(time.mode==='auto'){
    try {
      if(place.mode==='auto' && !city && !time.timeZone)throw new Error('No clock zone');
      const sample=providers.now ? await providers.now() : new Date();
      date=sample instanceof Date ? new Date(sample.getTime()) : explicitInstant(sample);
      if(!Number.isFinite(date.getTime()))date=null;
    } catch { date=null; }
    if(!date){warnings.push('time_unavailable');decisions.time='unavailable';}
  }
  let code=null;
  if(style.mode==='manual') skip('weather',weather,'overridden');
  else if(weather.mode==='manual'){
    code=weather.code; decisions.weather='manual';
  } else if(needsWeather){
    if(city){
      try {
        const candidate=await providers.weather?.({
          place:{...city}, at:date?.toISOString()??null, timeMode:time.mode
        });
        if(Number.isInteger(candidate) && weatherTheme(candidate))code=candidate;
      } catch { /* Use the requested fallback without exposing a provider error. */ }
    }
    decisions.weather=code!==null?'provider':'unavailable';
    if(code===null)warnings.push(city?'weather_unavailable':'weather_needs_place');
  }
  if(code!==null)result.context.weatherCode=code;
  const theme=style.mode==='manual'?style.theme:weatherTheme(code)??style.fallback??'original';
  result.theme=theme;
  decisions.style=style.mode==='manual'?'manual':code!==null?'weather':'fallback';
  let light;
  if(!date){
    result.scheme=time.scheme??'light';
    light=applyScene(sceneAt(result.scheme==='light'?720:0),{id:theme});
    result.tokens=colorsFor(light,style.accent);
  } else if(city){
    const sample=themeAt({theme,place:city,date,accent:style.accent,weatherCode:code});
    result.theme=sample.theme;
    light=sample.light;
    result.scheme=sample.scheme;
    result.tokens=sample.colors;
    result.context.daylight=sample.daylight;
    decisions.time=time.mode==='manual'?'manual_solar':'clock_solar';
  } else {
    const local=clockOnly(time,date);
    light=applyScene(sceneAt(local.minute),{id:theme});
    result.scheme=light.lightInk?'dark':'light';
    result.tokens=colorsFor(light,style.accent);
    result.context.clock={date:local.date,localTime:local.localTime};
    decisions.time=time.mode==='manual'?'manual_clock':'clock';
  }
  if(style.accent && result.tokens['--yw-accent']!==style.accent.toLowerCase())warnings.push('accent_adjusted');
  result.light={
    color:'#'+light.sun.map(n=>Math.round(n).toString(16).padStart(2,'0')).join(''),
    strength:light.strength,softness:light.softness
  };
  return {result,light};
}
