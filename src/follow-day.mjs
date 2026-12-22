import {themeAt, themes, beijing} from './theme.mjs';

const active = new WeakMap();

// A theme is opt-in on a single element. The CSS continues to work without JS.
// Switch data-window-mode back to light, dark or system at any time.
export function followDay(element, {place=beijing, accent}={}) {
  if (!element?.style || !element?.ownerDocument) throw new TypeError('Choose a DOM element');
  // Validate before touching any existing theme or starting an observer.
  themeAt({place,accent});
  active.get(element)?.();
  const doc = element.ownerDocument;
  const original = new Map();
  let timer;
  function apply(name, value) {
    const s=element.style;
    if (!original.has(name)) original.set(name,[s.getPropertyValue(name),s.getPropertyPriority(name)]);
    s.setProperty(name,value);
  }
  function restore() {
    for (const [name,[value,priority]] of original) {
      if (value) element.style.setProperty(name,value,priority);
      else element.style.removeProperty(name);
    }
    original.clear();
  }
  function update() {
    clearTimeout(timer);
    const theme = element.getAttribute('data-window');
    if (!themes.includes(theme) || element.getAttribute('data-window-mode')!=='solar') {
      restore();
      return;
    }
    if (doc.hidden) return;
    const weatherCode = element.getAttribute('data-window-weather');
    const sample = themeAt({theme,place,accent,weatherCode});
    for (const [name,color] of Object.entries(sample.colors)) apply(name,color);
    apply('color-scheme',sample.scheme);
    timer = setTimeout(update,60020 - Date.now()%60000);
  }
  const observer = new MutationObserver(update);
  observer.observe(element,{attributes:true,attributeFilter:['data-window','data-window-mode','data-window-weather']});
  doc.addEventListener('visibilitychange',update);
  function stop() {
    if (active.get(element)!==stop) return;
    observer.disconnect();
    doc.removeEventListener('visibilitychange',update);
    clearTimeout(timer);
    restore();
    active.delete(element);
  }
  active.set(element,stop);
  update();
  return stop;
}
