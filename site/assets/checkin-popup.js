// Customer check-in popup (D035). Shows waiting self check-ins on every page.
// It never takes the keyboard focus, so staff can keep typing where they are.
(function(){
 'use strict';
 const KEY='pf.checkin.minimized';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const api=()=>window.PhoneFixCheckins,can=p=>window.PhoneFixAccess?.can(p);
 let box,pill,live,shownId=null,asking=false,lastHtml='',announced=new Set();
 // Minimized is remembered per check-in, so a new customer still pops up.
 function minimized(){try{return new Set(JSON.parse(sessionStorage.getItem(KEY)||'[]'));}catch(_){return new Set();}}
 function setMinimized(ids){try{sessionStorage.setItem(KEY,JSON.stringify([...ids]));}catch(_){}}
 function build(){
  box=document.createElement('section');box.id='pfCheckinPopup';box.className='pf-checkin';box.hidden=true;box.setAttribute('aria-label','New customer check-in');
  pill=document.createElement('button');pill.type='button';pill.id='pfCheckinPill';pill.className='pf-checkin-pill';pill.hidden=true;
  live=document.createElement('p');live.className='pf-checkin-live';live.setAttribute('role','status');
  document.body.append(box,pill,live);
  pill.addEventListener('click',()=>{setMinimized([]);refresh();});
  box.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.id==='pfCheckinMin'){setMinimized(api().waiting().map(r=>r.id));asking=false;refresh();}
   else if(b.id==='pfCheckinAccept'){asking=false;api().accept(shownId);}
   else if(b.id==='pfCheckinDecline'){asking=true;refresh();box.querySelector('#pfCheckinKeep')?.focus();}
   else if(b.id==='pfCheckinKeep'){asking=false;refresh();}
   else if(b.id==='pfCheckinDeclineYes'){const id=shownId;asking=false;api().decline(id);refresh();}
  });
 }
 function markup(r,count){
  const priority=api().priority(r);
  return `<header><b>🔔 New check-in</b>${count>1?`<span>1 of ${count}</span>`:''}<button type="button" id="pfCheckinMin" aria-label="Minimize check-in" title="Minimize">–</button></header>
  <div class="pf-checkin-body"><strong>${esc(r.name||'—')}</strong><p>${esc(api().contact(r)||'—')}</p><p><b>${esc(r.device||'—')}</b></p><p class="pf-checkin-note">${esc(r.notes||'No issue noted')}</p>${r.code?`<p>Passcode: <b>${esc(r.code)}</b></p>`:''}${priority?'<p class="pf-checkin-prio">⭐ Priority requested · +$10</p>':''}<p class="pf-checkin-when">Checked in ${esc(api().since(r.createdAt||Date.now()))} · ${esc(r.id)}</p></div>
  ${asking?'<div class="pf-checkin-ask"><p>Decline this check-in? It will be removed from the queue.</p><div class="pf-checkin-actions"><button type="button" id="pfCheckinKeep">Keep it</button><button type="button" id="pfCheckinDeclineYes" class="danger">Yes, decline</button></div></div>'
  :`<div class="pf-checkin-actions">${can('ticket_delete')?'<button type="button" id="pfCheckinDecline">Decline</button>':''}<button type="button" id="pfCheckinAccept" class="primary">Accept</button></div>`}`;
 }
 function refresh(){
  if(!api())return;if(!box)build();
  const allowed=!window.PhoneFixAccess?.locked&&can('repair_status');
  const list=allowed?api().waiting():[],min=minimized(),fresh=list.filter(r=>!min.has(r.id)),busy=!!api().reviewing;
  // While the repair box is open the popup steps aside.
  const show=!busy&&fresh.length>0;
  const next=show?(fresh.find(r=>r.id===shownId)||fresh[0]):null;
  if(!next||next.id!==shownId)asking=false;
  shownId=next?next.id:null;
  box.hidden=!show;
  if(show){const html=markup(next,fresh.length);if(html!==lastHtml){box.innerHTML=html;lastHtml=html;}
   if(!announced.has(next.id)){announced.add(next.id);live.textContent='New check-in from '+(next.name||'a customer');}}
  pill.hidden=busy||show||!list.length;
  if(!pill.hidden){const label=`🔔 ${list.length} check-in${list.length===1?'':'s'} waiting`;if(pill.textContent!==label)pill.textContent=label;}
 }
 window.PhoneFixCheckinPopup={refresh};
})();
