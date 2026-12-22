// A data graphic for the README. Colors come from the same API as a website.
import { writeFile, readFile } from 'node:fs/promises';
import { themeAt } from '../src/theme.mjs';
const start = Date.parse('2026-12-18T00:00:00+08:00');
const sample = (theme, minute) => themeAt({theme, date: new Date(start + minute * 60000)}).colors;
const names = [['original','Original'], ['summer','Summer'], ['snow','After Snow'], ['clear','Winter Sun'], ['evergreen','Evergreen']];
const ticks = [0,3,6,9,12,15,18,21,24];
const x = hour => 176 + hour*36;
const labels = ticks.map(h => `<text x="${x(h)}" y="30" text-anchor="middle">${String(h).padStart(2,'0')}:00</text>`);
const defs=[],rows=[];
for(const [idx,[id,name]] of names.entries()) {
  const y = 50+idx*78;
  const stops = [];
  for(let i=0;i<=1440;i+=10) {
    stops.push(`<stop offset="${Number((i/14.4).toFixed(3))}%" stop-color="${sample(id,i%1440)['--yw-bg']}"/>`);
  }
  defs.push(`<linearGradient id="${id}">${stops.join('')}</linearGradient>`);
  rows.push(`<text x="14" y="${y+39}" fill="#1f2328" font-size="20" font-weight="600">${name}</text>`);
  rows.push(`<rect x="176" y="${y}" width="864" height="64" rx="6" fill="url(#${id})"/>`);
  for(const h of [1.5,4.5,7.5,10.5,13.5,16.5,19.5,22.5]){
    rows.push(`<text text-anchor="middle" x="${x(h)}" y="${y+40}" fill="${sample(id,h*60)['--yw-reading']}" font-size="24">Aa</text>`);
  }
}
const image=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="446" viewBox="0 0 1080 446" role="img">
<title>Five palettes in Beijing, December 18, 2026</title>
<desc>At ten-minute intervals the site background shifts from night through sunrise, noon and sunset. The reading color flips between dark and pale ink.</desc>
<defs>${defs.join('\n')}</defs>
<rect width="1080" height="446" rx="8" fill="#fff"/>
<g font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif" font-size="17" fill="#59636e">
${labels.join('\n')}
${rows.join('\n')}
</g></svg>
`;
const out=new URL('../images/day.svg',import.meta.url);
if(process.argv.includes('--check')){
  if(await readFile(out,'utf8')!==image)throw new Error('Rebuild the day chart');
}else await writeFile(out,image);
