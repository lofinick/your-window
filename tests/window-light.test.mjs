import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { civilAt, lightTime, LOOKBACK, PASS_MS, passMinute, readLocation, sunOn } from '../src/clock.mjs';
import { glassCast, projectedWindow, sceneAt, timeOf } from '../src/light.mjs';
import { contrast, windowPalette } from '../src/palette.mjs';

const city=readLocation(JSON.parse(await readFile(new URL('../src/location.json',import.meta.url),'utf8')));
const beijing={label:'北京',timeZone:'Asia/Shanghai',latitude:39.9,longitude:116.4};

test('the palette uses the exact wall and keeps type legible through the two twilight crossovers',()=>{
  const solar=month=>sunOn({year:2026,month,day:21,offset:480},beijing);
  for(const track of [null,solar(6),solar(12)])for(let minute=0;minute<1440;minute++){
    const scene=sceneAt(minute,track),palette=windowPalette(scene);
    const channels=token=>palette['--window-'+token].match(/\d+/g).map(Number);
    assert.deepEqual(channels('wall'),scene.wall.map(Math.round));
    assert.equal(channels('ink')[0]>127,scene.lightInk);
    for(const fg of ['ink','copy','muted','link','error'])for(const bg of ['wall','panel','field']){
      assert.ok(contrast(channels(fg),channels(bg))>=4.5,minute+' '+fg+' on '+bg);
    }
  }
});
test('window light casts a shorter glass shadow at solar noon',()=>{
  const sun=sunOn({year:2026,month:12,day:12,offset:480},beijing);
  const morning=sceneAt(sun.noon-190,sun), noon=sceneAt(sun.noon,sun), night=sceneAt(0,sun);
  const cast=scene=>Object.values(glassCast(scene));
  const [x,y]=cast(morning);
  assert.ok(x>0 && y>0);
  assert.ok(Math.hypot(...cast(morning))>Math.hypot(...cast(noon)));
  assert.ok(Math.hypot(...cast(night))<Math.hypot(...cast(noon)));
  assert.notDeepEqual(cast(morning),cast(sceneAt(sun.noon+190,sun)));
  for (let minute=0;minute<1440;minute+=5) {
    const light=sceneAt(minute,sun);
    const shadow=glassCast(light);
    assert.ok(shadow.x>0 && shadow.y>0,'upper-left sunlight casts down and right');
  }
});
test('city time is portable across devices while device time remains available',()=>{
  assert.ok(city);
  const date=new Date('2026-12-10T01:00:30Z');
  const local=civilAt(date,'America/Los_Angeles'), bj=civilAt(date,beijing.timeZone);
  assert.equal(timeOf(bj.minute),'09:00');assert.equal(bj.minute,540.5);
  assert.equal(timeOf(local.minute),'17:00');assert.equal(local.day,9);
  assert.equal(bj.offset,480);assert.equal(local.offset,-480);
  assert.equal(civilAt(new Date('2026-06-01T00:00:00Z'),'America/Los_Angeles').offset,-420);
});
test('city settings validate time zones and geographic limits',()=>{
  assert.ok(readLocation(beijing));assert.equal(readLocation({}),null);
  assert.equal(readLocation({...beijing,timeZone:'not-a-zone'}),null);
  assert.equal(readLocation({...beijing,latitude:91}),null);
  assert.equal(readLocation({...beijing,longitude:'116'}),null);
});
test('the Beijing winter sun is lower with a shorter day than in summer',()=>{
  const s=month=>sunOn({year:2026,month,day:21,offset:480},beijing);
  const winter=s(12),summer=s(6);
  const elevation=d=>Math.asin(lightTime(d.noon,d).up)*180/Math.PI;
  assert.ok(elevation(winter)>24&&elevation(winter)<30);
  assert.ok(elevation(summer)>70&&elevation(summer)<78);
  assert.ok(winter.halfDay*2/60<10&&summer.halfDay*2/60>14);
  assert.ok(winter.noon-winter.halfDay>7*60&&winter.noon+winter.halfDay<17*60);
  assert.equal(sunOn({year:2026,month:1,day:1,offset:0},null),null);
  for(const lat of [-90,90])for(const m of [0,720,1439]) {
    const polar=sunOn({year:2026,month:6,day:21,offset:0},{...beijing,latitude:lat});
    for(const channel of sceneAt(m,polar).wall)assert.ok(Number.isFinite(channel));
  }
});
test('an arrival plays forward to the selected time without a loop or reset at midnight',()=>{
  assert.equal(LOOKBACK,120);
  assert.equal(PASS_MS,10000);
  for(const at of [9*60,1,1439]){
    assert.equal(passMinute(at,0),at-LOOKBACK);
    assert.equal(passMinute(at,PASS_MS),at);
    assert.equal(passMinute(at,PASS_MS*2),at);
    const samples=Array.from({length:11},(_,i)=>passMinute(at,i*PASS_MS/10));
    for(let i=1;i<samples.length;i++)assert.ok(samples[i]>samples[i-1]&&samples[i]<=at);
    assert.ok(samples[2]-samples[0]>LOOKBACK*.29 && samples[10]-samples[9]<LOOKBACK*.025);
  }
  assert.equal(timeOf(passMinute(5,0)),'22:05');
});
test('one convex opening stays attached to the picture edge; daylight and night differ',()=>{
  const noon=sceneAt(720),night=sceneAt(0);
  assert.deepEqual(sceneAt(1440),night);
  assert.deepEqual(sceneAt(-1),sceneAt(1439));
  assert.ok(noon.wall.every((v,i)=>v>night.wall[i]+100));assert.equal(noon.lightInk,false);assert.equal(night.lightInk,true);
  for(const [w,h] of [[1280,680],[841,700],[390,650],[320,490]]){
    for(let m=0;m<1440;m+=10){
      const p=projectedWindow(sceneAt(m),w,h);assert.equal(p.length,4);
      assert.ok(p.some(([x,y])=>x>w||y<0),'window is cropped');
      for(let i=0;i<4;i++){
        const [a,b,c]=[0,1,2].map(k=>p[(i+k)%4]);
        assert.ok((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>0);
      }
    }
  }
});

test('the visible corner stays in shot in different seasons and moves within a short visit',()=>{
  for(const [w,h] of [[320,490],[390,650],[841,700],[1280,680]]){
    for(const month of [3,6,9,12]){
      const solar=sunOn({year:2026,month,day:21,offset:480},beijing);
      const corner=m=>projectedWindow(sceneAt(m,solar),w,h)[3];
      for(let m=0;m<1440;m+=20){
        const [x,y]=corner(m);
        assert.ok(x>w*.1&&x<w*.91&&y>h*.22&&y<h*.98);
      }
      const [a,b]=[0,2500].map(ms=>corner(passMinute(540,ms)));
      assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>4);
    }
  }
});

test('Beijing light follows sunrise, sunset and the end of twilight across seasons',()=>{
  const winter=sunOn({year:2026,month:12,day:12,offset:480},beijing);
  const summer=sunOn({year:2026,month:6,day:21,offset:480},beijing);
  assert.ok(Math.abs(winter.noon-winter.halfDay-(7*60+26))<2);
  assert.ok(Math.abs(winter.noon+winter.halfDay-(16*60+49))<2);
  for(const sun of [winter,summer]){
    const minutesAtDepth=degrees=>Math.acos((Math.sin(-degrees*Math.PI/180)-sun.low)/sun.high)*720/Math.PI;
    for(const side of [-1,1]){
      const horizon=sceneAt(sun.noon+side*sun.halfDay,sun);
      const civil=sceneAt(sun.noon+side*minutesAtDepth(6),sun);
      const nautical=sceneAt(sun.noon+side*minutesAtDepth(12),sun);
      assert.equal(horizon.lightInk,false);
      assert.equal(civil.lightInk,true);
      assert.ok(civil.wall.every((v,i)=>v<horizon.wall[i] && v>nautical.wall[i]));
      assert.ok(nautical.wall.every(v=>v<50));
    }
  }
  assert.equal(sceneAt(17*60+20,winter).lightInk,true);
  assert.equal(sceneAt(18*60,winter).lightInk,true);
  assert.equal(sceneAt(18*60,summer).lightInk,false);
});
