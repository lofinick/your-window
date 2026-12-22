import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolveWindow} from '../api/resolve.mjs';
import {openMeteo} from '../api/providers.mjs';
import {themeAt, fixedTheme} from '../src/theme.mjs';
import {findCities, currentWeatherCode} from '../src/open-meteo.mjs';
import {weatherTheme} from '../src/weather.mjs';

const json = async name => JSON.parse(await readFile(new URL('../'+name,import.meta.url),'utf8'));
const input=await json('examples/request.json');
const expected=await json('examples/response.json');
const {mode,...seattle}=input.place;
const {at}=input.time;
const auto={mode:'auto'};
const automatic={time:auto,place:auto,weather:auto,style:auto};

test('the documented Seattle request reproduces the complete output',async()=>{
  assert.deepEqual(await resolveWindow(input),expected);
  assert.equal(expected.tokens['--yw-bg'],'#2f4045');
  assert.equal(expected.tokens['--yw-reading'],'#f6f7f7');
  assert.equal(expected.context.daylight.sunset,'16:19');
  assert.equal(Object.keys(expected.tokens).length,10);
});

test('a bare request is deterministic, requires no sources and defaults to light',async()=>{
  let calls=0;
  const trap=()=>{calls++};
  const result=await resolveWindow({},{now:trap,locate:trap,weather:trap});
  assert.equal(calls,0);
  assert.deepEqual(result.tokens,fixedTheme('original'));
  assert.deepEqual(result.context,{});
  assert.deepEqual(result.warnings,[]);
  const night=await resolveWindow({time:{mode:'off',scheme:'dark'},style:{mode:'manual',theme:'clear'}});
  assert.deepEqual(night.tokens,fixedTheme('clear','dark'));
});

test('explicitly switching styling off also skips all providers',async()=>{
  let calls=0;
  const trap=()=>{calls++};
  const r=await resolveWindow({...automatic,style:{mode:'off'}},{locate:trap,weather:trap,now:trap});
  assert.equal(calls,0);
  assert.deepEqual(r.tokens,{});
  assert.equal(r.theme,null);
});

test('a fixed style overrides weather without disabling solar time',async()=>{
  let calls=0;
  const r=await resolveWindow({...input,style:{mode:'manual',theme:'snow'},weather:auto},{weather:()=>calls++});
  assert.equal(calls,0);
  assert.equal(r.decisions.weather,'overridden');
  assert.equal(r.context.daylight.localTime,'17:00');
  assert.equal(r.tokens['--yw-bg'],'#4b586a');
});

test('one host call per source; code zero means clear, not a missing value',async()=>{
  const seen=[];
  const result=await resolveWindow(automatic,{
    locate(){seen.push('place');return seattle},
    now(){seen.push('time');return new Date(at)},
    weather({place,at:instant,timeMode}){
      seen.push('weather');
      assert.deepEqual(place,seattle);
      assert.equal(instant,'2026-12-19T01:00:00.000Z');
      assert.equal(timeMode,'auto');
      return 0;
    }
  });
  assert.deepEqual(seen,['place','time','weather']);
  assert.equal(result.theme,'clear');
  assert.equal(result.context.weatherCode,0);
  assert.equal(result.context.daylight.sunset,'16:19');
  assert.deepEqual(result.warnings,[]);
});

test('missing providers never guess a location, weather or an exact sunrise',async()=>{
  let calls=0;
  const r=await resolveWindow({...automatic,time:input.time},{
    locate:()=>null,weather:()=>{calls++;return 3}
  });
  assert.equal(calls,0);
  assert.equal(r.context.daylight,undefined);
  assert.deepEqual(r.context.clock,{date:'2026-12-18',localTime:'17:00'});
  assert.deepEqual(r.warnings,['place_unavailable','weather_needs_place']);
  assert.equal(r.theme,'original');
});

test('bad automatic responses select a known fallback without exposing service details',async()=>{
  const r=await resolveWindow({...automatic,place:input.place,style:{mode:'auto',fallback:'clear'}},{
    now:()=>new Date(NaN),weather:()=>{throw new Error('example internal provider detail')}
  });
  assert.deepEqual(r.warnings,['time_unavailable','weather_unavailable']);
  assert.equal(r.tokens['--yw-bg'],'#d5cabb');
  assert.ok(!JSON.stringify(r).includes('internal provider'));
});

test('time alone uses the stated offset or the supplied clock zone',async()=>{
  const a=await resolveWindow({time:{mode:'manual',at:'2026-12-18T00:15:00+11:00'}});
  const b=await resolveWindow({time:{mode:'auto',timeZone:'Australia/Sydney'}},{now:()=>new Date('2026-12-17T13:15:00Z')});
  assert.deepEqual(a.context.clock,b.context.clock);
  assert.equal(b.context.clock.localTime,'00:15');
  assert.equal(a.scheme,'dark');
});

test('the custom accent warning is machine readable',async()=>{
  const r=await resolveWindow({style:{mode:'manual',theme:'snow',accent:'#d8e3ec'}});
  assert.deepEqual(r.warnings,['accent_adjusted']);
  assert.notEqual(r.tokens['--yw-accent'],'#d8e3ec');
});

test('manual mistakes fail before any external request',async()=>{
  let calls=0;
  for(const bad of [
    {place:{...input.place,latitude:100}}, {place:{...input.place,timeZone:'Invalid/Zone'}},
    {time:{mode:'manual',at:'2026-02-30T12:00:00Z'}}, {time:{mode:'manual',at:'2026-12-18T10:00:00'}},
    {weather:{mode:'manual',code:87}}, {weather:{mode:'manual',code:false}},
    {style:{mode:'off',theme:'snow'}}, {time:{mode:'auto',at}}, {place:{mode:'manual',label:'only a name'}},
    {city:'Sydney'}, {style:null}, {time:{mode:'off',scheme:'invisible'}}, {weather:{mode:'auto',url:'unused'}}
  ]) await assert.rejects(resolveWindow({...automatic,...bad},{locate:()=>calls++,weather:()=>calls++}));
  assert.equal(calls,0);
});

test('all codes in the schema resolve, and malformed attributes are ignored',async()=>{
  const schema=await json('api/request.schema.json');
  for(const code of schema.properties.weather.oneOf[1].properties.code.enum) {
    assert.ok(weatherTheme(code));
    assert.equal(weatherTheme(String(code)),weatherTheme(code));
  }
  for(const code of [false,'',null,777,'61.0',{},'0x00',undefined])assert.equal(weatherTheme(code),null);
  assert.equal(weatherTheme(73),'snow');
  assert.equal(weatherTheme(97),'evergreen');
});

test('three cities at five local in December match the README',()=>{
  for(const [label,latitude,longitude,timeZone,zone,rise,set,minutes,background] of [
    ['Seattle',47.61,-122.33,'America/Los_Angeles','-08:00','07:53','16:19',506,'#4b586a'],
    ['Beijing',39.90,116.40,'Asia/Shanghai','+08:00','07:30','16:51',561,'#b3c0d0'],
    ['Sydney',-33.87,151.21,'Australia/Sydney','+11:00','05:40','20:04',864,'#c9d5e2']
  ]){
    const r=themeAt({theme:'snow',place:{label,latitude,longitude,timeZone},date:new Date('2026-12-18T17:00:00'+zone)});
    assert.deepEqual([r.daylight.sunrise,r.daylight.sunset,r.daylight.daylightMinutes,r.colors['--yw-bg']],[rise,set,minutes,background]);
  }
});

test('daylight reports the event offset when Seattle enters daylight saving time',()=>{
  const times=['2026-03-08T00:30:00-08:00','2026-03-08T14:00:00-07:00'];
  const [a,b]=times.map(t=>themeAt({date:new Date(t),place:seattle}).daylight);
  assert.equal(a.sunrise,b.sunrise);
  assert.equal(a.sunset,b.sunset);
  assert.equal(a.solarNoon,b.solarNoon);
  assert.notEqual(a.isDay,b.isDay);
});

test('polar day and night do not fabricate sunrise or sunset',()=>{
  const place={label:'Tromsø',latitude:69.65,longitude:18.96,timeZone:'Europe/Oslo'};
  for(const [month,tag,minutes] of [['06','day',1440],['12','night',0]]){
    const d=themeAt({date:new Date('2026-'+month+'-21T11:00:00Z'),place}).daylight;
    assert.deepEqual([d.sunrise,d.sunset,d.polar,d.daylightMinutes],[null,null,tag,minutes]);
  }
});

test('optional adapters send only the needed parameters; multiple city matches require a choice',async()=>{
  const place={name:'Seattle',latitude:47.61,longitude:-122.33,timezone:'America/Los_Angeles'};
  const urls=[];
  const fetchImpl=async(url,options)=>{
    urls.push(url);assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');
    const data=url.hostname.startsWith('geocoding-')?{results:[place,place]}:{current:{weather_code:0}};
    return new Response(JSON.stringify(data));
  };
  const candidates=await findCities('Seattle',{fetchImpl});
  assert.equal(candidates.length,2);
  assert.equal(await openMeteo({fetchImpl}).locate({query:'Seattle'}),null);
  assert.equal(await currentWeatherCode(seattle,{fetchImpl}),0);
  assert.deepEqual([...urls.at(-1).searchParams.keys()],['latitude','longitude','current']);
  assert.equal(await openMeteo({fetchImpl}).weather({place:seattle,timeMode:'manual'}),null);
  assert.equal(urls.length,3);
  await assert.rejects(currentWeatherCode(seattle,{fetchImpl:async()=>new Response('',{status:503})}),/503/);
});

test('the stdin CLI matches the function and handles broken JSON without a stack dump',()=>{
  const cli=fileURLToPath(new URL('../api/cli.mjs',import.meta.url));
  const run=body=>spawnSync(process.execPath,[cli],{encoding:'utf8',input:body});
  const good=run(JSON.stringify(input));
  assert.equal(good.status,0);
  assert.deepEqual(JSON.parse(good.stdout),expected);
  const bad=run('{');
  assert.equal(bad.status,2);
  assert.equal(bad.stdout,'');
  assert.equal(JSON.parse(bad.stderr).error,'invalid_request');
})

test('the same instant in a selected city is independent of the viewer’s clock zone',async()=>{
  const when='2026-12-18T09:00:00Z';
  const place={mode:'manual',label:'Beijing',latitude:39.9,longitude:116.4,timeZone:'Asia/Shanghai'};
  const read=timeZone=>resolveWindow({place,time:{mode:'auto',timeZone},style:{mode:'manual',theme:'snow'}},{now:()=>new Date(when)});
  const states=await Promise.all(['Europe/Lisbon','America/Los_Angeles','Asia/Tokyo'].map(read));
  for(const sample of states)assert.deepEqual(sample,states[0]);
  assert.equal(states[0].context.daylight.localTime,'17:00');
  assert.equal(states[0].tokens['--yw-bg'],'#b3c0d0');
  const t=await resolveWindow({time:{mode:'manual',timeZone:'Asia/Tokyo',at:when}});
  assert.deepEqual(t.context.clock,{date:'2026-12-18',localTime:'18:00'});
});

test('long clear days select Summer by daylight duration, in either hemisphere',async()=>{
  const cities=[
    ['Seattle',47.61,-122.33,'America/Los_Angeles','summer','clear'],
    ['Sydney',-33.87,151.21,'Australia/Sydney','clear','summer']
  ];
  for(const [label,latitude,longitude,timeZone,june,december] of cities){
    const place={mode:'manual',label,latitude,longitude,timeZone};
    for(const [month,expected] of [['06',june],['12',december]]){
      const time={mode:'manual',at:'2026-'+month+'-21T09:00:00Z'};
      const weather={mode:'manual',code:0};
      const sample=await resolveWindow({place,weather,time});
      assert.equal(sample.theme,expected);
      assert.equal(sample.decisions.style,'weather');
      assert.equal(sample.light.softness,expected==='summer'?.18:.23);
      assert.equal(sample.context.daylight.daylightMinutes>=840,expected==='summer');
      const locked=await resolveWindow({place,weather,time,style:{mode:'manual',theme:'original'}});
      assert.equal(locked.theme,'original');
      assert.equal(locked.decisions.weather,'overridden');
    }
  }
  assert.equal(weatherTheme(0,839),'clear');
  assert.equal(weatherTheme(0,840),'summer');
  assert.equal(weatherTheme(61,900),'evergreen');
  assert.equal(weatherTheme(71,900),'snow');
});

test('a missing saved location cannot silently turn into a visitor’s local day',async()=>{
  const sample=await resolveWindow(automatic,{locate:()=>null});
  assert.equal(sample.theme,'original');
  assert.equal(sample.decisions.place,'unavailable');
  assert.equal(sample.decisions.time,'unavailable');
  assert.equal(sample.context.daylight,undefined);
  assert.equal(sample.context.clock,undefined);
  assert.deepEqual(sample.tokens,fixedTheme('original','light'));
});
