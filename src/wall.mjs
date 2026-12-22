import { projectedWindow } from './light.mjs';

const tint=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const color=(rgb,alpha=1)=>'rgba('+rgb.map(Math.round).join(',')+','+alpha+')';
const scale=(rgb,k)=>rgb.map(v=>v*k);
const buffer=()=>document.createElement('canvas');
// The fraction of a circular source visible at a straight opaque edge.
const stops=[-1,-.8,-.55,-.28,0,.28,.55,.8,1].map(x=>[
  x, .5+(Math.asin(x)+x*Math.sqrt(1-x*x))/Math.PI
]);
const tau=2*Math.PI;
function edgeGradient(ctx,a,b,wa,wb){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const tx=(b[0]-a[0])/length,ty=(b[1]-a[1])/length,nx=-ty,ny=tx;
  const slope=(wb-wa)/length;
  const white=opacity=>'rgba(255,255,255,'+opacity+')';
  if(Math.abs(wa-wb)<.12*Math.max(wa,wb)||!ctx.createConicGradient){
    const w=(wa+wb)*.5;
    const g=ctx.createLinearGradient(a[0]-nx*w,a[1]-ny*w,a[0]+nx*w,a[1]+ny*w);
    for(const [x,value] of stops)g.addColorStop((x+1)/2,white(value));
    return g;
  }
  // The two silhouette limits meet beyond the jamb. An angular gradient
  // about that point gives a continuous penumbra of varying width.
  const cx=a[0]-tx*wa/slope,cy=a[1]-ty*wa/slope,spread=Math.atan(Math.abs(slope));
  const g=ctx.createConicGradient(Math.atan2(ty,tx)-spread,cx,cy);
  for(const [x,value] of stops)g.addColorStop(Math.max(0,(spread+Math.atan(Math.abs(slope)*x))/tau),white(value));
  for(const [x,value] of stops)g.addColorStop(.5+(spread+Math.atan(Math.abs(slope)*x))/tau,white(1-value));
  g.addColorStop(1,white(0));
  return g;
}

function wallGrain(ctx) {
  const tile=buffer(); tile.width=tile.height=128;
  const paper=tile.getContext('2d'), pixels=paper.createImageData(128,128);
  let seed=47;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=seed>>>24;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;
    pixels.data[i+3]=255;
  }
  paper.putImageData(pixels,0,0);
  return ctx.createPattern(tile,'repeat');
}

// Project a narrow, feathered shadow between two edges of the opening.
// This stays within the existing light mask, including at the outer corners.
function sash(ctx, a, b, width, softness, strength) {
  const length = Math.hypot(b[0]-a[0], b[1]-a[1]);
  const radius = width/2 + softness;
  const x = (a[1]-b[1])*radius/length, y = (b[0]-a[0])*radius/length;
  const band = ctx.createLinearGradient(a[0]-x, a[1]-y, a[0]+x, a[1]+y);
  // A small light source shows a dark core, sky light leaves a softer bar.
  const core = Math.max(0, width/2-softness)/radius;
  for (const [stop, opacity] of stops.slice(0, 5)) {
    const position = Math.abs(stop) * (1-core) + core;
    const alpha = strength * opacity * 2;
    band.addColorStop((1-position)/2, 'rgba(0,0,0,'+alpha+')');
    band.addColorStop((1+position)/2, 'rgba(0,0,0,'+alpha+')');
  }
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** @param {HTMLCanvasElement} canvas @param {Element} copy */
export function wallPainter(canvas, copy, page=false) {
  // On reading pages only the light is painted. The wall is the body
  // background, all the way through the last paragraph.
  const ctx=canvas.getContext('2d',{alpha:page});
  if(!ctx)return null;
  const penumbra=buffer(), mask=penumbra.getContext('2d');
  const surface=page ? null : buffer(), ambient=surface?.getContext('2d',{alpha:false});
  const grade=buffer(), shade=grade.getContext('2d');
  const grain=ambient && wallGrain(ambient);
  let cached='';
  return (pose,light)=>{
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const density=Math.min(devicePixelRatio||1,1.35,1300/rect.width,830/rect.height);
    const w=Math.max(2,Math.round(rect.width*density)), h=Math.max(2,Math.round(rect.height*density));
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=grade.width=w; canvas.height=grade.height=h;
      if(surface){surface.width=w; surface.height=h;}
      penumbra.width=Math.ceil(w*.56); penumbra.height=Math.ceil(h*.56);
      cached='';
    }
    const key=light.wall.map(Math.round).join(',')+'/'+light.sun.map(Math.round).join(',');
    if(cached!==key){
      cached=key;
      if(ambient){
        const field=ambient.createLinearGradient(0,h*.75,w,h*.1);
        field.addColorStop(0,color(scale(light.wall,.925))); field.addColorStop(.46,color(scale(light.wall,.97)));
        field.addColorStop(1,color(tint(light.wall,light.sun,.095)));
        ambient.fillStyle=field; ambient.fillRect(0,0,w,h);
        const fill=ambient.createRadialGradient(w*.83,h*.19,0,w*.83,h*.19,Math.max(w*.60,h*.86));
        fill.addColorStop(0,color(light.sun,.10)); fill.addColorStop(.60,color(light.sun,.034));fill.addColorStop(1,color(light.sun,0));
        ambient.fillStyle=fill;ambient.fillRect(0,0,w,h);
        ambient.globalCompositeOperation='soft-light';ambient.globalAlpha=.036;
        ambient.fillStyle=grain;ambient.fillRect(0,0,w,h);
        ambient.globalCompositeOperation='source-over';ambient.globalAlpha=1;
      }
      // Hold a little diffuse wall light behind the copy at the narrow dusk
      // luminance crossover. This fades continuously and disappears by day/night.
      shade.clearRect(0,0,w,h);
      if(light.twilight>.001){
        const boundary=Math.max(.32,Math.min(.88,(copy.getBoundingClientRect().right-rect.left)/rect.width+.012));
        const across=shade.createLinearGradient(0,0,w,0);
        across.addColorStop(0,color(light.wall,light.twilight));across.addColorStop(boundary,color(light.wall,light.twilight));
        across.addColorStop(Math.min(1,boundary+.285),color(light.wall,0));across.addColorStop(1,color(light.wall,0));
        shade.fillStyle=across;shade.fillRect(0,0,w,h);
        const foot=shade.createLinearGradient(0,h*.73,0,h*.91);
        foot.addColorStop(0,color(light.wall,0));foot.addColorStop(1,color(light.wall,light.twilight));
        shade.fillStyle=foot;shade.fillRect(0,0,w,h);
      }
    }
    const mw=penumbra.width, mh=penumbra.height;
    mask.globalCompositeOperation='source-over';
    mask.fillStyle='#fff';mask.fillRect(0,0,mw,mh);
    mask.globalCompositeOperation='destination-in';
    const blur=.35+1.3*(light.softness ?? .5);
    const spread=blur*(.025+(1-light.day)*.095+.015*(1-Math.min(1,pose.altitude)));
    const p=projectedWindow(pose,mw,mh,0,0,page);
    const px=projectedWindow(pose,mw,mh,spread,0,page),py=projectedWindow(pose,mw,mh,0,spread,page);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,a=p[i],b=p[j],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const nx=-(b[1]-a[1])/length,ny=(b[0]-a[0])/length;
      const radius=k=>Math.max(1.15,Math.hypot((px[k][0]-p[k][0])*nx+(px[k][1]-p[k][1])*ny,
        (py[k][0]-p[k][0])*nx+(py[k][1]-p[k][1])*ny));
      mask.fillStyle=edgeGradient(mask,a,b,radius(i),radius(j));
      mask.fillRect(0,0,mw,mh);
    }
    if(page){
      mask.globalCompositeOperation='destination-out';
      const scale=Math.min(mw*.8,mh);
      const soft=scale*blur*(.027+.053*(1-light.day));
      const opacity=.51+.4*light.day;
      sash(mask,tint(p[0],p[1],.34),tint(p[3],p[2],.34),scale*.052,soft,opacity);
      sash(mask,tint(p[0],p[3],.67),tint(p[1],p[2],.67),scale*.036,soft*.88,opacity*.91);
    }
    mask.globalCompositeOperation='source-in';
    const lit=mask.createLinearGradient(mw*.32,mh*.96,mw*.92,-mh*.12);
    lit.addColorStop(0,color(tint(light.wall,light.sun,.45)));
    lit.addColorStop(.50,color(tint(light.wall,light.sun,.70)));
    lit.addColorStop(1,color(tint(light.wall,light.sun,.93)));
    mask.fillStyle=lit;mask.fillRect(0,0,mw,mh);
    mask.globalCompositeOperation='source-over';
    if(surface)ctx.drawImage(surface,0,0);
    else ctx.clearRect(0,0,w,h);
    ctx.globalAlpha=light.strength ?? 1;
    ctx.drawImage(penumbra,0,0,w,h);
    ctx.globalAlpha=1;
    if(light.twilight>.001){
      if(page)ctx.globalCompositeOperation='destination-out';
      ctx.drawImage(grade,0,0);
      ctx.globalCompositeOperation='source-over';
    }
  };
}
