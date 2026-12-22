import {writeFile, readFile} from 'node:fs/promises';
import {themes,fixedTheme} from './src/theme.mjs';

function rule(theme,mode,scheme) {
  const target = '[data-window="'+theme+'"]'+(mode ? '[data-window-mode="'+mode+'"]':'');
  const properties = Object.entries(fixedTheme(theme,scheme))
    .map(([name,color]) => '  '+name+': '+color+';');
  return [':where('+target+') {','  color-scheme: '+scheme+';',...properties,'}'].join('\n');
}

const license=(await readFile(new URL('./LICENSE',import.meta.url),'utf8')).trim();
const blocks = [
  '/*!\n'+license+'\n*/',
  '/* Your Window · Regenerate with node build-css.mjs. Use data-window on the root or on one section. */',
  ...themes.map(id => rule(id,null,'light')),
  ...themes.map(id => rule(id,'dark','dark')),
  '@media (prefers-color-scheme: dark) {\n' +
    themes.map(id => rule(id,'system','dark').replace(/^/gm,'  ')).join('\n\n') + '\n}',
  ':where('+themes.map(id=>'[data-window="'+id+'"]').join(', ')+') {\n' +
    '  background-color: var(--yw-bg);\n  color: var(--yw-text);\n}',
];
const out = new URL('themes.css',import.meta.url);
const css = blocks.join('\n\n')+'\n';
if(process.argv.includes('--check')) {
  if(css!==await readFile(out,'utf8')) throw Error('Regenerate themes.css with node build-css.mjs');
} else await writeFile(out,css);
