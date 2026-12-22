import {execFileSync} from 'node:child_process';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root=new URL('./',import.meta.url);
const license=(await readFile(new URL('LICENSE',root),'utf8')).trim();
const asset=new URL('dist/your-window.js',root);
const js=execFileSync('esbuild',[
  'src/standalone.mjs','--bundle','--format=iife','--target=es2022','--minify'
],{cwd:fileURLToPath(root),encoding:'utf8'});
const contents='/*!\n'+license+'\n*/\n'+js;
if(process.argv.includes('--check')){
  if(contents!==await readFile(asset,'utf8'))throw Error('Regenerate dist/your-window.js with node build-web.mjs');
}else{
  await mkdir(new URL('dist/',root),{recursive:true});
  await writeFile(asset,contents);
}
