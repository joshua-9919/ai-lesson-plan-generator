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
 const [state,status]=useState<'idle'|'working'|'success'|'result'|'error'>('idle');
 const [error,fail]=useState<keyof typeof t.errors>(),[open,expand]=useState(false);
 const busy=state==='working';
 const valid=/^\d+$/.test(s.duration)&&Number(s.duration)>=15&&Number(s.duration)<=120;
 function reveal(){requestAnimationFrame(()=>document.getElementById('pack-result')?.scrollIntoView({block:'start'}))}
 useEffect(()=>{
  let d=initial(emergency);
  try{const cache=JSON.parse(localStorage.getItem(key)||'null');if(cache?.draft?.settings){d=cache.draft;save(cache.saved)}else if(!emergency){const old=JSON.parse(localStorage.getItem('math-work-v1')||'null')?.draft;if(old?.pack)d={...d,pack:old.pack,last:old.last,previous:old.previous}}}catch{storageOk(false)}
  restored.current=d.pack&&!d.pack.sample?d:undefined;
  const template=new URLSearchParams(location.search).get('template');
  if(template==='sub'||template==='lesson'){
   expand(true);save(d);d=prepared(template==='sub');history.replaceState(null,'',location.pathname+'#tool');reveal();
  }
  set(d);ready(true);
  return ()=>controller.current?.abort();
 },[key,emergency]);
 useEffect(()=>{if(loaded)try{localStorage.setItem(key,JSON.stringify({draft,saved}));storageOk(true)}catch{storageOk(false)}},[loaded,draft,saved,key]);
 function stop(reason:keyof typeof t.errors){controller.current?.abort();controller.current=null;fail(reason);status('error')}
 function select(settings:Partial<Choices>){if(!busy){expand(true);set(prev=>({...prev,settings:{...prev.settings,...settings}}));status('idle');fail(undefined)}}
 function change(p:Pack){
  const prior=restored.current;
  if(prior && prior.pack===pack && !p.sample){
   const age=prior.editedAt?Date.now()-prior.editedAt:-1;
   track('draft_reuse',{mode:prior.settings.mode==='sub'?'sub':'daily',age:age<0?'unknown':age<=604800000?'within_7d':'older'});
   restored.current=undefined;
  }
  set({...draft,editedAt:Date.now(),pack:p,previous:pack,last:verify(p).valid?p:draft.last})}
 async function run(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy||controller.current)return;
  // Snapshot the actual controls together, including mounted advanced fields.
  const values=new FormData(event.currentTarget);
  const submitted={...s};
  for(const field of fields){
   const value=values.get(field.id);
   if(typeof value!=='string'||(field.kind==='select'&&!field.options.some(o=>o.value===value)))return stop('invalid');
   submitted[field.id]=value;
  }
  set(prev=>({...prev,settings:submitted}));
  if(!/^\d+$/.test(submitted.duration)||Number(submitted.duration)<15||Number(submitted.duration)>120){stop('minutes');document.getElementById('duration')?.focus();return}
  const token=new AbortController();controller.current=token;
  fail(undefined);status('working');
  const timeout=setTimeout(()=>{if(controller.current===token)stop('load')},30000);
  try{
   // Never transmit free text from materials, notes or the saved pack.
   const {mode,grade,topic,level,duration}=submitted;
   const materials=/^(pencil and paper|paper|pencil|paper and pencil)$/i.test(submitted.materials.trim())?'paper':submitted.materials.trim()?'other':'none';
   const response=await fetch('/api/math-pack/generate',{method:'POST',signal:token.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'generate',mode,grade,topic,level,duration:Number(duration),materials})});
   const data=await response.json();
   if(controller.current!==token)return;
   if(!response.ok)return stop(response.status===429?'limit':data?.reason==='api_key_missing'?'missing':data?.error==='deepseek_not_connected'?'closed':'load');
   const notes:unknown=data?.notes;
   if(data?.ok!==true||data.sample||data.error||!Array.isArray(notes)||notes.length!==3||
      notes.some(n=>typeof n!=='string'||!n.trim()||n.length>250||t.lessonNotes.includes(n)||t.subNotes.includes(n))||new Set(notes).size!==3)return stop('invalid');
   const next=assemble({grade,mode:mode==='sub'?'sub':'lesson',minutes:duration,group:mode==='sub'?'solo':'class',
    topic:topic==='fractions'?'add':topic==='multiplication'?'multiply':topic==='division'?'divide':'place',
    level:level==='on'?'standard':level,materials},notes,false);
   if(!verify(next).valid)return stop('invalid');
   controller.current=null;
   save({...draft,settings:submitted});set({settings:submitted,pack:next,last:next,sample:false,editedAt:Date.now()});status('success');reveal();
  }catch{if(controller.current===token)stop('load')}finally{clearTimeout(timeout)}
 }
 function control(f:typeof fields[number]){
  const id=f.id;
  const common={id,name:id,'data-tool-input':id,disabled:busy,onFocus:()=>expand(true),value:s[id],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>select({[id]:e.target.value})};
  return <Field key={id} htmlFor={id} label={f.label}>{f.kind==='number'?<><input type="number" min={15} max={120} inputMode="numeric" {...common} aria-invalid={!valid}/>{error==='minutes'&&<span role="alert">{t.errors.minutes}</span>}</>:f.kind==='text'?<input type="text" maxLength={80} placeholder={f.placeholder} {...common}/>:<select {...common}>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}</Field>;
 }
 return <div data-clarity-mask="true" data-capability="math-pack" data-operation="generate" data-state={state} data-error={error} data-tool="math-pack"><ToolFrame id="tool" label={t.title} state={state} error={error} input={<form className="ss-stack" noValidate onSubmit={run}>
  <div className="settings ss-stack">
   <div className="ss-cluster" role="radiogroup" data-tool-input="mode" aria-label={fields[5].label}>{fields[5].options.map(o=><label className="mode" key={o.value}><input type="radio" name="mode" value={o.value} checked={s.mode===o.value} disabled={busy} onChange={()=>select({mode:o.value})}/>{o.label}</label>)}</div>
   <Fields columns={3}>{fields.slice(0,3).map(control)}</Fields>
   <div className="ss-repel"><button type="button" className="quiet" aria-controls="lesson-options" aria-expanded={open} onClick={()=>expand(!open)}>{open?t.less:t.more}</button><button type="button" className="quiet" data-jtbd-action="sample" data-shipsite-sample="" disabled={busy} onClick={()=>{expand(true);save(draft);set(prepared(s.mode==='sub'));fail(undefined);status('result');reveal()}}>{t.try}</button></div>
   <div id="lesson-options" hidden={!open}><Fields columns={2}>{fields.slice(3,5).map(control)}</Fields></div>
   {saved&&<button type="button" className="quiet" disabled={busy} onClick={()=>{expand(true);set(saved);save(undefined);status('idle');fail(undefined)}}>{t.return}</button>}
  </div>
  <small role="status">{emergency?t.privacy:t.homePrivacy}</small>
  <PrimaryAction className="start" data-tool-run="" aria-disabled={!valid||busy} type="submit" disabled={busy}>{busy?t.working:!valid?t.missing:t.generate}</PrimaryAction>
  {busy?<div className="work"><progress aria-label={t.working}/><button type="button" className="quiet" onClick={()=>stop('cancel')}>{t.stop}</button></div>:<small>{t.hint}</small>}
  {error&&error!=='minutes'&&<p role="alert">{t.errors[error]}</p>}
  {!storage&&<p role="alert">{t.errors.storage}</p>}
 </form>} />
 {pack&&<div id="pack-result" data-state="result" data-shipsite-sample={pack.sample?'':undefined}><Editor pack={pack} change={change} busy={busy} sample={pack.sample} undo={draft.previous} restore={draft.last}/></div>}
 </div>
}
