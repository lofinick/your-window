import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixedTheme, themeAt, themes, colorsFor} from '../src/theme.mjs';
import {sceneAt} from '../src/light.mjs';
import {applyScene} from '../src/atmosphere.mjs';
import {sunOn} from '../src/clock.mjs';
import {contrast} from '../src/palette.mjs';
import {followDay} from '../src/follow-day.mjs';

const rgb = s => s.slice(1).match(/../g).map(n=>parseInt(n,16));
const check = colors => {
  const c = Object.fromEntries(Object.entries(colors).map(([name,v])=>[name.slice(5),rgb(v)]));
  for (const bg of ['bg','field','surface']) {
    for (const fg of ['text','reading','strong','danger','accent']) {
      assert.ok(contrast(c[fg],c[bg])>=4.5,fg+' / '+bg+' '+JSON.stringify(c));
    }
  }
  assert.ok(contrast(c.accent,c['on-accent'])>=4.5);
};

test('homepage background and intro pairs, at noon and at night',()=>{
  const samples = {
    original: [['#cfd1cc','#565756'],['#181a1e','#a7a8aa']],
    summer: [['#d8e2b8','#5b5f50'],['#19383a','#b7c0c0']],
    snow: [['#d8e3ec','#5b5f62'],['#293649','#bdc1c6']],
    clear:[['#d5cabb','#57544f'],['#231f22','#abaaab']],
    evergreen: [['#a6b9bd','#414647'],['#15272a','#a6adae']],
  };
  assert.deepEqual(Object.keys(samples),themes);
  for(const id of themes) for(const [i,mode] of ['light','dark'].entries()){
    const colors = fixedTheme(id,mode);
    const date = new Date('2026-12-18T'+['12:11','21:00'][i]+':00+08:00');
    assert.deepEqual(themeAt({theme:id,date}).colors, colors);
    assert.deepEqual([colors['--yw-bg'],colors['--yw-text']],samples[id][i]);
    check(colors);
  }
});

test('documented hex values agree with all five palettes in both modes',async()=>{
  const doc = await readFile(new URL('../docs/colors.md',import.meta.url),'utf8');
  const rows = doc.split('\n').filter(line=>line.startsWith('|') && line.includes('--yw-'));
  assert.equal(rows.length,20);
  for(const [i,row] of rows.entries()){
    const key = row.match(/--yw-[a-z-]+/)[0];
    assert.deepEqual(row.match(/#[0-9a-f]{6}/g),themes.map(id=>fixedTheme(id,i<10?'light':'dark')[key]));
  }
});
test('the introduction and long read are different at 17:17',()=>{
  for (const [time,wall,intro,reading,ratio] of [
    ['17:17','#6e7b8d','#08080a','#000000','4.65'],
    ['17:18','#697688','#ffffff','#ffffff','4.62'],
  ]) {
    const {colors:c}=themeAt({theme:'snow',date:new Date('2026-12-18T'+time+':00+08:00')});
    assert.deepEqual([c['--yw-bg'],c['--yw-text'],c['--yw-reading']],[wall,intro,reading]);
    assert.equal(contrast(rgb(wall),rgb(intro)).toFixed(2),ratio);
  }
});
test('text and button pairs hold across solid backgrounds at each minute on two dates',()=>{
  for(const month of [6,12]) {
    const day=sunOn({year:2026,month,day:18,offset:480},{latitude:39.9,longitude:116.4});
    for(let m=0;m<1440;m++){
      const s=sceneAt(m,day);
      for(const id of themes) check(colorsFor(applyScene(s,{id})));
    }
  }
});
test('a custom accent is preserved or adjusted for contrast',()=>{
  assert.equal(fixedTheme('snow','light','#182031')['--yw-accent'],'#182031');
  for(const id of themes) for(const mode of ['light','dark']){
    const base = fixedTheme(id,mode);
    const wrong = base['--yw-bg'];
    const updated = fixedTheme(id,mode,wrong);
    assert.notEqual(updated['--yw-accent'],wrong);
    check(updated);
  }
});
test('location is explicit, invalid options do not silently change the city',()=>{
  const seattle={label:'Seattle',latitude:47.61,longitude:-122.33,timeZone:'America/Los_Angeles'};
  const date = new Date('2026-12-18T12:11:00+08:00');
  assert.equal(themeAt({date}).scheme,'light');
  assert.equal(themeAt({date,place:seattle}).scheme,'dark');
  assert.throws(()=>themeAt({place:{...seattle,latitude:91}}));
  assert.throws(()=>themeAt({date:new Date(NaN)}));
  assert.throws(()=>themeAt({theme:'toString'}));
  assert.throws(()=>fixedTheme('snow','bright'));
  assert.throws(()=>fixedTheme('clear','dark','blue'));
  assert.throws(()=>followDay(null));
});
