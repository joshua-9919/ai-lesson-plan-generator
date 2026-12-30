import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {HeroTool,Section,Points,Closing} from '@/components/Layout';
import c from '@/content/emergency-sub-plans.json';
import {Text} from './Reading';
import {Planner} from './Planner';
function handoff(s:typeof c.sections[number],i:number){
 const action=<a className="ss-primary" href="#tool">{c.ctas[0].label}</a>;
 if(s.id==='back-to-tool')return <Closing key={s.id} id={s.id} title={s.title} line={s.body} action={action}/>;
 const details=(s.steps||s.items||[]).map(x=>({title:x.title,text:<Text body={x.body}/>}));
 return <Section key={s.id} id={s.id} title={s.title} band={i===1}>
  {i===0&&<p><Text body={c.heroText}/></p>}
  <p><Text body={s.body}/></p>
  {details.length>0&&<Points items={details}/>}
 </Section>;
}
export default function EmergencySubPlansPage(){
 return <>
  <SiteHeader config={siteConfig} currentPath="/emergency-sub-plans/"/>
  <main id="main">
   <HeroTool title={c.h1}><p>Choose “Try an Example” to edit a 45-minute Grade 4 multiplication review lesson.</p><Planner emergency/></HeroTool>
   {c.sections.map(handoff)}
  </main>
  <SiteFooter/>
 </>;
}
