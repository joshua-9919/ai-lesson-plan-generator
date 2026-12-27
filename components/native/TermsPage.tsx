import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {Section} from '@/components/Layout';
import {Contents,Related,Text} from './Reading';
import c from '@/content/terms.json';
export default function TermsPage(){return <><SiteHeader config={siteConfig} currentPath="/terms/"/><main id="main" className="policies"><Section level={1} title={c.h1} lead={c.heroText} aside={<Contents sections={c.sections}/>}>{c.sections.map(s=><section key={s.id} id={s.id} className="clause"><h2>{s.title}</h2><p><Text body={s.body}/></p></section>)}<Related/></Section></main><SiteFooter/></>}
