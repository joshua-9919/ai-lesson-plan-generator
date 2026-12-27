'use client';
import {useState} from 'react';
import {siteConfig} from '@/lib/site-config';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {Section,Field,PrimaryAction} from '@/components/Layout';
import c from '@/content/contact.json';
import {support as t} from '@/lib/ui-strings';
export default function ContactPage(){
 const [state,set]=useState<keyof typeof t>('idle');
 return <><SiteHeader config={siteConfig} currentPath="/contact/"/><main id="main"><Section level={1} title={c.h1} lead={c.heroText} aside={<div className="contact-help">{c.sections.map(s=><section id={s.id} key={s.id}><h2>{s.title}</h2><p>{s.body}</p></section>)}<a href="/#tool">{t.planner}</a></div>}>
 <form id="message" data-shipsite-contact="" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;if(state==='pending')return;set('pending');try{const response=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});if(response.ok&&(await response.json()).ok){form.reset();set('sent')}else set(response.status===429?'limit':response.status===400?'invalid':'failed')}catch{set('failed')}}}>
 <Field label={t.email} htmlFor="email"><input id="email" required type="email" name="email" autoComplete="email" maxLength={254} readOnly={state==='pending'}/></Field>
 <Field label={t.message} htmlFor="note"><textarea id="note" required name="message" rows={6} maxLength={5000} readOnly={state==='pending'}/></Field><p>{t.warning}</p>
 <PrimaryAction type="submit" disabled={state==='pending'} aria-busy={state==='pending'}>{state==='pending'?t.pending:c.ctas[0].label}</PrimaryAction><p data-shipsite-status="" role="status" aria-live="polite">{t[state]}</p></form>
 </Section></main><SiteFooter/></>
}
