import { resolveScene, validateRequest } from '../api/resolve.mjs';
import { createWindowLight } from './window.mjs';
import { openMeteo } from '../api/providers.mjs';

const cities = [
  ['Beijing', '北京', 39.90, 116.40, 'Asia/Shanghai'],
  ['Seattle', '西雅图', 47.61, -122.33, 'America/Los_Angeles'],
  ['Sydney', '悉尼', -33.87, 151.21, 'Australia/Sydney'],
];
const attached = new WeakMap();

function namedPlace(name) {
  const key=name.trim().toLowerCase();
  const found=cities.find(([en, local])=>en.toLowerCase()===key || local===key);
  if(!found) throw new TypeError('Unknown preset. Use a place with label, latitude, longitude and timeZone, or a location provider.');
  const [label,,latitude,longitude,timeZone]=found;
  return {label, latitude, longitude, timeZone};
}

function optionsFor(config) {
  const {theme='auto',time='auto',place='off',weather='off',accent,fallback='original',light=true}=config;
  if(typeof light!=='boolean')throw new TypeError('light must be true or false');
  // A visitor's zone is only used when the site explicitly asks for it.
  const local=place==='local'||time==='local';
  const clockZone=config.timeZone ?? (local ? Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC' : null);
  const zone=clockZone===null?{}:{timeZone:clockZone};
  const anchored=clockZone!==null || (place!=='off' && place!==null);
  const spec={};
  if(theme==='off')spec.style={mode:'off'};
  else if(theme==='auto')spec.style={mode:'auto',fallback};
  else spec.style={mode:'manual',theme};
  if(accent!==undefined && theme!=='off')spec.style.accent=accent;
  if(time==='auto'||time==='local')spec.time=anchored?{mode:'auto',...zone}:{mode:'off'};
  else if(['off','light','dark'].includes(time))spec.time={mode:'off',scheme:time==='dark'?'dark':'light'};
  else spec.time={mode:'manual',at:time,...zone};
  if(place==='local'||place==='off'||place===null)spec.place={mode:'off'};
  else if(typeof place==='function')spec.place={mode:'auto'};
  else {
    const city=typeof place==='string'?namedPlace(place):place;
    const {label,latitude,longitude,timeZone}=city;
    spec.place={mode:'manual',label,latitude,longitude,timeZone};
  }
  if(weather==='off'||weather===null)spec.weather={mode:'off'};
  else if(typeof weather==='function'||weather==='open-meteo')spec.weather={mode:'auto'};
  else spec.weather={mode:'manual',code:weather};
  return validateRequest(spec);
}

function cached(provider) {
  if(!provider)return undefined;
  let promise,expires=0,key;
  return input=>{
    const nextKey=JSON.stringify([input.place,input.query,input.timeMode==='manual'?input.at:null]);
    if(!promise||key!==nextKey||Date.now()>=expires){
      key=nextKey;
      expires=Date.now()+30*60*1000;
      promise=Promise.resolve().then(()=>provider(input));
    }
    return promise;
  };
}

function sources(config) {
  return {
    locate:cached(typeof config.place==='function'?config.place:null),
    weather:cached(config.weather==='open-meteo'?openMeteo().weather:
      typeof config.weather==='function'?config.weather:null),
  };
}

export function mount(element, options={}) {
  if(!element?.style || !element.ownerDocument)throw new TypeError('Choose a DOM element');
  const doc=element.ownerDocument;
  let config={...options}, spec=optionsFor(config), providers=sources(config);
  attached.get(element)?.stop();
  let timer,version=0,closed=false,last,projection;
  const saved=new Map();
  function write(name,value) {
    const s=element.style;
    if(!saved.has(name))saved.set(name,[s.getPropertyValue(name),s.getPropertyPriority(name)]);
    s.setProperty(name,value);
  }
  function removeLight(){
    projection?.stop();
    projection=null;
  }
  function restore() {
    removeLight();
    for(const [name,[value,priority]] of saved) {
      if(value)element.style.setProperty(name,value,priority);
      else element.style.removeProperty(name);
    }
    saved.clear();
  }
  function paint({result:sample,light}) {
    if(sample.theme===null){restore();return;}
    for(const [key,value] of Object.entries(sample.tokens))write(key,value);
    if(!config.tokensOnly){
      write('color-scheme',sample.scheme);
      write('background-color','var(--yw-bg)');
      write('color','var(--yw-reading)');
    }
    if(config.tokensOnly || config.light===false)removeLight();
    else {
      projection??=createWindowLight(element);
      projection?.paint(light);
    }
  }
  async function update() {
    clearTimeout(timer);
    const id=++version;
    if(closed)return last;
    // Paint before any network response, without substituting a visitor location.
    if(!last && (spec.place.mode==='auto'||spec.weather.mode==='auto')){
      const initial=await resolveScene({...spec,weather:{mode:'off'}});
      if(closed||version!==id)return last;
      paint(initial);
    }
    const scene=await resolveScene(spec,providers);
    if(closed||version!==id)return last;
    const sample=scene.result;
    last=sample;
    paint(scene);
    const autoWeather=spec.weather.mode==='auto' && !!sample.context.place &&
      !(config.weather==='open-meteo' && spec.time.mode==='manual') && spec.style.mode==='auto';
    const timed=spec.time.mode==='auto'||autoWeather||
      (spec.place.mode==='auto' && sample.decisions.place!=='unused');
    if(!doc.hidden && sample.theme && timed) {
      timer=setTimeout(tick,60020-Date.now()%60000);
    }
    return last;
  }
  function tick(){
    if(doc.hidden){clearTimeout(timer);return;}
    update().catch(error=>console.warn('Your Window:',error.message));
  }
  const controller={
    get current(){return last;},
    async set(patch){
      if(closed)throw Error('Your Window has stopped');
      const next={...config,...patch};
      const nextSpec=optionsFor(next);
      if(!!config.tokensOnly!==!!next.tokensOnly)restore();
      if(config.place!==next.place || config.weather!==next.weather)providers=sources(next);
      config=next;spec=nextSpec;
      return update();
    },
    refresh(){
      providers=sources(config);
      return update();
    },
    stop(){
      if(closed)return;
      closed=true;version++;clearTimeout(timer);
      doc.removeEventListener('visibilitychange',tick);
      attached.delete(element);
      restore();
    }
  };
  attached.set(element,controller);
  doc.addEventListener('visibilitychange',tick);
  controller.ready=update();
  return controller;
}

export function install(script) {
  const {target,place,theme,time,weather,accent,fallback,latitude,longitude,zone,tokensOnly,light}=script.dataset;
  const config={place,theme,time,weather,accent,fallback,tokensOnly:tokensOnly!==undefined};
  if(light!==undefined){
    if(!['on','off'].includes(light))throw new TypeError('Use data-light="on" or "off"');
    config.light=light==='on';
  }
  if(latitude!==undefined || longitude!==undefined){
    if(!latitude?.trim()||!longitude?.trim()||!zone||!place) throw new TypeError('Set data-place, data-latitude, data-longitude and data-zone together');
    config.place={label:place,latitude:Number(latitude),longitude:Number(longitude),timeZone:zone};
  } else if(zone!==undefined){
    if(place && !['local','off'].includes(place))throw new TypeError('Use a preset alone, or give latitude and longitude with a named place');
    config.timeZone=zone;
  }
  if(/^(?:0|[1-9]\d?)$/.test(weather))config.weather=Number(weather);
  const root=target?document.querySelector(target):document.body;
  const instance=mount(root,config);
  instance.ready.catch(error=>console.warn('Your Window:',error.message));
  return instance;
}
