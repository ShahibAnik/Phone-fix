// Partial payments for repair tickets.
// A ticket keeps `isPaid` (true once fully paid) and a `payments` list:
// [{ amount, method: 'Cash' | 'Card', at: ISO time, by: staff name }].
// Older tickets without a list are either fully paid (isPaid) or fully due.
(function(){
 'use strict';
 const METHODS=['Cash','Card'];
 const r2=n=>Math.round((Number(n)||0)*100)/100;
 const money=n=>'$'+r2(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function total(r){return r2(r&&r.totalAmount!=null&&r.totalAmount!==''?r.totalAmount:r&&r.price);}
 function list(r){return Array.isArray(r&&r.payments)?r.payments.filter(p=>p&&Number(p.amount)>0):[];}
 function paid(r){if(!r)return 0;if(r.isPaid)return total(r);return Math.min(total(r),r2(list(r).reduce((s,p)=>s+Number(p.amount),0)));}
 function balance(r){return Math.max(0,r2(total(r)-paid(r)));}
 function status(r){if(!r)return 'DUE';if(r.isPaid)return 'PAID';const p=paid(r);if(p>0&&total(r)>0&&balance(r)===0)return 'PAID';return p>0?'PARTIAL':'DUE';}
 function sheetStatus(r){const s=status(r);return s==='PARTIAL'?`PARTIAL – ${money(paid(r))} of ${money(total(r))}`:s;}
 function summary(r){return `Paid ${money(paid(r))} · Balance ${money(balance(r))}`;}
 function staff(){const m=window.PhoneFixAccess&&window.PhoneFixAccess.member;return (m&&(m.name||m.email))||'';}
 function entry(amount,method){return {amount:r2(amount),method:METHODS.includes(method)?method:'Cash',at:new Date().toISOString(),by:staff()};}
 // Returns only the fields a payment may change, so the server's payment-only rule accepts it.
 function apply(r,amount,method){
  const a=r2(amount),bal=balance(r);
  if(!(a>0))throw new Error('Enter an amount above $0.00.');
  if(a>bal+0.004)throw new Error(`That is more than the balance of ${money(bal)}.`);
  const payments=[...list(r),entry(a,method)];
  return {payments,isPaid:r2(bal-a)<=0};
 }
 // Payments to store for a brand-new ticket from the intake form.
 function intake(mode,totalAmount,amount,method){
  const t=r2(totalAmount);
  if(mode==='paid')return {isPaid:true,payments:t>0?[entry(t,method)]:[]};
  if(mode==='partial'){
   const a=r2(amount);
   if(!(a>0))throw new Error('Enter the amount paid now, or choose Due.');
   if(a>=t)return {isPaid:true,payments:[entry(t,method)]};
   return {isPaid:false,payments:[entry(a,method)]};
  }
  return {isPaid:false,payments:[]};
 }
 function history(r){return list(r).map(p=>`${money(p.amount)} ${esc(p.method||'Cash')}${p.at?' · '+esc(new Date(p.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):''}${p.by?' · '+esc(p.by):''}`);}

 // "Take payment" window. onSave receives { payments, isPaid } and must persist it.
 function take(r,onSave){
  let d=document.getElementById('pfPayDialog');
  if(!d){d=document.createElement('dialog');d.id='pfPayDialog';d.className='pf-modal pf-pay-modal';document.body.append(d);}
  const bal=balance(r),past=history(r);
  d.innerHTML=`<form method="dialog" id="pfPayForm" class="pf-pay-form">
   <div class="pf-modal-head"><h2>Take payment</h2><button type="button" class="pf-btn" id="pfPayCancel">Cancel</button></div>
   <p class="pf-pay-ticket">${esc(r.id)} · ${esc(r.name||'')}</p>
   <dl class="pf-pay-sum"><div><dt>Total</dt><dd>${money(total(r))}</dd></div><div><dt>Paid so far</dt><dd>${money(paid(r))}</dd></div><div class="bal"><dt>Balance</dt><dd>${money(bal)}</dd></div></dl>
   ${past.length?`<ul class="pf-pay-hist">${past.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
   <label class="pf-edit-field">Amount ($)<input id="pfPayAmount" type="number" inputmode="decimal" min="0.01" step="0.01" max="${bal}" value="${bal.toFixed(2)}" required></label>
   <fieldset class="pf-pay-methods"><legend>Method</legend>${METHODS.map((m,i)=>`<label><input type="radio" name="pfPayMethod" value="${m}" ${i?'':'checked'}> ${m}</label>`).join('')}</fieldset>
   <p class="pf-error" id="pfPayError" role="alert"></p>
   <div class="pf-modal-actions"><button type="submit" class="pf-btn primary" id="pfPaySave">Save payment</button></div>
  </form>`;
  const close=()=>{try{d.close();}catch(_){d.open=false;}};
  d.querySelector('#pfPayCancel').onclick=close;
  d.querySelector('#pfPayForm').onsubmit=e=>{
   e.preventDefault();
   try{
    const patch=apply(r,d.querySelector('#pfPayAmount').value,(d.querySelector('[name=pfPayMethod]:checked')||{}).value);
    onSave(patch);close();
   }catch(err){d.querySelector('#pfPayError').textContent=err.message;}
  };
  if(!d.open){try{d.showModal();}catch(_){d.open=true;}}
  const amt=d.querySelector('#pfPayAmount');amt.focus();amt.select&&amt.select();
  return d;
 }
 window.PhoneFixPayments={METHODS,money,total,paid,balance,status,sheetStatus,summary,apply,intake,history,take};
})();
