import { mount, install } from './browser.mjs';
import { resolveWindow } from '../api/resolve.mjs';
import { findCities } from './open-meteo.mjs';

const script=document.currentScript;
if(script && typeof window!=='undefined'){
  window.YourWindow={mount, resolve:resolveWindow, findCities};
  if(!script.hasAttribute('data-manual')){
    const start=()=>{window.YourWindow.page=install(script);};
    if(document.body||script.dataset.target && document.querySelector(script.dataset.target))start();
    else document.addEventListener('DOMContentLoaded',start,{once:true});
  }
}
