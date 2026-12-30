import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {HeroTool,Section,Faq,Closing,Points} from '@/components/Layout';
import content from '@/content/home.json';
import {Planner} from './Planner';
import {Text} from './Reading';
import {assemble,example,solve} from '@/lib/math-pack';
import {sampleText as t} from '@/lib/ui-strings';
function Sample(){
 const pack=assemble(example,[],true), questions=pack.questions.slice(0,3);
 return <div data-shipsite-sample="true"><strong>{t.input}</strong><div className="specimen">
 <div><h3>{t.lesson}</h3>{pack.times.map((time,i)=><p key={i}>{time} {t.min}: {t.steps[i]}</p>)}</div>
 <div><h3>{t.questions}</h3>{questions.map(q=><p key={q.id}><strong>{q.id}.</strong> {q.expression} = <span aria-label="blank" role="img">□</span></p>)}</div>
 <div><h3>{t.key}</h3>{questions.map(q=><p key={q.id}>{q.id}. {solve(example.topic,q.expression).answer}</p>)}</div></div>
 <h3>{t.templates}</h3><div className="reading-links"><a href="/?template=lesson#tool">{t.fraction}</a><a href="/?template=sub#tool">{t.multiply}</a></div></div>
}
export default function HomePage(){const again=<a className="ss-primary" href="#tool">{content.ctas[0].label}</a>; return <><SiteHeader config={siteConfig} currentPath="/"/><main id="main"><HeroTool title={content.h1}><Planner/></HeroTool>
{content.sections.map(s=>{
 if(s.id==='back-to-tool')return <div key={s.id}><Section title={t.faq}><Faq items={content.faq}/></Section><Closing id={s.id} title={s.title} line={s.body} action={again}/></div>;
 return <Section key={s.id} id={s.id==='tool'?'overview':s.id} title={s.title} band={s.id==='sample'}>{s.id==='tool'&&<p><Text body={content.heroText}/></p>}<p><Text body={s.body}/></p>{s.id==='sample'&&<Sample/>}{s.steps&&<Points items={s.steps.map(x=>({title:x.title,text:x.body}))}/>}</Section>
})}</main><SiteFooter/></>}
