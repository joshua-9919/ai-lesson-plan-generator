import {chromium,webkit} from 'playwright';
import {readFile} from 'node:fs/promises';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import assert from 'node:assert/strict';
const url=process.env.SHIPSITE_URL,engine=process.env.SHIPSITE_BROWSER||'chromium';
const browser=await ({chromium,webkit})[engine].launch();
const report={controls:[],downloads:[],overflow:[],consoleErrors:[],failedRequests:[]};
const record=(name,detail)=>report.controls.push({name,ok:true,detail});
async function pdf(p,teacher,sub,width){
 const started=Date.now();
 const button=p.locator('.delivery .secondary').nth(+teacher);
 const [download]=await Promise.all([p.waitForEvent('download'),button.click()]);
 const bytes=await readFile(await download.path());
 const downloadMs=Date.now()-started;
 assert.equal(bytes.subarray(0,4).toString(),'%PDF');
 const task=getDocument({data:new Uint8Array(bytes),useSystemFonts:true});const doc=await task.promise;
 const pages=[];
 for(let i=1;i<=doc.numPages;i++){
  const page=await doc.getPage(i);assert.deepEqual(page.view,[0,0,612,792]);
  const {items}=await page.getTextContent();
  assert(items.every(t=>t.transform[4]+t.width<=580&&t.transform[5]>=30));
  pages.push(items.map(t=>t.str).join(' ').replace(/\s+/g,' '));
 }
 const text=pages.join(' ');
 assert.equal(pages.length,teacher?(sub?3:2):3);
 const qs=await p.locator('.question').evaluateAll(rows=>rows.map(row=>[row.querySelector('label').textContent,row.querySelector('input').value,row.querySelector('output').textContent]));
 assert.equal(qs.length,12);
 for(const [id,expression,value] of qs){const stem=(id+' '+expression.replace(/−/g,'-')).replace(/\s/g,'');assert(pages.some(page=>page.replace(/\s/g,'').includes(stem+(teacher?'='+value:''))),stem);}
 if(teacher){assert.match(text,/review/i);if(sub)assert.match(pages[0],/Substitute instructions.+No devices.+Early finishers.+Feedback for the teacher/)}
 else {assert.doesNotMatch(text,/Teacher|answer key|=|review|Feedback/i);if(sub)assert.match(text,/Work on your own/)}
 report.downloads.push({name:width+' '+download.suggestedFilename(),ok:true,type:'%PDF',downloadMs,bytes:bytes.length,pages:pages.length});
 await task.destroy();
}
async function run(width,sub){
 const phone=width===390;
 const p=await browser.newPage({baseURL:url,viewport:{width,height:phone?844:900},isMobile:phone,hasTouch:phone,acceptDownloads:true});
 if(phone)await p.addInitScript(()=>{delete Navigator.prototype.gpu});
 p.setDefaultTimeout(6500);
 const models=[],requests=[];
 p.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))report.consoleErrors.push(m.text())});
 p.on('pageerror',e=>report.consoleErrors.push(e.message));
 p.on('request',r=>{if(/onnx|\.wasm|huggingface|safetensors|transformers|deepseek\.com/i.test(r.url()))models.push(r.url());if(r.url().includes('/api/math-pack/'))requests.push(r.postData())});
 p.on('requestfailed',r=>{if(r.url().startsWith(url))report.failedRequests.push([r.url(),r.failure()?.errorText])});
 p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)report.failedRequests.push([r.url(),r.status()])});
 async function fit(){const diff=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(diff>0)report.overflow.push([p.url(),width,diff]);}
 const path=sub?'/emergency-sub-plans/':'/';await p.goto(path);await p.waitForFunction(()=>localStorage.length>0);
 const $=s=>p.locator(s),click=s=>$(s).click(),btn=name=>p.getByRole('button',{name});
 const mode=await $('input[name=mode]:checked').inputValue();assert.equal(mode,sub?'sub':'daily');
 const edges=await p.evaluate(()=>['#grade','#topic','#duration','[data-tool-run]'].map(s=>Math.round(document.querySelector(s).getBoundingClientRect().bottom)));
 assert(Math.max(...edges)<=(phone?844:900));record(width+path,mode+' bottoms '+edges);await fit();
 await click('.mode:has(input:not(:checked))');await click('.mode:has(input:not(:checked))');
 await click('[aria-controls=lesson-options]');
 for(const el of await $('.settings select').all()){const v=await el.inputValue();await el.selectOption({index:0});await el.selectOption(v);assert.equal(await el.inputValue(),v)}
 await click('[aria-controls=lesson-options]');await $('#duration').fill('8');await p.locator('[data-tool-run]').press('Enter');assert.equal(await $('#duration').getAttribute('aria-invalid'),'true');await $('#duration').fill('45');
 await btn(/Try an Example/i).click();await $('#P1').waitFor();await fit();
 const answer=()=>$('#P1 + output').innerText();const original=await $('#P1').inputValue();
 if(!sub)assert.equal(await answer(),'5/6');else {const [x,y]=original.split(/×|x|\*/);assert.equal(Number(await answer()),Number(x)*Number(y))}
 record('sample '+width+path,original+' = '+await answer());
 const changed=sub?'7 × 9':'1/4 + 1/3';await $('#P1').fill(changed);assert.equal(await answer(),sub?'63':'7/12');
 await $('#P1').fill('7 / 0');assert(await $('.delivery button').first().isDisabled());await btn(/Restore checked/).click();assert.equal(await $('#P1').inputValue(),changed);
 const minutes=$('.period input').first(),before=await minutes.inputValue();await minutes.fill('');assert(await $('.delivery button').first().isDisabled());await minutes.fill(before);
 await $('textarea').first().fill('Check reasoning with a diagram.');await btn(/Undo last/).click();assert.notEqual(await $('textarea').first().inputValue(),'Check reasoning with a diagram.');
 await p.reload();await $('#P1').waitFor();assert.equal(await $('#P1').inputValue(),changed);
 record('recovery '+width+path,'invalid blocked, restored, reloaded '+changed+' = '+await answer());
 for(const teacher of [false,true]){await pdf(p,teacher,sub,width);
  const [popup]=await Promise.all([p.waitForEvent('popup'),$('.delivery .quiet').nth(+teacher).click()]);await $('.delivery [role=status]').filter({hasText:/viewer/i}).waitFor();await popup.close();}
 for(const row of await $('.variants').all()){await row.locator('select').selectOption('challenge');const q=row.locator('..').locator('.question input').first(),old=await q.inputValue();await row.locator('button').click();assert.notEqual(await q.inputValue(),old);}
 assert.equal(models.length,0);assert.equal(requests.length,0);record('cold sample '+width+path,'0 model assets; no lesson uploads');
 await fit();
 if(!sub){for(const template of ['sub','lesson']){await p.goto('/');await click(`a[href*="template=${template}"]`);await $('#P1').waitFor();assert.equal(await $('#grade').inputValue(),template==='sub'?'4':'5');}
 for(const route of ['terms','privacy','cookies','contact']){await p.goto('/'+route+'/');await fit()}
 if(!phone&&process.env.SHIPSITE_PACK_ONLY!=='1'){await $('input[name=email]').fill('qa@example.com');await $('textarea[name=message]').fill('Preview QA: checking the printable fraction practice sheet.');const [response]=await Promise.all([p.waitForResponse(r=>r.url().includes('/api/_site/contact')),click('form button[type=submit]')]);assert(response.ok());await $('[data-shipsite-status]').filter({hasText:/sent|received|saved|stored/i}).waitFor();record('contact',String(response.status()));}}
 await p.context().close();
}
try{for(const width of [1440,390])for(const sub of [false,true])await run(width,sub)}catch(e){report.controls.push({name:'browser flow',ok:false,detail:e.stack.slice(0,600)})}finally{await browser.close()}
console.log('VERIFY_LIVE '+JSON.stringify(report));if(report.controls.some(c=>!c.ok)||report.overflow.length||report.consoleErrors.length||report.failedRequests.length)process.exitCode=1;
