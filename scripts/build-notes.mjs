import {build} from 'esbuild';
import {copyFileSync,mkdirSync} from 'node:fs';
mkdirSync('dist/notes',{recursive:true});
for(const ext of ['wasm','mjs']){
  const name='ort-wasm-simd-threaded.jsep.'+ext;
  copyFileSync('node_modules/onnxruntime-web/dist/'+name,'dist/notes/'+name);
}
await build({entryPoints:['lib/notes-worker.mjs'],bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,outfile:'dist/notes/writer.mjs'});
