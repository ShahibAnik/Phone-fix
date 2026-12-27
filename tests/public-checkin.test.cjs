const{test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const{webcrypto}=require('node:crypto');const{JSDOM,VirtualConsole}=require('/tmp/phonefix-test-tools/node_modules/jsdom');
test('public form submits validated fields to dedicated endpoint and retries with same request ID',async()=>{
 const calls=[];let attempts=0;const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../site/intake/index.html'),'utf8'),{url:'https://phone-fix-site.vercel.app/intake',runScripts:'dangerously',virtualConsole:new VirtualConsole(),beforeParse(w){Object.defineProperty(w,'crypto',{value:webcrypto});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.fetch=async(url,opts)=>{calls.push({url,opts});if(url.includes('pf_public_checkin_submit')){attempts++;if(attempts===1)throw new Error('Network interruption');return {ok:true,json:async()=>({id:'FIX-20261113-10001'})};}return {ok:true,json:async()=>[]};};}});
 try{const w=dom.window;for(const[id,v]of Object.entries({fName:'Checkin fixture',fPhone:'2155550199',fDevice:'Test phone',fCode:'1234',fDetails:'Broken screen'}))w.document.getElementById(id).value=v;
 const submit=()=>w.document.getElementById('checkinForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));submit();submit();submit();await new Promise(r=>setTimeout(r,50));assert.match(w.document.getElementById('formErr').textContent,/submission failed/);submit();await new Promise(r=>setTimeout(r,50));
 const submissions=calls.filter(c=>c.url.includes('pf_public_checkin_submit'));assert.equal(submissions.length,2);assert.equal(JSON.parse(submissions[0].opts.body).payload.requestId,JSON.parse(submissions[1].opts.body).payload.requestId);assert.ok(w.document.body.textContent.includes('FIX-20261113-10001'));assert.equal(calls.some(c=>c.url.includes('pf_reserve_')),false);assert.equal(calls.some(c=>c.url.includes('script.google.com')&&c.opts?.method==='POST'),false);
 }finally{dom.window.close();}
});
test('public form accepts email only, refuses neither, and sends the email in lowercase',async()=>{
 const calls=[];const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../site/intake/index.html'),'utf8'),{url:'https://phone-fix-site.vercel.app/intake',runScripts:'dangerously',virtualConsole:new VirtualConsole(),beforeParse(w){Object.defineProperty(w,'crypto',{value:webcrypto});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.fetch=async(url,opts)=>{calls.push({url,opts});if(url.includes('pf_public_checkin_submit'))return {ok:true,json:async()=>({id:'FIX-20261219-10002'})};return {ok:true,json:async()=>[]};};}});
 try{const w=dom.window,d=w.document;for(const[id,v]of Object.entries({fName:'Mail fixture',fDevice:'Test phone',fCode:'1234',fDetails:'Broken screen'}))d.getElementById(id).value=v;
 const submit=async()=>{d.getElementById('checkinForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,50));};
 await submit();assert.match(d.getElementById('formErr').textContent,/phone number or your email/);
 d.getElementById('fEmail').value='not-an-email';await submit();assert.match(d.getElementById('formErr').textContent,/check your email/);
 d.getElementById('fEmail').value=' Mail.Fixture@Example.invalid ';await submit();await submit();await submit();
 const sent=calls.filter(c=>c.url.includes('pf_public_checkin_submit'));assert.equal(sent.length,1);const p=JSON.parse(sent[0].opts.body).payload;assert.equal(p.email,'mail.fixture@example.invalid');assert.equal(p.phone,'');assert.ok(d.body.textContent.includes('FIX-20261219-10002'));
 }finally{dom.window.close();}
});

test('three steps in order: contact, model, problem; each checks its own answers; the 3D phone is told but never needed',async()=>{
 const calls=[],told=[];const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../site/intake/index.html'),'utf8'),{url:'https://phone-fix-site.vercel.app/intake',runScripts:'dangerously',virtualConsole:new VirtualConsole(),beforeParse(w){Object.defineProperty(w,'crypto',{value:webcrypto});w.HTMLElement.prototype.scrollIntoView=()=>{};w.fetch=async(url,opts)=>{calls.push(opts);return {ok:true,json:async()=>({id:'FIX-20261227-0042'})};};}});
 try{const w=dom.window,$=id=>w.document.getElementById(id),at=()=>w.document.body.dataset.step,wait=ms=>new Promise(r=>setTimeout(r,ms)),go=()=>{$('submitBtn').click();return wait(15);},errText=()=>$('formErr').textContent;
  await go();assert.equal(at(),'0');assert.match(errText(),/enter your name/);
  $('fName').value='Maria';$('fPhone').value='2675550100';await go();assert.equal(at(),'1');assert.equal($('stepTitle').textContent,'Which model is it?');
  await go();assert.match(errText(),/device model/);$('fDevice').value='iPhone 13';await go();assert.match(errText(),/passcode/);$('fCode').value='1234';
  w.PhoneFix3D={set:x=>told.push(x)};await go();assert.equal(at(),'2');assert.equal(told.at(-1).step,2);
  await go();assert.match(errText(),/Tap what/);assert.equal(calls.length,0);
  $('backBtn').click();await wait(40);assert.equal(at(),'1');assert.equal($('fCode').value,'1234');await go();
  const chips=[...w.document.querySelectorAll('.chip')];assert.equal(chips.length,10);const pick=t=>chips.find(c=>c.textContent===t).click();
  pick('Back glass broken');pick('Cracked screen');pick('Cracked screen');pick('Battery drains fast');assert.deepEqual([...told.at(-1).issues],['Back glass broken','Battery drains fast']);
  assert.ok(told.every(x=>!('code' in x)),'the passcode never reaches the 3D phone');
  $('fDetails').value='dropped it';$('fPriority').click();assert.match($('submitBtn').textContent,/priority \+\$10/);await go();await wait(30);
  const p=JSON.parse(calls[0].body).payload;assert.equal(p.notes,'Back glass broken, Battery drains fast — dropped it');assert.equal(p.priority,true);assert.equal(p.code,'1234');
  assert.equal($('doneCard').hidden,false);assert.equal($('doneTicket').textContent,'FIX-20261227-0042');assert.equal($('doneTrack').getAttribute('href'),'/track/?t=FIX-20261227-0042');assert.equal(told.at(-1).ticket,'FIX-20261227-0042');
 }finally{dom.window.close();}
});
test('every problem on the page has its own 3D scene',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../site/intake/index.html'),'utf8'),src=fs.readFileSync(path.join(__dirname,'../design-src/phone3d.js'),'utf8'),built=fs.readFileSync(path.join(__dirname,'../site/assets/phone3d.js'),'utf8');
 const chips=[...html.matchAll(/class="chip"[^>]*>([^<]+)</g)].map(m=>m[1]);assert.equal(chips.length,10);for(const c of chips){assert.ok(src.includes(`'${c}'`)||src.includes(`"${c}"`),c);assert.ok(built.includes(c),c);}
});
