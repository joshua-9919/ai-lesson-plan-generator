import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {Section} from '@/components/Layout';
import {Text,Related} from './Reading';
import {support as t} from '@/lib/ui-strings';
import c from '@/content/cookies.json';
export default function CookiesPage(){return <><SiteHeader config={siteConfig} currentPath="/cookies/"/><main id="main" className="policies"><Section level={1} title={c.h1} lead={c.heroText}>{c.sections.map(s=><section key={s.id} id={s.id} className="clause"><h2>{s.title}</h2><p><Text body={s.body}/></p>{s.id==='cookies'&&<aside className="paper-note"><p>{t.clear}</p><a href="/privacy/">{t.privacy}</a></aside>}</section>)}<Related/></Section></main><SiteFooter/></>}
