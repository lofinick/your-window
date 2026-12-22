import { glassCast, inkChannel } from './light.mjs';

const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const toCSS=c=>'rgb('+c.join(', ')+')';
const luminance=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  .reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
export const contrast=(a,b)=>{
  const l=luminance(a),r=luminance(b);
  return (Math.max(l,r)+.05)/(Math.min(l,r)+.05);
};
const black=[0,0,0],white=[255,255,255];

// Keep secondary text quieter when possible. At dawn/dusk it may need the full ink.
function readable(candidate, ink, surfaces, minimum) {
  const accepts=c=>surfaces.every(bg=>contrast(c,bg)>=minimum);
  if(accepts(candidate))return candidate;
  let low=0,high=1;
  for(let i=0;i<11;i++){
    const t=(low+high)/2;
    if(accepts(mix(candidate,ink,t)))high=t;else low=t;
  }
  return mix(candidate,ink,high);
}

export function windowPalette(light) {
  const wall=light.wall.map(Math.round),k=inkChannel(light),ink=[k,k,k],dark=light.lightInk;
  const raised=(amount)=>{
    const lit=mix(wall,white,amount);
    return dark && contrast(ink,lit)<6 ? mix(wall,black,amount) : lit;
  };
  const panel=raised(dark?.085:.21),field=raised(dark?.12:.30);
  const surfaces=[wall,panel,field];
  const muted=readable(mix(wall,ink,.64),ink,surfaces,4.65);
  const copy=readable(mix(wall,ink,.85),ink,surfaces,7);
  const link=readable(mix(ink,dark?[220,185,218]:[111,76,107],.64),ink,surfaces,5.2);
  const danger=readable(dark?[252,184,174]:[117,44,50],ink,surfaces,4.6);
  const cast=glassCast(light);
  return {
    '--cast-x':cast.x.toFixed(2)+'px','--cast-y':cast.y.toFixed(2)+'px',
    '--window-wall':toCSS(wall), '--window-ink':toCSS(ink), '--window-copy':toCSS(copy),
    '--window-muted':toCSS(muted), '--window-link':toCSS(link), '--window-error':toCSS(danger),
    '--window-rule':toCSS(mix(wall,ink,dark?.22:.19)), '--window-panel':toCSS(panel),
    '--window-field':toCSS(field),
    '--window-twilight':light.twilight.toFixed(3),
  };
}
