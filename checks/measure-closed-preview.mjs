import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
const baseURL=process.env.SHIPSITE_URL;
const measure=(name,value,unit,detail)=>console.log('MEASURE '+JSON.stringify({name,ok:true,value,unit,detail}));
const legacy=/1\.4(?:1)?\s*GB|local AI|on-device AI|SmolLM|transformers\.js|onnxruntime|DEEPSEEK_API_KEY/i;
for(const profile of ['Desktop Chrome','Pixel 7','iPhone 13']){
 const browser=await (profile==='iPhone 13'?webkit:chromium).launch();
 try{
  const mobile=profile!=='Desktop Chrome';
  const width=profile;
  const page=await browser.newPage({baseURL,...devices[profile],...(!mobile?{viewport:{width:1440,height:900}}:{})});
  const path=mobile?'/emergency-sub-plans/':'/';
  const plan=await page.request.get('/api/pay/plan');assert.equal(plan.status(),200);assert(!plan.headers()['set-cookie']);
  const policy=await plan.json();assert.equal(policy.count_on,'successful_delivery');assert.equal(policy.daily_allowance,3);
  const requests=[];
  page.on('request',r=>requests.push(r));
  const cold=Date.now();
  const res=await page.goto(path);assert.match(res.headers()['x-robots-tag']||'',/noindex/);
  assert.equal(res.status(),200);assert(!legacy.test(await res.text()));
  const primary=page.locator('[data-tool-run]');await primary.waitFor();
  await page.waitForLoadState('networkidle');assert(!legacy.test(await page.content()));
  const checkNetwork=()=>assert.equal(requests.filter(r=>/\.onnx|\.wasm|safetensors|huggingface|api\.deepseek|smollm|transformers\.js|model\.bin/i.test(r.url())).length,0);
  const begin=Date.now();
  const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/math-pack/generate'),{timeout:35000}),primary.click()]);
  const reply=await response.json();
  measure(`${profile} cold load to action`,begin-cold,'ms',path);
  measure(`${profile} site round trip`,Date.now()-begin,'ms',String(response.status()));
  if(response.ok()){
   assert(policy.generation_enabled);assert.equal(reply.model,'deepseek-flash');assert(reply.provider_request_id);
   assert(reply.instructions?.length>80);
   await page.waitForFunction(text=>Array.from(document.querySelectorAll('textarea')).some(el=>el.value===text),reply.instructions,{timeout:30000});
   const first=Date.now()-begin;
   await page.locator('#P1 + output').waitFor();await page.locator('.delivery button:enabled').first().waitFor();
   const full=Date.now()-begin;
   checkNetwork();assert(!legacy.test(await page.content()));
   await page.getByRole('button',{name:/Try an Example/i}).click();
   await page.waitForFunction(text=>!Array.from(document.querySelectorAll('textarea')).some(el=>el.value===text),reply.instructions);
   console.log({profile,first,full});assert(first<=3000&&full<=30000);continue;
  }
  assert.equal(response.status(),503);assert(!response.request().postData());assert.equal(reply.error,'deepseek_not_connected');
  console.log({profile,cloudDelivery:false,reason:reply.reason});process.exitCode=1;
  await page.locator('[data-tool][data-state=error] [role=alert]').first().waitFor();
  assert(!legacy.test(await page.content()));checkNetwork();
  measure(`${profile} raw HTML, hydrated DOM and network`,0,'model hits',path);
  await page.getByRole('button',{name:/Try an Example/i}).click();
  const question=page.locator('#P1');await question.waitFor();
  await question.fill(mobile?'13 × 8':'2/3 + 1/7');
  const expected=mobile?'104':'17/21';
  const answer=()=>page.locator('#P1 + output').innerText();assert.equal(await answer(),expected);
  await page.locator('textarea').first().fill('Demonstrate with a diagram before practice.');
  const trigger=async()=>{const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/math-pack/generate')),primary.click()]);
   assert.equal(response.status(),503);assert.equal(response.request().method(),'POST');assert(!response.request().postData());
   const reply=await response.json();assert.equal(reply.error,'deepseek_not_connected');assert(['api_key_missing','operation_not_authorized'].includes(reply.reason));
   await page.locator('[data-tool][data-state=error] [role=alert]').first().waitFor();assert.equal(await answer(),expected);
   return reply.reason;
  };
  const reason=await trigger();await trigger();
  assert.equal(requests.filter(r=>/\.onnx|\.wasm|safetensors|huggingface|api\.deepseek/i.test(r.url())).length,0);
  for(const r of requests)assert(!`${r.url()} ${r.postData()}`.includes('Demonstrate with a diagram'));
  measure(`${width} closed preview retry`,2,'503 responses',`${reason}; no model assets or lesson payloads; ${expected} retained`);
  const hang='**/api/math-pack/generate';await page.route(hang,route=>new Promise(resolve=>setTimeout(()=>resolve(route.abort().catch(()=>{})),12500)));
  await primary.click();await page.locator('progress').waitFor();const start=Date.now();
  await page.locator('[data-tool][data-state=error] [role=alert]').first().waitFor({timeout:11500});
  const elapsed=Date.now()-start;assert(elapsed>9000&&elapsed<11500);assert.equal(await answer(),expected);
  measure(`${width} simulated network timeout`,elapsed,'ms','10 s timeout keeps edits');
  await page.unroute(hang);await trigger();await page.reload();await question.waitFor();assert.equal(await answer(),expected);assert.equal(await page.locator('textarea').first().inputValue(),'Demonstrate with a diagram before practice.');
  await page.close();
 }finally{await browser.close()}
}
