const{test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const{JSDOM,VirtualConsole}=require('/tmp/phonefix-test-tools/node_modules/jsdom');
const html=fs.readFileSync(path.join(__dirname,'../site/track/index.html'),'utf8');
function boot(url,reply){const calls=[];const dom=new JSDOM(html,{url,runScripts:'dangerously',virtualConsole:new VirtualConsole(),beforeParse(w){w.scrollTo=()=>{};w.fetch=async(u,o)=>{calls.push({u,o});return{ok:true,json:async()=>reply(JSON.parse(o.body))};};}});return{dom,calls,w:dom.window,d:dom.window.document};}
const tick=()=>new Promise(r=>setTimeout(r,30));
const submit=async(w,d)=>{d.getElementById('trackForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();};
test('track page fills the ticket from the link, asks the server, and shows status and balance',async()=>{
 const{dom,calls,w,d}=boot('https://phonefixpenrose.vercel.app/track/?t=fix-20261219-0013',()=>({ok:true,ticket:'FIX-20261219-0013',device:'iPhone 13',stage:'fixing',readyByLabel:'1899-12-30T22:56:00.000Z',readyBy:new Date().setHours(16,30,0,0),deliveredAt:'',total:108,balance:58}));
 try{assert.equal(d.getElementById('tTicket').value,'FIX-20261219-0013');
 await submit(w,d);assert.equal(calls.length,0);assert.match(d.getElementById('trackErr').textContent,/phone number or the email/);
 d.getElementById('tContact').value='(215) 555-0101';await submit(w,d);
 assert.equal(calls.length,1);assert.match(calls[0].u,/\/rest\/v1\/rpc\/pf_track_repair$/);
 assert.deepEqual(JSON.parse(calls[0].o.body),{p_ticket:'FIX-20261219-0013',p_contact:'(215) 555-0101'});
 assert.equal(d.getElementById('trackResult').hidden,false);assert.equal(d.getElementById('trackCard').hidden,true);
 assert.equal(d.getElementById('rBig').textContent,'Your device is being fixed.');assert.equal(d.getElementById('rSub').textContent,'Estimated ready by 4:30 PM.');assert.doesNotMatch(d.getElementById('trackResult').textContent,/1899/);
 assert.match(d.getElementById('rMoney').textContent,/Total\$108\.00/);assert.equal(d.querySelector('#rMoney .due b').textContent,'$58.00');assert.match(d.getElementById('rMoney').textContent,/Already paid−\$50\.00/);assert.doesNotMatch(d.getElementById('rMoney').textContent,/Priority|Tax/,'no lines are guessed');assert.equal(d.querySelector('a[href="/"]'),null,'no staff sign-in link');
 assert.equal(d.querySelector('.tr-step.now').textContent,'Fixing');assert.equal(d.querySelectorAll('.tr-step.done').length,1);
 assert.equal(d.getElementById('rReady').hidden,true);
 d.getElementById('refreshBtn').click();await tick();assert.equal(calls.length,2);
 assert.equal(w.localStorage.length,0);// the contact is never stored
 }finally{dom.window.close();}
});
test('track page shows ready, paid in full and the refusal message',async()=>{
 let reply={ok:true,ticket:'FIX-2',device:'Galaxy S22',stage:'ready',total:64.8,balance:0};
 const{dom,w,d}=boot('https://phonefixpenrose.vercel.app/track/',()=>reply);
 try{d.getElementById('tTicket').value='FIX-2';d.getElementById('tContact').value='mail@example.invalid';await submit(w,d);
 assert.match(d.getElementById('rBig').textContent,/Ready for pickup/);assert.equal(d.getElementById('rReady').hidden,false);assert.match(d.getElementById('rMoney').textContent,/Paid in full/);
 assert.equal(d.querySelectorAll('.tr-step.done').length,2);
 reply={ok:false,error:'We couldn\'t find a repair with that ticket number and phone or email.'};
 d.getElementById('otherBtn').click();assert.equal(d.getElementById('tTicket').value,'');
 d.getElementById('tTicket').value='FIX-9';d.getElementById('tContact').value='2155550101';await submit(w,d);
 assert.equal(d.getElementById('trackResult').hidden,true);assert.equal(d.getElementById('trackErr').hidden,false);assert.match(d.getElementById('trackErr').textContent,/couldn't find/);
 }finally{dom.window.close();}
});
test('track page never names the storage provider on screen and preview mode sends nothing',async()=>{
 const{dom,calls,w,d}=boot('https://phonefixpenrose.vercel.app/track/?preview=1&stage=picked_up',()=>({}));
 try{d.getElementById('tTicket').value='FIX-1';d.getElementById('tContact').value='2155550101';await submit(w,d);
 assert.equal(calls.length,0);assert.match(d.getElementById('rBig').textContent,/picked up/);assert.equal(d.querySelectorAll('.tr-step.done').length,4);
 const shown=d.body.cloneNode(true);shown.querySelectorAll('script,style').forEach(n=>n.remove());assert.doesNotMatch(shown.textContent,/supabase/i);
 }finally{dom.window.close();}
});
test('self check-in confirmation links to tracking with the new ticket number',()=>{
 const s=fs.readFileSync(path.join(__dirname,'../site/intake/index.html'),'utf8');
 assert.match(s,/id="doneTrack" href="\/track\/" target="_blank" rel="noopener"/);assert.match(s,/>Track your repair</);
 assert.match(s,/\$\('doneTrack'\)\.href = '\/track\/\?t=' \+ encodeURIComponent\(ticketId/);
});
test('track page never shows a Sheet date as the ready-by time',async()=>{
 const{dom,w,d}=boot('https://phonefixpenrose.vercel.app/track/?t=FIX-1',()=>({ok:true,ticket:'FIX-1',device:'iPhone 13',stage:'queued',readyByLabel:'1899-12-30T22:56:00.000Z',readyBy:0,total:0,balance:0}));
 try{d.getElementById('tContact').value='2155550101';await submit(w,d);assert.doesNotMatch(d.getElementById('rSub').textContent,/1899|Estimated/);}finally{dom.window.close();}
});
test('the 3D phone gets the stage, device and ticket end, never the phone number or email',async()=>{
 const told=[];const{dom,w,d}=boot('https://phonefixpenrose.vercel.app/track/?t=FIX-20261227-0042',()=>({ok:true,ticket:'FIX-20261227-0042',device:'iPhone 13',stage:'fixing',total:0,balance:0}));
 try{w.PhoneFix3D={set:x=>told.push(x)};w.dispatchEvent(new w.Event('pf:phone3d'));assert.equal(told.at(-1).track,'search');
 d.getElementById('tContact').value='2155550101';await submit(w,d);assert.equal(told.at(-1).track,'fixing');assert.equal(told.at(-1).tag,'0042');assert.equal(told.at(-1).again,false);
 d.getElementById('refreshBtn').click();await tick();assert.equal(told.at(-1).again,true);assert.doesNotMatch(JSON.stringify(told),/2155550101/);
 const src=fs.readFileSync(path.join(__dirname,'../design-src/phone3d.js'),'utf8');for(const k of ['search','queued','fixing','ready','picked_up'])assert.match(src,new RegExp('\\n  '+k+':\\{d:'));
 }finally{dom.window.close();}
});
test('price breakdown: priority only when it was charged, tax line, and paid, partly paid or unpaid',async()=>{
 const base={ok:true,ticket:'FIX-20261228-0012',device:'iPhone 13',stage:'ready',deliveredAt:'',total:129.6,balance:129.6,paid:0,subtotal:120,tax:9.6,fixingPrice:110,priorityFee:10};let reply=base;
 const{dom,w,d}=boot('https://phonefixpenrose.vercel.app/track/?t=FIX-20261228-0012',()=>reply);
 try{d.getElementById('tContact').value='2155550101';const show=async x=>{reply={...base,...x};d.getElementById('trackResult').hidden?await submit(w,d):(d.getElementById('refreshBtn').click(),await tick());return [...d.querySelectorAll('#rMoney .tr-line')].map(e=>e.textContent);};
 assert.deepEqual(await show({}),['Fixing price$110.00','Priority fee$10.00','Tax (8%)$9.60','Total$129.60','Left to pay$129.60']);assert.equal(d.getElementById('receiptBtn').hidden,false);
 assert.deepEqual((await show({balance:79.6,paid:50})).slice(-2),['Already paid−$50.00','Left to pay$79.60']);
 assert.deepEqual((await show({balance:0,paid:129.6})).slice(-2),['Total$129.60','Paid in full$129.60']);
 assert.deepEqual((await show({fixingPrice:null,priorityFee:null})).slice(0,2),['Repair price$120.00','Tax (8%)$9.60']);
 assert.deepEqual(await show({total:0,balance:0}),[]);assert.match(d.getElementById('rMoney').textContent,/confirmed at the counter/);assert.equal(d.getElementById('receiptBtn').hidden,true);
 const src=fs.readFileSync(path.join(__dirname,'../site/track/index.html'),'utf8');assert.match(src,/text\('Unofficial receipt'/);assert.match(src,/Not proof of payment/);
 }finally{dom.window.close();}
});
