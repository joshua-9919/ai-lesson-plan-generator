'use client';
import {useEffect,useRef,useState} from 'react';
import {ToolFrame,Fields,Field,PrimaryAction} from '@/components/Layout';
import {packControls as fields,plannerText as t} from '@/lib/ui-strings';
import {type Pack,example,subExample,assemble,verify} from '@/lib/math-pack';
import {track} from '@/lib/shipsite-events';
import {Editor} from './Editor';

type Choices={ [K in typeof fields[number]['id']]:string };
type Draft={settings:Choices;pack?:Pack;last?:Pack;previous?:Pack;editedAt?:number;sample?:boolean};
function initial(sub:boolean):Draft{return {settings:{grade:sub?'4':'5',topic:sub?'multiplication':'fractions',duration:'45',mode:sub?'sub':'daily',level:'on',materials:'Pencil and paper'}}}
function prepared(sub:boolean):Draft{
 const pack=assemble(sub?subExample:example,sub?t.subNotes:t.lessonNotes,true);
 return {...initial(sub),pack,last:pack,sample:true};
}
export function Planner({emergency=false}:{emergency?:boolean}){
 const key='math-work-v2-'+(emergency?'sub':'daily');
 const [draft,set]=useState<Draft>(()=>initial(emergency)),[saved,save]=useState<Draft>(),[loaded,ready]=useState(false),[storage,storageOk]=useState(true);
 const {settings:s,pack}=draft;
 const restored=useRef<Draft|undefined>(undefined);
 const controller=useRef<AbortController|null>(null);
 const [state,status]=useState<'idle'|'working'|'success'|'error'>('idle');
 const [error,fail]=useState<keyof typeof t.errors>();
 const busy=state==='working';
 const valid=/^\d+$/.test(s.duration)&&Number(s.duration)>=15&&Number(s.duration)<=120;
 function reveal(){requestAnimationFrame(()=>document.getElementById('pack-result')?.scrollIntoView({block:'start'}))}
 useEffect(()=>{
  let d=initial(emergency);
  try{const cache=JSON.parse(localStorage.getItem(key)||'null');if(cache?.draft?.settings){d=cache.draft;save(cache.saved)}else if(!emergency){const old=JSON.parse(localStorage.getItem('math-work-v1')||'null')?.draft;if(old?.pack)d={...d,pack:old.pack,last:old.last,previous:old.previous}}}catch{storageOk(false)}
  restored.current=d.pack&&!d.pack.sample?d:undefined;
  const template=new URLSearchParams(location.search).get('template');
  if(template==='sub'||template==='lesson'){
   save(d);d=prepared(template==='sub');history.replaceState(null,'',location.pathname+'#tool');reveal();
  }
  set(d);ready(true);
  return ()=>controller.current?.abort();
 },[key,emergency]);
 useEffect(()=>{if(loaded)try{localStorage.setItem(key,JSON.stringify({draft,saved}));storageOk(true)}catch{storageOk(false)}},[loaded,draft,saved,key]);
 function stop(reason:keyof typeof t.errors){controller.current?.abort();controller.current=null;fail(reason);status('error')}
 function select(settings:Choices){if(!busy){set({...draft,settings});status('idle');fail(undefined)}}
 function change(p:Pack){
  const prior=restored.current;
  if(prior && prior.pack===pack && !p.sample){
   const age=prior.editedAt?Date.now()-prior.editedAt:-1;
   track('draft_reuse',{mode:prior.settings.mode==='sub'?'sub':'daily',age:age<0?'unknown':age<=604800000?'within_7d':'older'});
   restored.current=undefined;
  }
  set({...draft,editedAt:Date.now(),pack:p,previous:pack,last:verify(p).valid?p:draft.last})}
 async function run(){
  if(busy||controller.current)return;
  if(!valid){stop('minutes');document.getElementById('duration')?.focus();return}
  const token=new AbortController();controller.current=token;
  fail(undefined);status('working');
  const timeout=setTimeout(()=>{if(controller.current===token)stop('load')},30000);
  try{
   // Only enumerated values cross the network. Never forward draft or materials text.
   for(const field of fields){
    if(field.kind==='select'&&!field.options.some(option=>option.value===s[field.id]))throw Error();
   }
   const materials=!s.materials.trim()?'none':/^pencil and paper$/i.test(s.materials.trim())?'paper':'other';
   const settings={grade:s.grade,topic:s.topic,duration:Number(s.duration),level:s.level,mode:s.mode,materials};
   const response=await fetch('/api/math-pack/generate',{method:'POST',signal:token.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'generate',settings})});
   const data=await response.json();
   if(controller.current!==token)return;
   if(!response.ok||data.error){
    stop(response.status===429?'limit':data.reason==='api_key_missing'?'missing':data.error==='deepseek_not_connected'?'closed':'load');return;
   }
   const {notes}=data;
   if(data.operation!=='generate'||data.model!=='deepseek-flash'||data.sample!==false||!Array.isArray(notes)||
      notes.length!==t.lessonNotes.length||notes.some(line=>typeof line!=='string'||!line.trim()||line.length>600))throw Error();
   const topics:Record<string,string>={addition:'place',subtraction:'place',multiplication:'multiply',division:'divide',fractions:'add'};
   const next=assemble({...s.mode==='sub'?subExample:example,grade:s.grade,topic:topics[s.topic],
    minutes:s.duration,level:s.level==='on'?'standard':s.level,materials},notes);
   if(!verify(next).valid)throw Error();
   controller.current=null;
   if(pack)save(draft);
   set({settings:s,pack:next,last:next,editedAt:Date.now()});status('success');reveal();
   track('generation_success',{mode:s.mode});
  }catch{if(controller.current===token)stop('load')}finally{clearTimeout(timeout)}
 }
 function control(f:typeof fields[number]){
  const id=f.id;
  const common={id,name:id,'data-tool-input':id,disabled:busy,value:s[id],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>select({...s,[id]:e.target.value})};
  return <Field key={id} htmlFor={id} label={f.label}>{f.kind==='number'?<><input type="number" min={15} max={120} inputMode="numeric" {...common} aria-invalid={!valid}/>{error==='minutes'&&<span role="alert">{t.errors.minutes}</span>}</>:f.kind==='text'?<input type="text" maxLength={80} placeholder={f.placeholder} {...common}/>:<select {...common}>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}</Field>;
 }
 return <div data-clarity-mask="true" data-capability="math-pack" data-operation="generate" data-state={state} data-shipsite-sample={draft.sample||undefined} data-error={error} data-tool="math-pack"><ToolFrame id="tool" label={t.title} state={state} error={error} input={<>
  <div className="settings ss-stack">
   <div className="ss-cluster" role="radiogroup" data-tool-input="mode" aria-label={fields[5].label}>{fields[5].options.map(o=><label className="mode" key={o.value}><input type="radio" name="mode" value={o.value} checked={s.mode===o.value} disabled={busy} onChange={()=>select({...s,mode:o.value})}/>{o.label}</label>)}</div>
   <Fields columns={3}>{fields.slice(0,3).map(control)}</Fields>
   <Fields columns={2}>{fields.slice(3,5).map(control)}</Fields>
   <div className="ss-repel"><button className="quiet" data-shipsite-sample="" disabled={busy} onClick={()=>{save(draft);set(prepared(s.mode==='sub'));fail(undefined);status('idle');reveal()}}>{t.try}</button></div>

   {saved&&<button className="quiet" disabled={busy} onClick={()=>{set(saved);save(undefined);status('idle');fail(undefined)}}>{t.return}</button>}
  </div>
  <small role="status">{t.privacy}</small>
  <div className="ss-cluster"><PrimaryAction className="start" data-jtbd-action="generate" data-tool-run="" aria-disabled={!valid||busy} onClick={run}>{busy?t.working:!valid?t.missing:t.generate}</PrimaryAction></div>
  {busy?<div className="work"><progress aria-label={t.working}/><button className="quiet" onClick={()=>stop('cancel')}>{t.stop}</button></div>:<small>{t.hint}</small>}
  {error&&error!=='minutes'&&<p role="alert">{t.errors[error]}</p>}
  {!storage&&<p role="alert">{t.errors.storage}</p>}
 </>} />
 {pack&&<div id="pack-result" data-state="result" data-shipsite-sample={pack.sample?'':undefined}><Editor pack={pack} change={change} busy={busy} sample={pack.sample} undo={draft.previous} restore={draft.last}/></div>}
 </div>
}
