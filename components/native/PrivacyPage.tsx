import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {Section} from '@/components/Layout';
import {Contents,Related,Text} from './Reading';
import c from '@/content/privacy.json';
export default function PrivacyPage(){const index=<Contents sections={c.sections}/>; return <><SiteHeader config={siteConfig} currentPath="/privacy/"/><main id="main" className="policies"><Section level={1} title={c.h1} band lead={c.heroText} aside={index}><Related/></Section>{c.sections.map(s=><Section key={s.id} id={s.id} title={s.title}><p><Text body={s.body}/></p>{s.items?.map(i=><div key={i.title}><h3>{i.title}</h3><p>{i.body}</p></div>)}</Section>)}</main><SiteFooter/></>}
