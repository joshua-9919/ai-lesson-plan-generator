import {support as t} from '@/lib/ui-strings';
export function Text({body}:{body:string}){return <>{body.split(/(\[[^\]]+\]\([^)]+\))/).map((chunk,i)=>{const link=chunk.match(/^\[([^\]]+)\]\(([^)]+)\)$/);return link?<a key={i} href={link[2]}>{link[1]}</a>:chunk})}</>}
export function Contents({sections}:{sections:{id:string,title:string}[]}){return <nav className="reading-links" aria-label={t.sections}>{sections.map(s=><a key={s.id} href={'#'+s.id}>{s.title}</a>)}</nav>}
export function Related(){return <div className="reading-links"><a href="/contact/">{t.contact}</a><a href="/#tool">{t.planner}</a></div>}
