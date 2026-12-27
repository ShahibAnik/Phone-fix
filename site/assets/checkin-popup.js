// Customer check-in popup (D035). Shows waiting self check-ins on every page.
// It never takes the keyboard focus, so staff can keep typing where they are.
(function(){
 'use strict';
 const KEY='pf.checkin.minimized';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const api=()=>window.PhoneFixCheckins,can=p=>window.PhoneFixAccess?.can(p);
 const PER_PAGE=5;
 let box,pill,live,page=0,askingId=null,lastHtml='',announced=new Set();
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
   const id=b.closest('[data-checkin]')?.dataset.checkin,act=b.dataset.checkinAct;
   if(act==='minimize'){setMinimized(api().waiting().map(r=>r.id));askingId=null;refresh();}
   else if(act==='page'){page=Number(b.dataset.page);askingId=null;refresh();box.querySelector('.pf-checkin-list').scrollTop=0;}
   else if(act==='accept'){askingId=null;api().accept(id);}
   else if(act==='decline'){askingId=id;refresh();box.querySelector('[data-checkin-act="keep"]')?.focus();}
   else if(act==='keep'){askingId=null;refresh();}
   else if(act==='decline-yes'){askingId=null;api().decline(id);refresh();}
  });
 }
 function card(r){
  const name=esc(r.name||'—');
  return `<article class="pf-checkin-card" data-checkin="${esc(r.id)}"><div class="pf-checkin-top"><strong>${name}</strong><small>${esc(api().since(r.createdAt||Date.now()))}</small></div>
  <p><b>${esc(r.device||'—')}</b> · ${esc(api().contact(r)||'—')}</p><p class="pf-checkin-note">${esc(r.notes||'No issue noted')}</p>
  ${askingId===r.id?'<p class="pf-checkin-ask">Decline this check-in? It will be removed from the queue.</p>':''}<div class="pf-checkin-foot"><p>${r.code?`Passcode: <b>${esc(r.code)}</b>`:''}${api().priority(r)?'<span class="pf-checkin-prio">⭐ Priority +$10</span>':''}</p><div class="pf-checkin-actions">${askingId===r.id?'<button type="button" data-checkin-act="keep">Keep it</button><button type="button" data-checkin-act="decline-yes" class="danger">Yes, decline</button>'
  :`${can('ticket_delete')?`<button type="button" data-checkin-act="decline" aria-label="Decline ${name}">Decline</button>`:''}<button type="button" data-checkin-act="accept" class="primary" aria-label="Accept ${name}">Accept</button>`}</div></div></article>`;
 }
 function markup(list,pages){
  const buttons=pages>1?`<nav class="pf-checkin-pages" aria-label="Check-in pages">${Array.from({length:pages},(_,i)=>`<button type="button" data-checkin-act="page" data-page="${i}"${i===page?' aria-current="page"':''} aria-label="Page ${i+1}">${i+1}</button>`).join('')}</nav>`:'';
  return `<header><b>🔔 ${list.length===1?'New check-in':list.length+' new check-ins'}</b><button type="button" data-checkin-act="minimize" aria-label="Minimize check-ins" title="Minimize">–</button></header><div class="pf-checkin-list">${list.slice(page*PER_PAGE,(page+1)*PER_PAGE).map(card).join('')}</div>${buttons}`;
 }
 function refresh(){
  if(!api())return;if(!box)build();
  const allowed=!window.PhoneFixAccess?.locked&&can('repair_status');
  const list=allowed?api().waiting():[],min=minimized(),busy=!!api().reviewing;
  // One new customer opens the whole waiting list. While the repair box is open the popup steps aside.
  const show=!busy&&list.some(r=>!min.has(r.id));
  const pages=Math.ceil(list.length/PER_PAGE);page=Math.max(0,Math.min(page,pages-1));
  if(!list.some(r=>r.id===askingId))askingId=null;
  box.hidden=!show;
  if(show){
   const html=markup(list,pages);
   if(html!==lastHtml){const top=box.querySelector('.pf-checkin-list')?.scrollTop||0;box.innerHTML=html;lastHtml=html;box.querySelector('.pf-checkin-list').scrollTop=top;}
   const news=list.filter(r=>!announced.has(r.id));if(news.length){news.forEach(r=>announced.add(r.id));live.textContent='New check-in from '+news.map(r=>r.name||'a customer').join(', ');}
  }
  pill.hidden=busy||show||!list.length;
  if(!pill.hidden){const label=`🔔 ${list.length} check-in${list.length===1?'':'s'} waiting`;if(pill.textContent!==label)pill.textContent=label;}
 }
 window.PhoneFixCheckinPopup={refresh};
})();
