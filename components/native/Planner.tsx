'use client';
import {useEffect,useRef,useState} from 'react';
import {ToolFrame,Fields,Field,PrimaryAction} from '@/components/Layout';
import {packControls as fields,plannerText as t} from '@/lib/ui-strings';
import {type Settings,type Pack,example,subExample,assemble,verify} from '@/lib/math-pack';
import {Editor} from './Editor';

type Draft={settings:Settings;pack?:Pack;last?:Pack;previous?:Pack;sample?:boolean};
const initial:Draft={settings:{...subExample,mode:'lesson',group:'class'}};
const key='math-work-v1';
const day=()=>new Date().toDateString();
function quota(){try{const v=JSON.parse(localStorage.getItem('math-day')||'null');if(v?.date===day())return Number(v.count)||0}catch{}return 0}
function label(s:Settings,id:keyof Settings){const field=fields.find(f=>f.id===id);return field&&'options' in field?field.options.find(o=>o.value===s[id])?.label:s[id]}
export function Planner(){
 const [draft,set]=useState<Draft>(initial),[saved,save]=useState<Draft>(),[loaded,ready]=useState(false),[storage,storageOk]=useState(true);
 const {settings:s,pack}=draft;
 const worker=useRef<Worker|null>(null), count=useRef(0),date=useRef('');
 const [state,status]=useState<'idle'|'working'|'success'|'error'>('idle');
 const [error,fail]=useState<keyof typeof t.errors>(),[open,expand]=useState(false);
 const [stage,progress]=useState<{stage:keyof typeof t.stages;value:number}>({stage:'start',value:0});
 const busy=state==='working';
 const valid=/^\d+$/.test(s.minutes)&&Number(s.minutes)>=15&&Number(s.minutes)<=120;
 useEffect(()=>{
  let d=initial;
  try{const cache=JSON.parse(localStorage.getItem(key)||'null');if(cache?.draft?.settings){d=cache.draft;save(cache.saved)}}catch{storageOk(false)}
  const template=new URLSearchParams(location.search).get('template');
  if(template==='sub'||template==='lesson'){
   save(d);d={settings:template==='sub'?subExample:example,sample:true};history.replaceState(null,'','/#tool');
  }
  set(d);ready(true);
  return ()=>worker.current?.terminate();
 },[]);
 useEffect(()=>{if(loaded)try{localStorage.setItem(key,JSON.stringify({draft,saved}));storageOk(true)}catch{storageOk(false)}},[loaded,draft,saved]);
 function stop(reason:keyof typeof t.errors){worker.current?.terminate();worker.current=null;fail(reason);status('error')}
 function select(settings:Settings,sample=false){
  if(busy)return;
  if(sample&&!draft.sample)save(draft);
  set({...draft,settings,sample});status('idle');fail(undefined);
 }
 function change(p:Pack){set({...draft,pack:p,previous:pack,last:verify(p).valid?p:draft.last})}
 function run(){
  if(busy)return;
  if(!valid){stop('minutes');document.getElementById('minutes')?.focus();return}
  if(date.current!==day()){date.current=day();count.current=0}
  if(Math.max(count.current,quota())>=3&&!draft.sample){stop('limit');return}
  fail(undefined);status('working');progress({stage:'start',value:0});
  try{
   const w=worker.current??new Worker('/notes/writer.mjs',{type:'module'});worker.current=w;
   w.onerror=()=>stop('load');w.onmessageerror=()=>stop('compose');
   w.onmessage=({data})=>{
    if(data.error){stop(data.error==='load'?'load':'compose');return}
    if(!data.notes){const phase=data.stage;progress({stage:phase,value:phase==='writing'?65+data.done*10:phase==='loading'?60:Math.round(data.done/data.total*55)||0});return}
    try{
     const next=assemble(s,data.notes,!!draft.sample);
     if(!verify(next).valid)throw Error('invalid');
     if(!draft.sample){count.current=Math.max(quota(),count.current)+1;try{localStorage.setItem('math-day',JSON.stringify({date:day(),count:count.current}))}catch{storageOk(false)}}
     change(next);status('success');
     requestAnimationFrame(()=>document.getElementById('pack-result')?.scrollIntoView({block:'nearest'}));
    }catch{stop('compose')}
   };
   w.postMessage({context:`Grade ${s.grade}, ${label(s,'topic')}, ${s.minutes} minutes. ${label(s,'mode')}, ${label(s,'level')}, ${label(s,'group')}, ${label(s,'materials')}.`,requests:t.requests});
  }catch{stop('load')}
 }
 function control(f:typeof fields[number]){
  const id=f.id;
  const common={id,name:id,'data-tool-input':id,disabled:busy,value:s[id],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>select({...s,[id]:e.target.value})};
  return <Field key={id} htmlFor={id} label={f.label}>{f.kind==='number'?<><input type="number" min={15} max={120} inputMode="numeric" {...common} aria-invalid={!valid}/>{error==='minutes'&&<span role="alert">{t.errors.minutes}</span>}</>:<select {...common}>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}</Field>;
 }
 return <div data-capability="math-pack" data-operation="generate" data-state={state} data-shipsite-sample={draft.sample||undefined} data-error={error} data-tool="math-pack"><ToolFrame id="tool" label={t.title} state={state} error={error} input={<>
  <div className="settings ss-stack">
   <div className="ss-cluster" role="radiogroup" aria-label={fields[0].label}>{fields[0].options.map(o=><label className="mode" key={o.value}><input type="radio" data-tool-input="mode" name="mode" value={o.value} checked={s.mode===o.value} disabled={busy} onChange={()=>select({...s,mode:o.value,group:o.value==='sub'?'solo':'class'})}/>{o.label}</label>)}</div>
   <Fields columns={3}>{fields.slice(1,4).map(control)}</Fields>
   <div className="ss-repel"><button className="quiet" aria-controls="lesson-options" aria-expanded={open} onClick={()=>expand(!open)}>{open?t.less:t.more}</button><button className="quiet" data-shipsite-sample="" disabled={busy} onClick={()=>select(s.mode==='sub'?subExample:example,true)}>{t.try}</button></div>
   <div id="lesson-options" hidden={!open}><Fields columns={3}>{fields.slice(4).map(control)}</Fields></div>
   {saved&&<button className="quiet" disabled={busy} onClick={()=>{set(saved);save(undefined);status('idle');fail(undefined)}}>{t.return}</button>}
  </div>
  <PrimaryAction className="start" data-tool-run="" aria-disabled={!valid||busy} onClick={run}>{busy?t.working:!valid?t.missing:t.generate}</PrimaryAction>
  {busy?<div className="work"><h2>{t.stages[stage.stage]}</h2><progress aria-label={t.working} max={100} value={stage.value}/><button className="quiet" onClick={()=>stop('cancel')}>{t.stop}</button></div>:<small>{t.hint}</small>}
  {error&&error!=='minutes'&&<p role="alert">{t.errors[error]}</p>}
  {!storage&&<p role="alert">{t.errors.storage}</p>}
 </>} />
 {pack&&<div id="pack-result" data-state={state} data-shipsite-sample={pack.sample?'':undefined}><Editor pack={pack} change={change} busy={busy} sample={pack.sample} undo={draft.previous} restore={draft.last}/></div>}
 </div>
}
