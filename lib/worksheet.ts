import {type Pack, verify, sections} from './math-pack';
import {worksheet as w} from './ui-strings';

export function schedule(p:Pack){
 const s=p.settings;
 return [w.launch,w.model,s.mode==='sub'||s.group==='solo'?w.solo:w.practice,w.exit].map((text,i)=>({title:w.stages[i],minutes:p.times[i],text}));
}
export function instructions(p:Pack){
 const s=p.settings;
 return [s.topic==='line'||s.topic==='same'?w.compare:w.solve,s.mode==='sub'||s.group==='solo'?w.independent:'',s.materials==='none'?w.oral:''].filter(Boolean).join(' ');
}
export async function renderPdf(p:Pack,teacher:boolean){
 const {answers,valid}=verify(p);
 if(!valid)throw Error('validation');
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib').catch(()=>{throw Error('pdf-load')});
 const doc=await PDFDocument.create();
 const regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const s=p.settings,who=teacher?w.teacher:w.student;
 let page:ReturnType<typeof doc.addPage>,y=0,title='';
 const ink=rgb(.08,.15,.18),accent=rgb(.02,.31,.29);
 function sheet(label:string){
  title=label;page=doc.addPage([612,792]);y=740;
  page.drawText(`${who}    /    ${w.grade} ${s.grade}    /    ${w.topics[s.topic]}`,{x:48,y,size:12,font:bold,color:accent});
  page.drawText(label,{x:48,y:y-40,size:24,font:bold,color:ink});y-=78;
  page.drawText(`${w.version} ${p.version}     /     ${who}     /     ${doc.getPageCount()}`,{x:48,y:32,size:11,font:regular,color:accent});
 }
 function text(value:string,strong=false,gap=10,size=13){
  const font=strong?bold:regular;
  const clean=value.replace(/−/g,'-').replace(/\s+/g,' ').trim();
  let row='';const rows:string[]=[];
  for(const word of clean.split(' ')){
   const next=row?row+' '+word:word;
   if(font.widthOfTextAtSize(next,size)>510){if(row)rows.push(row);row='';}
   if(row)row+=' ';
   for(const c of word){if(font.widthOfTextAtSize(row+c,size)>510){rows.push(row);row='';}row+=c;}
  }
  rows.push(row);
  const step=size+5;
  if(y-step*rows.length<52)sheet(title);
  for(const line of rows){if(y<52)sheet(title);page.drawText(line,{x:48,y,size,font,color:strong?accent:ink});y-=step;}y-=gap;
 }
 const timetable=()=>schedule(p).forEach(t=>{text(`${t.minutes} ${w.min}   ${t.title}`,true,1);text(t.text)});
 if(teacher){
  if(s.mode==='sub'){
   sheet(w.sub);text(`${s.minutes} ${w.min}   /   ${w.materials[s.materials]}   /   ${w.group[s.group]}`,true);text(w.goals[s.topic]);text(w.collect);timetable();text(w.early);text(w.feedback,true);text(w.return);
   for(let line=y-20;line>70;line-=30)page!.drawLine({start:{x:48,y:line},end:{x:564,y:line},thickness:.5,color:ink});
  }
  sheet(w.mode[s.mode]);text(`${s.minutes} ${w.min}   /   ${w.level[s.level]}   /   ${w.group[s.group]}   /   ${w.materials[s.materials]}`,true);text(w.goals[s.topic]);timetable();text(w.review,true);
  p.notes.forEach((note,i)=>{text(w.cues[i]||w.teacherNotes,true,1);text(note)});
  sheet(w.key);
  sections.forEach(({prefix},i)=>{text(w.parts[i],true);p.questions.filter(q=>q.id.startsWith(prefix)).forEach(q=>text(`${q.id}     ${q.expression.includes('?')?q.expression.replace('?',answers[q.id]):`${q.expression} = ${answers[q.id]}`}`,false,12,15))});
 }else{
  sections.forEach(({prefix,count},i)=>{
   sheet(w.parts[i]);text(w.goals[s.topic],true);text(instructions(p));
   const bottom=(!i&&s.mode==='sub')?100:60;
   const space=Math.floor((y-bottom)/count);
   for(const q of p.questions.filter(q=>q.id.startsWith(prefix))){
    const start=y;text(`${q.id}      ${q.expression}`,true,0,17);
    if(s.topic==='line'){
     page!.drawLine({start:{x:90,y:y-25},end:{x:510,y:y-25},color:ink,thickness:1});
     for(const x of [90,510])page!.drawLine({start:{x,y:y-19},end:{x,y:y-31},color:ink,thickness:1});
    }
    y=start-space;
   }
   if(!i&&s.mode==='sub')text(w.early,false,0,11);
  });
 }
 const bytes=await doc.save();
 const proof=await PDFDocument.load(bytes);
 if(!proof.getPages().every(pg=>pg.getWidth()===612&&pg.getHeight()===792))throw Error('paper');
 return new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
}
