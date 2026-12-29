'use client';
import { useState } from 'react';
import { type Pack, sections, reviseSection, verify } from '@/lib/math-pack';
import { renderPdf, schedule, instructions } from '@/lib/worksheet';
import { worksheet as w, editorText as t } from '@/lib/ui-strings';
import { track } from '@/lib/shipsite-events';

type Props={pack:Pack; change:(next:Pack)=>void; restore?:Pack; undo?:Pack; busy:boolean;sample:boolean};
// A repeat delivery on a later UTC date within seven days, once per window.
// Keep only the day locally; no lesson, teacher or device identifier.
function confirmDownload(){
 track('download_confirmed');
 try{
  const key='math-confirmed-day', today=Math.floor(Date.now()/86400000);
  const first=Number(localStorage.getItem(key));
  if(!first||today<first||today-first>7){
   localStorage.setItem(key,String(today));
   localStorage.removeItem('math-repeat');
  }else if(today>first&&!localStorage.getItem('math-repeat')){
   localStorage.setItem('math-repeat','yes');
   track('reuse_7d');
  }
 }catch{ /* Storage is optional; never interrupt delivery. */ }
}
function Delivery({pack,disabled,sample}:{pack:Pack; disabled:boolean;sample:boolean}){
 const [working,setWorking]=useState(''),[status,setStatus]=useState(''),[saved,setSaved]=useState(false),[received,setReceived]=useState(false),[reviewed,setReviewed]=useState(false),[weekly,setWeekly]=useState(false);
 async function deliver(teacher:boolean,print:boolean,name:string){
  if(working||disabled)return;
  setWorking(name);setStatus('');setSaved(false);
  let tab:Window|null=null;
  try{
   if(print){tab=window.open('about:blank','_blank');if(!tab)throw Error()}
   const blob=await renderPdf(pack,teacher);
   const url=URL.createObjectURL(blob);
   setTimeout(()=>URL.revokeObjectURL(url),300000);
   if(print){
    if(!tab)throw Error();
    tab.opener=null;tab.location.replace(url);setStatus(t.printed);
   }else{
    const a=document.createElement('a');a.href=url;a.download=`grade-${pack.settings.grade}-${pack.settings.topic}-${teacher?'teacher':'student'}-v${pack.version}.pdf`;
    if(sample)a.dataset.shipsiteSample="true";document.body.append(a);a.click();a.remove();setStatus(t.ready);setSaved(true);
    if(!sample)track('pdf_prepared',{kind:teacher?'teacher':'student'});
   }
  }catch(error){tab?.close();setStatus(error instanceof Error&&error.message==='pdf-load'?t.loadFailed:t.failed)}finally{setWorking('')}
 }
 return <div className="delivery">
  <div className="actions">{[false,true].map(teacher=>{
   const role=teacher?w.teacher:w.student;
   return <div key={role}>{[false,true].map(print=>{const name=print?`${t.print} ${role}`:`${role} ${t.pdf}`;
    return <button type="button" key={name} disabled={disabled||!!working} className={print?'quiet':'secondary'} onClick={()=>deliver(teacher,print,name)}>{working===name?t.loading:name}</button>})}</div>})}</div>
  <div role="status">{status}</div>
  {!sample&&saved&&!received&&<button type="button" className="quiet" onClick={()=>{confirmDownload();setReceived(true)}}>{t.confirm}</button>}
  {!sample&&received&&<div className="actions">
   {!reviewed?<button type="button" className="quiet" onClick={()=>{track('printable_confirmed');setReviewed(true)}}>{t.usable}</button>:<a href="/contact/">{t.feedback}</a>}
   {!weekly?<button type="button" className="quiet" onClick={()=>{track('weekly_interest');setWeekly(true)}}>{t.week}</button>:<span>{t.thanks}</span>}
  </div>}
 </div>;
}
export function Editor({pack:p,change,restore,undo,busy,sample}:Props){
 const {answers,errors,valid}=verify(p),s=p.settings;
 const [difficulty,setDifficulty]=useState<Record<string,string>>({});
 function edit(patch:Partial<Pack>){change({...p,...patch,version:p.version+1})}
 return <div className="workbook" data-tool-output="math-pack" data-shipsite-sample={sample||undefined}>
  <div className="book-head"><h2>{sample?`${t.sample}: `:''}{w.grade} {s.grade}, {w.topics[s.topic]}</h2><strong>{s.minutes} {t.min} / {w.version} {p.version}</strong></div>
  <p>{t.review}</p>
  {!valid&&<p role="alert">{t.invalid} {errors.pack&&t.errors[errors.pack]}</p>}
  <Delivery key={`${sample}:${s.grade}:${s.topic}:${s.mode}:${p.version}`} pack={p} disabled={busy||!valid} sample={sample}/>
  <div className="actions">
   {undo&&<button className="quiet" type="button" disabled={busy} onClick={()=>change(undo)}>{t.undo} {undo.version}</button>}
   {restore&&restore.version!==p.version&&<button className="quiet" type="button" disabled={busy} onClick={()=>change(restore)}>{t.restore} {restore.version}</button>}
  </div>
  <fieldset disabled={busy} className="spread">
   <div className="leaf">
    <h3>{t.stage}</h3><p>{w.goals[s.topic]}</p>
    {schedule(p).map(({title,minutes,text},i)=><div key={title} className="period">
     <label><input type="number" min="1" max={s.minutes} value={minutes||''} aria-label={`${t.time} ${title}`} onChange={e=>edit({times:p.times.map((n,j)=>i===j?Number(e.target.value):n)})}/>{t.min}</label>
     <div><strong>{title}</strong><p>{text}</p></div>
    </div>)}
    {errors.times&&<p role="alert">{t.errors.timing}</p>}
    <strong>P1: {p.questions[0]?.expression} {answers.P1&&`= ${answers.P1}`}</strong>
    {p.questions.some(q=>q.version>1)&&<p>{t.changed}</p>}
    {p.notes.map((note,i)=><label key={i}>{w.cues[i]}<textarea maxLength={250} rows={3} value={note} onChange={e=>edit({notes:p.notes.map((v,j)=>i===j?e.target.value:v)})}/></label>)}
    {errors.notes&&<p role="alert">{t.errors.empty}</p>}
    {s.mode==='sub'&&<><h3>{w.sub}</h3><p>{w.early}</p><p>{w.feedback}</p></>}
   </div>
   <div className="leaf exercises">
    <p>{instructions(p)}</p>
    {sections.map(({prefix},i)=><div key={prefix}>
     <h3>{w.parts[i]}</h3>
     <div className="variants"><select aria-label={`${w.parts[i]} ${t.difficulty}`} value={difficulty[prefix]||s.level} onChange={e=>setDifficulty({...difficulty,[prefix]:e.target.value})}>
      {['support','standard','challenge'].map((level,k)=><option key={level} value={level}>{t.levels[k]}</option>)}
     </select><button type="button" className="quiet" onClick={()=>change(reviseSection(p,prefix,difficulty[prefix]||s.level))}>{t.replace}</button></div>
     <strong className="key-title">{t.key}</strong>
     {p.questions.filter(q=>q.id.startsWith(prefix)).map(q=><div key={q.id}>
      <div className="question"><label htmlFor={q.id}>{q.id}</label><input id={q.id} value={q.expression} maxLength={30} aria-invalid={!!errors[q.id]} onChange={e=>edit({questions:p.questions.map(old=>old.id===q.id?{...old,expression:e.target.value,version:old.version+1}:old)})}/><output aria-label={`${q.id} ${t.answer}`}>{answers[q.id]}</output></div>
      {errors[q.id]&&<p role="alert">{q.id}: {t.errors[errors[q.id]]}</p>}
     </div>)}
    </div>)}
   </div>
  </fieldset>
 </div>
}
