import test from 'node:test';
import assert from 'node:assert/strict';
import {contrast} from '../src/palette.mjs';
import {colorsFor,themes} from '../src/theme.mjs';
import {sceneAt} from '../src/light.mjs';
import {civilAt,sunOn} from '../src/clock.mjs';
import {applyScene} from '../src/atmosphere.mjs';

// Approximate city centers give a mix of latitudes, seasons and time zones.
// The test evaluates the actual opaque sRGB output, after rounding to hex.
const locations=[
  ['Asia/Shanghai',39.90,116.40], ['Europe/Amsterdam',52.37,4.90],
  ['America/Los_Angeles',47.61,-122.33], ['Australia/Sydney',-33.87,151.21],
  ['Europe/Oslo',69.65,18.96], ['America/Guayaquil',-0.18,-78.47],
  ['Asia/Kathmandu',27.72,85.32], ['America/Anchorage',71.29,-156.79],
  ['America/Argentina/Ushuaia',-54.8,-68.3], ['Pacific/Honolulu',21.30,-157.86],
  ['Pacific/Apia',-13.80,-171.75], ['Atlantic/Reykjavik',64.15,-21.94]
];
const rgb=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16));

test('12 locations × 4 dates × 1,440 local minutes × 5 palettes on solid surfaces', t=>{
  const tested=new Set();
  let minimum=Infinity, reading=Infinity, count=0;
  for(const [zone,latitude,longitude] of locations)for(const month of [3,6,9,12]){
    const offset=civilAt(new Date(Date.UTC(2026,month-1,21,12)),zone).offset;
    const day=sunOn({year:2026,month,day:21,offset},{latitude,longitude});
    for(let minute=0;minute<1440;minute++){
      const base=sceneAt(minute,day);
      for(const id of themes){
        const colors=colorsFor(applyScene(base,{id}));
        count++;
        const key=Object.values(colors).join('/');
        if(tested.has(key))continue;
        tested.add(key);
        const pick=name=>rgb(colors['--yw-'+name]);
        for(const back of ['bg','surface','field'])for(const front of ['reading','text','strong','accent','danger']){
          const ratio=contrast(pick(back),pick(front));
          minimum=Math.min(minimum,ratio);
          if(front==='reading')reading=Math.min(reading,ratio);
          assert.ok(ratio>=4.5,[zone,month,minute,id,back,front,ratio].join(' '));
        }
        const button=contrast(pick('accent'),pick('on-accent'));
        minimum=Math.min(minimum,button);
        assert.ok(button>=4.5);
      }
    }
  }
  t.diagnostic(JSON.stringify({count,minimum,reading}));
  assert.equal(count,345600);
});
