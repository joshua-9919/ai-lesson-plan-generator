export type Settings = { mode:string; grade:string; topic:string; minutes:string; level:string; materials:string; group:string };
export type Problem = { id:string; expression:string; version:number };
export type Pack = { settings:Settings; version:number; questions:Problem[]; times:number[]; notes:string[]; sample:boolean };
export const example:Settings={ mode:'lesson',grade:'5',topic:'add',minutes:'45',level:'standard',materials:'paper',group:'class' };
export const subExample:Settings={ ...example,mode:'sub',grade:'4',topic:'multiply',group:'solo' };
export const sections = [{prefix:'P',count:6},{prefix:'E',count:2},{prefix:'H',count:4}];
const ids=sections.flatMap(({prefix,count})=>Array.from({length:count},(_,i)=>prefix+(i+1)));
const zero = BigInt(0), one = BigInt(1);
function reduce(n:bigint,d:bigint) {
  let a=n<zero?-n:n,b=d;
  while (b!==zero) [a,b]=[b,a%b];
  return {n:n/a,d:d/a};
}
export function solve(topic:string,expression:string) {
  const equation=expression.trim().replace(/[xX*]/g,'×').replace(/-/g,'−').replace(/:/g,'÷');
  const allowed:Record<string,string>={multiply:'×',divide:'÷',place:'+−',add:'+−',same:'?',line:'?'};
  const fraction=['add','same','line'].includes(topic);
  const match=/^(\d{1,5})(?:\s*\/\s*(\d{1,4}))?\s*([×÷+−?])\s*(\d{1,5})(?:\s*\/\s*(\d{1,4}))?$/.exec(equation);
  if (!match||!allowed[topic]?.includes(match[3])||!!match[2]!==fraction||!!match[5]!==fraction) return {error:'syntax'} as const;
  const op=match[3];
  const [a,b,c,d]=[match[1],match[2]||'1',match[4],match[5]||'1'].map(BigInt);
  if (!b||!d||(op==='÷'&&!c)) return {error:'denominator'} as const;
  if (topic==='same'&&a!==c) return {error:'numerators'} as const;
  const left=a*d,right=c*b;
  if (op==='?') return {answer:left===right?'=':left<right?'<':'>'};
  if (op==='−'&&left<right) return {error:'negative'} as const;
  if(op==='÷'&&a%c!==zero) return {error:'remainder'} as const;
  const {n,d:den}=op==='×'?reduce(a*c,one):op==='÷'?reduce(a,c):reduce(left+(op==='+'?right:-right),b*d);
  // Substitute the normalized candidate back into the original operation.
  const correct=op==='×'?n===a*c*den:op==='÷'?n*c===a*den:
    (n*b-a*den)*d===(op==='+'?c:-c)*b*den;
  if (!correct) return {error:'syntax'} as const;
  return {answer:den===one?String(n):`${n}/${den}`};
}
export function verify(p:Pack) {
  const answers:Record<string,string>={}, errors:Record<string,string>={};
  if (p.questions.length!==ids.length) errors.pack='missing';
  ids.forEach((id,i)=>{
    const q=p.questions[i];
    if(q?.id!==id||typeof q.expression!=='string'||!Number.isSafeInteger(q.version)) {errors[id]='missing';return;}
    const result=solve(p.settings.topic,q.expression);
    if(result.answer!==undefined) answers[id]=result.answer;
    else errors[id]=result.error;
  });
  if(p.times.length!==4||p.times.some(t=>!Number.isInteger(t)||t<1)||p.times.reduce((s,n)=>s+n,0)!==Number(p.settings.minutes)) errors.times='timing';
  if(!p.notes.length||p.notes.some(line=>!line.trim())) errors.notes='empty';
  return {answers,errors,valid:!Object.keys(errors).length};
}
function expressionFor(s:Settings,index:number,random:()=>number) {
  const pick=(max:number)=>Math.floor(random()*max)+1;
  const grade=Number(s.grade),level=s.level==='challenge'?1:s.level==='support'?-1:0;
  const max=grade===3?10:grade===4?99:999;
  const a=pick(level===-1?10:max),b=pick(grade===5&&level>=0?30:level===1?12:10);
  if(s.topic==='multiply') return `${a} × ${b}`;
  if(s.topic==='divide') return `${a*b} ÷ ${b}`;
  if(s.topic==='place') {
    const x=pick(max*10),y=pick(max*10);
    return index%2?`${Math.max(x,y)} − ${Math.min(x,y)}`:`${x} + ${y}`;
  }
  const set=level===-1?[2,3,4,6,8]:level===1?[3,4,5,6,7,8,9,10,12]:[2,3,4,5,6,8,10,12];
  const d=set[pick(set.length)-1],e=set.filter(v=>v!==d)[pick(set.length-1)-1];
  const n=pick(s.topic==='same'?Math.min(d,e)-1:d-1),m=s.topic==='same'?n:pick(e-1);
  const l=`${n}/${d}`,r=`${m}/${e}`;
  if(s.topic!=='add') return `${l} ? ${r}`;
  if (index%3!==2||n*e===m*d) return `${l} + ${r}`;
  return n*e>m*d?`${l} − ${r}`:`${r} − ${l}`;
}
export function problems(s:Settings,previous:Problem[]=[],prefix='',random=Math.random) {
  const used=new Set(previous.map(q=>q.expression));
  return ids.map((id,i)=>{
    const old=previous.find(q=>q.id===id);
    if(old&&prefix&&!id.startsWith(prefix)) return old;
    let expression=!old&&i===0&&s.topic==='multiply'&&s.grade==='4'?'4 × 23':s.topic==='add'&&!old&&i===0?'1/2 + 1/3':expressionFor(s,i,random);
    for(let k=0;k<300&&used.has(expression);k++) expression=expressionFor(s,i,random);
    used.add(expression);
    return {id,expression,version:(old?.version||0)+1};
  });
}
export function assemble(settings:Settings,notes:string[],sample=false):Pack {
  let seed=317;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const minutes=Number(settings.minutes);
  const times=[.12,.225,.45].map(v=>Math.floor(minutes*v));
  times.push(minutes-times.reduce((s,n)=>s+n,0));
  return {settings,version:1,questions:problems(settings,[],'',sample?random:Math.random),times,notes,sample};
}
export function revise(p:Pack,id:string,value:string):Pack {
  return {...p,version:p.version+1,questions:p.questions.map(q=>q.id!==id?q:{...q,expression:value,version:q.version+1})};
}
// The student renderer never takes a Pack or a key, including for PDF metadata.
export function worksheet(p:Pack) {
  if(!verify(p).valid) throw new Error('invalid');
  return {grade:p.settings.grade,topic:p.settings.topic,version:p.version,questions:p.questions.map(({id,expression})=>({id,expression}))};
}
export function reviseSection(p:Pack,prefix:string,level=p.settings.level):Pack {
 return {...p,version:p.version+1,questions:problems({...p.settings,level},p.questions,prefix)};
}
