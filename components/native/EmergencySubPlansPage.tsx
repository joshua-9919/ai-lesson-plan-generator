import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {Section,Points} from '@/components/Layout';
import c from '@/content/emergency-sub-plans.json';
import {Text} from './Reading';
export default function EmergencySubPlansPage(){return <><SiteHeader config={siteConfig} currentPath="/emergency-sub-plans/"/><main id="main"><Section level={1} title={c.h1} lead={c.heroText} band><a className="pack-link" href={c.ctas[0].href}>{c.ctas[0].label}</a></Section>{c.sections.map(s=><Section key={s.id} id={s.id} title={s.title} lead={<Text body={s.body}/>}>{(s.steps||s.items)&&<Points items={(s.steps||s.items||[]).map(x=>({title:x.title,text:<Text body={x.body}/>}))}/>}</Section>)}</main><SiteFooter/></>}
