import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const baseURL=process.env.SHIPSITE_URL;
const measure=(name,value,unit,detail)=>console.log('MEASURE '+JSON.stringify({name,ok:true,value,unit,detail}));
const browser=await chromium.launch();
try{
 for(const width of [1440,390]){
  const mobile=width===390;
  const page=await browser.newPage({baseURL,viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile});
  const path=mobile?'/emergency-sub-plans/':'/';
  const plan=await page.request.get('/api/pay/plan');assert.equal(plan.status(),200);assert(!plan.headers()['set-cookie']);
  const policy=await plan.json();assert.equal(policy.generation_enabled,false);assert.equal(policy.count_on,'successful_delivery');assert.equal(policy.daily_allowance,3);
  const requests=[];
  page.on('request',r=>requests.push(r));
  const res=await page.goto(path);assert.match(res.headers()['x-robots-tag']||'',/noindex/);
  await page.getByRole('button',{name:/Try an Example/i}).click();
  const question=page.locator('#P1');await question.waitFor();
  await question.fill(mobile?'13 × 8':'2/3 + 1/7');
  const expected=mobile?'104':'17/21';
  const answer=()=>page.locator('#P1 + output').innerText();assert.equal(await answer(),expected);
  await page.locator('textarea').first().fill('Demonstrate with a diagram before practice.');
  const primary=page.locator('[data-tool-run]');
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
 }
}finally{await browser.close()}
