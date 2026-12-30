const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
const json=(status,body,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
function unavailableReason(env){return env.DEEPSEEK_API_KEY?'operation_not_authorized':'api_key_missing'}
export async function generation(req,env){
 if(req.method!=='POST')return json(405,{error:'method_not_allowed'},{Allow:'POST'});
 const ip=req.headers.get('CF-Connecting-IP');
 if(!ip)return json(503,{error:'storage_unavailable'});
 const now=Math.floor(Date.now()/1000),start=now-now%60,end=start+60;
 const visitor=req.headers.get('Cookie')?.match(/(?:^|; *)math_visit=([a-f0-9-]{36})(?:;|$)/)?.[1];
 const headers={};
 const token=visitor||crypto.randomUUID();
 if(!visitor)headers['Set-Cookie']=`math_visit=${token}; HttpOnly; Secure; SameSite=Strict; Path=/api/math-pack/; Max-Age=${86400-now%86400}`;
 const scopes=[['generation_source',ip,20],['generation_visitor',token,6]];
 const db=env.DB;
 const updates=await Promise.all(scopes.map(async ([scope,id])=>db.prepare(`INSERT INTO usage_meter(scope,subject_hash,bucket,attempts,expires_at) VALUES (?,?,?,1,?) ON CONFLICT(scope,subject_hash,bucket,request_hash) DO UPDATE SET attempts=attempts+1 RETURNING attempts`).bind(scope,await hash(`${scope}:${start}:${id}`),String(start),end)));
 const results=await db.batch([...updates,db.prepare('DELETE FROM usage_meter WHERE expires_at<=?').bind(now)]);
 if(scopes.some(([, ,max],i)=>results[i].results[0].attempts>max))return json(429,{error:'rate_limited',retry_after:end-now,reset_at:new Date(end*1000).toISOString()},{...headers,'Retry-After':String(end-now)});
 // No inference operation or spend authorized. Never read the body or dispatch, even if configured.
 return json(503,{error:'deepseek_not_connected',reason:unavailableReason(env)},headers);
}
export function plan(req,env){return req.method==='GET'?json(200,{plan:'free',generation_enabled:false,reason:unavailableReason(env),daily_allowance:3,count_on:'successful_delivery',reset_timezone:'UTC',reset_at:new Date((Math.floor(Date.now()/86400000)+1)*86400000).toISOString()}):json(405,{error:'method_not_allowed'},{Allow:'GET'})}
