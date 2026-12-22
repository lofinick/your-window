import {wallPainter} from './wall.mjs';

// Keep the light separate from page content. It is a projection on a wall,
// not a physical prediction of the view or the orientation of a real room.
export function createWindowLight(element) {
  const doc=element.ownerDocument, view=doc.defaultView;
  if(!view || !doc.createElement || !element.prepend)return null;
  const canvas=doc.createElement('canvas');
  const copy=element.querySelector('[data-window-copy]')??element;
  const page=element===doc.body || element===doc.documentElement;
  const originals=new Map();
  let draw,resize,light,stopped=false;
  try { draw=wallPainter(canvas,copy,true); } catch { return null; }
  if(!draw)return null;
  const media=view.matchMedia?.('(forced-colors: active), print');
  const set=(key,value)=>{
    const s=element.style;
    originals.set(key,[s.getPropertyValue(key),s.getPropertyPriority(key)]);
    s.setProperty(key,value);
  };
  const styles=view.getComputedStyle(element);
  if(!page && styles.position==='static')set('position','relative');
  if(styles.isolation!=='isolate')set('isolation','isolate');
  canvas.setAttribute('aria-hidden','true');
  canvas.setAttribute('data-yw-light','');
  canvas.style.cssText=[
    'position:absolute','left:0','top:0','display:block','z-index:-1',
    'width:100%',page?'height:100vh':'height:100%','max-height:880px',
    'pointer-events:none','user-select:none','contain:paint',
    'mask-image:linear-gradient(black 56%,transparent 100%)',
    '-webkit-mask-image:linear-gradient(black 56%,transparent 100%)'
  ].join(';');
  if(page && view.CSS?.supports('height','100svh'))canvas.style.height='100svh';
  element.prepend(canvas);
  function stop(){
    if(stopped)return;
    stopped=true;
    resize?.disconnect();
    view.removeEventListener('resize',redraw);
    media?.removeEventListener?.('change',redraw);
    canvas.remove();
    for(const [key,[value,priority]] of originals){
      if(value)element.style.setProperty(key,value,priority);
      else element.style.removeProperty(key);
    }
  }
  function redraw(){
    if(!light || stopped)return;
    canvas.style.visibility=media?.matches?'hidden':'visible';
    if(doc.hidden || media?.matches)return;
    // Same opacity and twilight mask as the reading surface on the homepage.
    canvas.style.opacity=light.lightInk?'0.51':'0.78';
    try { draw(light,light); } catch { stop(); }
  }
  if(view.ResizeObserver){
    resize=new view.ResizeObserver(redraw);
    resize.observe(canvas);
    if(copy!==element)resize.observe(copy);
  } else view.addEventListener('resize',redraw);
  media?.addEventListener?.('change',redraw);
  return {paint(scene){light=scene;redraw();},stop};
}
