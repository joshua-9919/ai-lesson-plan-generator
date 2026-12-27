'use client';
import {usePathname} from 'next/navigation';
import type {SiteConfig} from '@/lib/site-config';
import config from '@/lib/site-config.json';
import {chromeText as t} from '@/lib/ui-strings';
import {Header,Footer} from '@/components/Layout';
function Brand(){return <a className="wordmark" data-brand="math" href="/"><img src={config.brandLogo} alt="" width={38} height={38}/>{t.brand}</a>}
export function SiteHeader({config, currentPath}: {config: SiteConfig; currentPath?: string}){
 const path = usePathname() || currentPath || '/';
 return <><a className="skip" href="#main">{t.skip}</a><Header brand={<Brand/>} menuLabel={t.menu} links={config.nav.map(n=><a key={n.href} href={n.href} aria-current={n.href.replace(/\/$/, '') === path.replace(/\/$/, '')?'page':undefined}>{n.label}</a>)} /></>;
}
export function SiteFooter(){return <Footer smallprint={<>{config.footerNote} <a href="https://shipsite.ai">{t.credit}</a></>}><Brand/>{config.footerGroups.map(g=><div key={g.title}><strong>{g.title}</strong>{g.links.map(n=><a key={n.href} href={n.href}>{n.label}</a>)}</div>)}</Footer>}
