import {generation,plan} from "./generation.mjs";
const reply=(status,error,extra={})=>Response.json(error?{error}:{ok:true},{status,headers:{'Cache-Control':'no-store',...extra}});
const invalid=()=>reply(400,'invalid_request');
const unavailable=()=>reply(503,'service_unavailable');
async function parse(request){
 if(Number(request.headers.get('Content-Length'))>24576)return;
 const bytes=await request.arrayBuffer();if(bytes.byteLength>24576)return;
 try{return JSON.parse(new TextDecoder().decode(bytes))}catch{return null}
}
const hex=a=>Array.from(a,n=>n.toString(16).padStart(2,'0')).join('');
async function contact(req,db){
 const ip=req.headers.get('CF-Connecting-IP');if(!ip)return unavailable();
 const now=Math.floor(Date.now()/1000), start=now-now%600;
 const bucket=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${start}:${ip}`))));
 const count=await db.prepare('INSERT INTO shipsite_contact_rate_limits (bucket_key,request_count,expires_at) VALUES (?,1,?) ON CONFLICT(bucket_key) DO UPDATE SET request_count=request_count+1 RETURNING request_count').bind(bucket,start+600).first();
 await db.prepare('DELETE FROM shipsite_contact_rate_limits WHERE expires_at<=?').bind(now).run();
 if(count.request_count>5)return reply(429,'rate_limited',{'Retry-After':String(start+600-now)});
 if(!/^application\/json\b/i.test(req.headers.get('Content-Type')||''))return invalid();
 const data=await parse(req);
 if(!data||typeof data!=='object'||Object.keys(data).some(k=>!['message','email','name'].includes(k)||typeof data[k]!=='string'))return invalid();
 const name=(data.name||'').trim(),email=(data.email||'').trim(),message=(data.message||'').trim();
 if(name.length>100||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2||!message||message.length>5000)return invalid();
 await db.prepare('INSERT INTO shipsite_contact_messages (id,name,email,message,created_at) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),name,email,message,new Date().toISOString()).run();
 return reply(201);
}
async function events(req,db){
 const data=await parse(req);
 if(!data||typeof data.name!=='string'||!/^[a-z][a-z0-9_]{1,39}$/.test(data.name)||['paid_task','checkout_error','checkout_expired','payment_failed','trial_task','checkout_started','checkout_completed','purchase','refund'].includes(data.name))return invalid();
 const path=typeof data.path==='string'?data.path.split(/[?#]/)[0]:'/';
 const props={};
 if(data.name==='page_view' && data.props?.entrance===true) props.entrance=true;
 if(data.name==='draft_reuse' && ['unknown','within_7d','older'].includes(data.props?.age)) props.age=data.props.age;
 const version=data.props?.site_version_id;
 if(typeof version==='string' && /^ver_[a-zA-Z0-9_.-]{1,124}$/.test(version)) props.site_version_id=version;
 for(const key of ['probe','retry','reason','tool','operation','capability','where','mode','format','variant','moment','source','utm_source','utm_medium','utm_campaign','utm_content','duration_ms','kind','step','error','page_role','experiment','offer','tier','placement','funnel','result','device','referrer_host']){
  const value=data.props?.[key];
  if(typeof value==='number'||typeof value==='boolean'||(typeof value==='string'&&/^[\w:.+ /-]{1,100}$/.test(value))) props[key]=value;
 }
 if(req.headers.get('x-shipsite-probe')==='1'||req.headers.has('x-shipsite-qa-visit'))props.probe=1;
 await db.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,?)').bind('evt_'+hex(crypto.getRandomValues(new Uint8Array(8))),data.name,/^\/(?:[a-z-]+\/?)?$/.test(path)?path:'/',JSON.stringify(props),new Date().toISOString(),'').run();
 return reply(200);
}
export async function siteApi(request,env){
 const path=new URL(request.url).pathname;
 if(path==="/api/pay/plan")return plan(request,env);
 if(path==="/api/math-pack/generate")try{return await generation(request,env)}catch{return unavailable()}
 if(!['/api/_site/contact','/api/_site/events'].includes(path))return null;
 if(request.method!=='POST')return reply(405,'method_not_allowed',{Allow:'POST'});
 try{return await (path.endsWith('contact')?contact:events)(request,env.DB)}catch{return unavailable()}
}
