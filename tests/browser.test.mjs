import test from 'node:test';
import assert from 'node:assert/strict';
import {mount} from '../src/browser.mjs';

// The owner is hidden so these deterministic tests don't schedule real clocks.
function fixture(){
  const listeners=new Set(), styles=new Map([
    ['background-color',['#112233','important']],
    ['--yw-bg',['#abcdef','']],
  ]);
  const element={
    style:{
      getPropertyValue:key=>styles.get(key)?.[0]??'',
      getPropertyPriority:key=>styles.get(key)?.[1]??'',
      setProperty:(key,value,priority='')=>styles.set(key,[value,priority]),
      removeProperty:key=>styles.delete(key)
    },
    ownerDocument:{
      hidden:true, addEventListener:(event,fn)=>listeners.add(fn),
      removeEventListener:(event,fn)=>listeners.delete(fn)
    }
  };
  return {element,listeners,styles};
}

test('a fixed instant in Beijing, reader clock and a fixed dark scheme need no services',async()=>{
  const {element,styles,listeners}=fixture();
  const original=new Map(styles);
  const page=mount(element,{place:'北京',theme:'snow',time:'2026-12-18T12:11:00+08:00'});
  const first=await page.ready;
  assert.equal(first.context.daylight.localTime,'12:11');
  assert.equal(first.theme,'snow');
  assert.equal(first.scheme,'light');
  assert.equal(styles.get('--yw-bg')[0],'#d8e3ec');
  const byClock=await page.set({place:'local',time:'auto',timeZone:'Asia/Kathmandu'});
  assert.equal(byClock.decisions.time,'clock');
  assert.equal(byClock.context.place,undefined);
  const fixed=await page.set({time:'dark',theme:'clear'});
  assert.equal(fixed.scheme,'dark');
  assert.equal(fixed.context.clock,undefined);
  await page.set({theme:'off'});
  assert.deepEqual(styles,original);
  await page.set({theme:'snow',tokensOnly:true});
  assert.equal(styles.size,11);
  assert.deepEqual(styles.get('background-color'),['#112233','important']);
  page.stop();
  assert.deepEqual(styles,original);
  assert.equal(listeners.size,0);
});

test('a bad option cannot replace a working mount, and a new one cleans up after itself',async()=>{
  const {element,styles,listeners}=fixture();
  const original=new Map(styles);
  const page=mount(element,{theme:'evergreen'});
  await page.ready;
  const painted=new Map(styles);
  assert.throws(()=>mount(element,{theme:'invalid'}));
  await assert.rejects(page.set({timeZone:'Invalid/Timezone'}));
  assert.deepEqual(styles,painted);
  const replacement=mount(element,{theme:'clear'});
  await replacement.ready;
  assert.equal(listeners.size,1);
  await assert.rejects(page.set({theme:'snow'}),/stopped/);
  replacement.stop();
  assert.deepEqual(styles,original);
});

test('a late weather answer cannot undo a manual selection or restore a stopped page',async()=>{
  for(const stop of [true,false]){
    const {element,styles}=fixture();
    const original=new Map(styles);
    let ready,finish;
    const pending=new Promise(r=>{ready=r});
    const page=mount(element,{place:'Seattle',weather:()=>new Promise(r=>{finish=r;ready()})});
    await pending;
    if(stop)page.stop();
    else await page.set({theme:'snow'});
    finish(0);
    await page.ready;
    if(stop)assert.deepEqual(styles,original);
    else assert.equal(page.current.theme,'snow');
    page.stop();
  }
});

test('the weather cache is scoped to place and explicit time, refresh and off are respected',async()=>{
  let calls=0;
  const {element}=fixture();
  const page=mount(element,{place:'Sydney',weather:()=>{calls++;return 61;}});
  const first=await page.ready;
  assert.equal(first.theme,'evergreen');
  await page.set({accent:'#324256'});
  assert.equal(calls,1);
  await page.set({time:'2026-12-18T12:00:00Z'});
  assert.equal(calls,2);
  await page.set({place:'Seattle'});
  assert.equal(calls,3);
  await page.refresh();
  assert.equal(calls,4);
  await page.set({theme:'clear'});
  await page.set({weather:'off',theme:'auto'});
  assert.equal(calls,4);
  page.stop();
});

test('a manually selected instant never asks the built-in adapter about current weather',async()=>{
  const {element}=fixture();
  const page=mount(element,{place:'Seattle',time:'2026-12-18T17:00:00-08:00',weather:'open-meteo',fallback:'clear'});
  const sample=await page.ready;
  assert.equal(sample.theme,'clear');
  assert.deepEqual(sample.warnings,['weather_unavailable']);
  page.stop();
});

test('overlapping partial updates retain the city and latest theme',async()=>{
  const {element}=fixture();
  const page=mount(element);
  await page.ready;
  await Promise.all([page.set({place:'Sydney'}),page.set({theme:'evergreen'})]);
  assert.equal(page.current.context.place.label,'Sydney');
  assert.equal(page.current.theme,'evergreen');
  page.stop();
});

test('no place, time or zone gives the original, static daytime palette',async()=>{
  const {element}=fixture();
  const page=mount(element);
  const first=await page.ready;
  assert.equal(first.theme,'original');
  assert.equal(first.decisions.time,'off');
  assert.equal(first.tokens['--yw-bg'],'#cfd1cc');
  assert.equal(first.light.color,'#fbfaf2');
  const second=await page.set({place:'Beijing',theme:'summer'});
  assert.equal(second.decisions.time,'clock_solar');
  assert.equal(second.context.place.label,'Beijing');
  await assert.rejects(page.set({light:'on'}));
  page.stop();
});
