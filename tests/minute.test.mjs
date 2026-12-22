import test from 'node:test';
import assert from 'node:assert/strict';
import {sunOn} from '../src/clock.mjs';
import {sceneAt} from '../src/light.mjs';
import {applyScene, scenes} from '../src/atmosphere.mjs';
import {contrast,windowPalette} from '../src/palette.mjs';

const day = month => sunOn({year:2026,month,day:18,offset:480},{latitude:39.9,longitude:116.4});
const rgb = value => value.match(/[0-9]+/g).map(Number);
test('one minute at dusk changes the text, while the simulated wall darkens', () => {
  for(const [m,wall,ink,ratio] of [[1037,[110,123,141],0,'4.88'],[1038,[105,118,136],255,'4.62']]){
    const p = windowPalette(applyScene(sceneAt(m,day(12)), {id:'snow'}));
    assert.deepEqual(rgb(p['--window-wall']),wall);
    assert.deepEqual(rgb(p['--window-copy']),[ink,ink,ink]);
    assert.equal(contrast([ink,ink,ink],wall).toFixed(2),ratio);
    assert.ok(contrast([40,40,40],wall) < 4.5);
  }
});
test('each demo preset has one evening crossover, shifted later in summer', () => {
  for(const preset of scenes){
    const crossovers = [12,6].map(month => {
      const sun=day(month), flips=[];
      let lightInk=false;
      for(let m=Math.ceil(sun.noon);m<1440;m++){
        const s=applyScene(sceneAt(m,sun),preset);
        if(s.lightInk !== lightInk) flips.push(m);
        lightInk=s.lightInk;
      }
      assert.equal(flips.length,1);
      return flips[0];
    });
    assert.ok(crossovers[1]>crossovers[0]);
    if(preset.id==='snow') assert.deepEqual(crossovers,[1038,1214]);
  }
});
