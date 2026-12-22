import { lightTime } from './clock.mjs';

const keys = [
  [0, '#181a1e', '#63656d'], [3.5, '#18191d', '#54565d'],
  [5, '#48434a', '#b39b99'], [6.5, '#a39b98', '#f3d4be'],
  [8.5, '#c5c6c1', '#fbf3e8'], [12, '#cfd1cc', '#fbfaf2'],
  [15, '#c9c9c3', '#fff8ec'], [17.25, '#b8ada6', '#f7dcc5'],
  [18.5, '#998985', '#e6b9a2'], [19.75, '#514c52', '#b29b99'],
  [21.25, '#26272d', '#747079'], [24, '#181a1e', '#63656d']
];
const clamp = x => Math.max(0, Math.min(1, x));
const soft = x => { x = clamp(x); return x*x*(3-2*x); };
const ease = (a, b, x) => soft((x-a)/(b-a));
const mix = (a, b, t) => a + (b-a)*t;
const linear = n => { n /= 255; return n < .04045 ? n/12.92 : ((n+.055)/1.055)**2.4; };
const gamma = n => 255*(n < .0031308 ? n*12.92 : 1.055*n**(1/2.4)-.055);
const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
const linearKeys = keys.map(([t,a,b]) => [t,rgb(a).map(linear),rgb(b).map(linear)]);
export const timeOf = minute => {
  const m = ((Math.floor(minute)%1440)+1440)%1440;
  return [Math.floor(m/60),m%60].map(v=>String(v).padStart(2,'0')).join(':');
};

/** @param {number} minute @param {import('./clock.mjs').SolarDay | null} [solar] */
export function sceneAt(minute, solar = null) {
  const { hour, angle, up } = lightTime(minute, solar);
  const end = linearKeys.findIndex(k => k[0] > hour), a = linearKeys[end-1], b = linearKeys[end];
  const f = soft((hour-a[0])/(b[0]-a[0]));
  const [wall, sun] = [1,2].map(k => a[k].map((v,i) => gamma(mix(v,b[k][i],f))));
  const day = ease(-.16,.22,up);
  const az = .69*Math.sin(angle+.04) + .084*Math.sin(2*angle-.16);
  const altitude = .19 + .81*Math.max(0,up) + .10*(1+Math.cos(angle+.26)) + .065*Math.sin(2*angle+.2);
  const l = wall.map(linear).reduce((n,v,i) => n+v*[.2126,.7152,.0722][i],0);
  return {hour,wall,sun,day,az,altitude,lightInk:l < .1791, twilight:ease(.025,.14,l)*(1-ease(.22,.35,l)),
    label:hour<4.75?'深夜':hour<7?'晨光':hour<10?'上午':hour<14?'正午':
      hour<17?'午后':hour<19.5?'傍晚':hour<21.5?'入夜':'夜间'};
}

export function inkChannel(light) {
  return Math.round(light.lightInk ? 248+7*light.twilight : 21*(1-light.twilight));
}

const roll=.247, cs=Math.cos(roll), sn=Math.sin(roll), yaw=.24, pitch=.14;
function windowRay(scene) {
  const slope = .60 * scene.altitude;
  const vertical = slope <= .39 ? slope : .39 + .20 * (1 - Math.exp(-((slope - .39) / .20)));
  return [1.25 + .47 * scene.az, .65 + vertical];
}

function cameraVector(x, y) {
  const cameraX = x*Math.cos(yaw), z = x*Math.sin(yaw);
  const cameraY = y*Math.cos(pitch)-z*Math.sin(pitch);
  return [cs*cameraX-sn*cameraY, sn*cameraX+cs*cameraY, z*Math.cos(pitch)+y*Math.sin(pitch)];
}

// Parallel sunlight entering from the upper left projects both the opening
// and the relief of the controls. The bright patch is on the receiving wall.
export function glassCast(scene) {
  const [rayX, rayY] = windowRay(scene);
  const [dx, dy] = cameraVector(rayX, rayY);
  const length = 1.3 + scene.day * 3.1 / (.55 + scene.altitude);
  const scale = length / Math.hypot(dx, dy);
  return { x: dx * scale, y: dy * scale };
}

// A single opening is on an oblique side wall. Cast its four corners onto z=0,
// then view that receiving plane through one fixed perspective camera.
export function projectedWindow(scene, width, height, jitterX=0, jitterY=0, page=false) {
  const unit = Math.min(height*.94, width*.75);
  const compact = clamp((1.5-width/height)/.9);
  // Pull the window in from the edge on reading pages. The old hero left
  // most of the wall empty to make room for a very large wordmark.
  const originX = width*(page ? mix(.59,.61,compact) : mix(.753,.84,compact));
  const originY = height*mix(.267,.34,compact);
  const [rayX,rayY]=windowRay(scene);
  const dx=rayX+jitterX, dy=rayY+jitterY;
  return [[0,0],[1,0],[1,1],[0,1]].map(([u,v]) => {
    const depth=1.06-.76*u;
    // Fixed corners of the upstream opening, before the ray meets the wall.
    const x=-1.625+2.37*u+depth*dx;
    const y=-1.969+.494*u+1.48*v+depth*dy;
    const [cx,cy,cz]=cameraVector(x,y);
    const zoom=3.7/(3.7+cz);
    return [originX+unit*zoom*cx, originY+unit*zoom*cy];
  });
}
