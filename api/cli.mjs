import {resolveWindow} from './resolve.mjs';
import {openMeteo} from './providers.mjs';

try {
  const flags=process.argv.slice(2);
  if(flags.length>1 || (flags.length && flags[0]!=='--open-meteo')) {
    throw new TypeError('Usage: node api/cli.mjs [--open-meteo] < request.json');
  }
  process.stdin.setEncoding('utf8');
  let input='';
  for await (const part of process.stdin) {
    input+=part;
    if(input.length>32768) throw new TypeError('Request too large');
  }
  const spec=JSON.parse(input);
  const output=await resolveWindow(spec, flags.length ? openMeteo() : {});
  console.log(JSON.stringify(output,null,2));
} catch(error) {
  const detail=error instanceof SyntaxError?'Invalid JSON':error.message;
  console.error(JSON.stringify({error:'invalid_request',detail}));
  process.exitCode=2;
}
