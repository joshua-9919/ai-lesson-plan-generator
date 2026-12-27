import {env,pipeline} from '@huggingface/transformers';
import {createSHA256} from 'hash-wasm';
const model='HuggingFaceTB/SmolLM2-1.7B-Instruct';
const revision='31b70e2e869a7173562077fd711b654946d38674';
const length=1411969607;
const digest='467b7b8f62d99f184d3628d24b8d65c151e331695f6e9ea997616c4e279e9a51';
env.allowLocalModels=false;
env.backends.onnx.wasm.wasmPaths=new URL('./',self.location.href).href;
env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;
const nativeFetch=self.fetch.bind(self);
env.useBrowserCache=false;
const send=(stage,done,total)=>self.postMessage({stage,done,total});
self.fetch=async (input,opts)=>{
 const url=String(input?.url??input);
 if(!url.endsWith('model_q4.onnx'))return nativeFetch(input,opts);
 if(!url.includes(revision))throw Error('revision');
 let cache;
 try{cache=await caches.open('lesson-weights-v1')}catch{}
 const cached=await cache?.match(url).catch(()=>null);
 const response=cached??await nativeFetch(input,{...opts,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok||!response.body)throw Error('download');
 const hash=await createSHA256();hash.init();
 let bytes=0,last=0;
 const body=response.body.pipeThrough(new TransformStream({
  transform(chunk,c){
   bytes+=chunk.length;if(bytes>length)throw Error('length');
   hash.update(chunk);c.enqueue(chunk);
   if(bytes-last>2000000){send(cached?'cache':'download',bytes,length);last=bytes}
  },async flush(){
   if(bytes!==length||hash.digest()!==digest){await cache?.delete(url);throw Error('integrity')}
   send('loading',length,length);
  }
 }));
 const verified=new Response(body,{headers:{'Content-Length':String(length),'Content-Type':'application/octet-stream'}});
 if(!cached&&cache)cache.put(url,verified.clone()).catch(()=>{});
 return verified;
};
let writer;
async function load(device){return pipeline('text-generation',model,{device,dtype:'q4',revision,session_options:{graphOptimizationLevel:"disabled",enableCpuMemArena:false,enableMemPattern:false,extra:{session:{disable_prepacking:"1"}}}})}
async function compose({context,requests}){
 send('writing',0,requests.length);
 const messages=[{role:'system',content:'Write three short sentences for an elementary math teacher, one per line. Use words only, no numbers, equations, or headings. Each sentence should be under fifteen words.'},{role:'user',content:context+'\n'+requests.join('\n')}];
 const result=await writer(messages,{max_new_tokens:95,do_sample:false,return_full_text:false,repetition_penalty:1.09});
 const value=result[0].generated_text;
 const text=(typeof value==='string'?value:value.at(-1).content).replace(/[*#`]/g,'').replace(/^\s*(?:[-•]|\d+[.)])\s*/gm,'').trim();
 const notes=[...new Set((text.match(/[^.!?]+[.!?]/g)||[]).map(s=>s.replace(/\s+/g,' ').trim()).filter(s=>s.length>=14&&!/[=\d<>]|https?:/i.test(s)))].slice(0,requests.length);
 if(notes.length!==requests.length)throw Error('review');
 self.postMessage({notes});
}
self.onmessage=async({data})=>{
 let ready=false;
 try{
  if(!writer){
   if(await navigator.gpu?.requestAdapter().catch(()=>null)){
    try{writer=await load('webgpu')}catch{writer=null}
   }
   writer??=await load('wasm');
  }
  ready=true;await compose(data);
 }catch{self.postMessage({error:ready?'compose':'load'})}
};
