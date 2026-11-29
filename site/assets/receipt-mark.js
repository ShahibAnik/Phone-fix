// PAID stamp and DUE stamp box for the customer copy of the 100 x 150 mm label.
// Black only, sized to fit beside the totals without making the label longer.
(function(){
 'use strict';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let paidSvg='';
 function paid(){
  if(paidSvg)return paidSvg;
  let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  let edge='';for(let i=0;i<=360;i++){const a=i*Math.PI/180,r=93+4.5*Math.cos(26*a);edge+=(i?'L':'M')+(100+r*Math.cos(a)).toFixed(2)+','+(100+r*Math.sin(a)).toFixed(2);}
  let specks='';for(let i=0;i<70;i++){const a=rnd()*Math.PI*2,r=rnd()*96;specks+=`<circle cx="${(100+r*Math.cos(a)).toFixed(1)}" cy="${(100+r*Math.sin(a)).toFixed(1)}" r="${(0.5+rnd()*1.7).toFixed(2)}" fill="#000"/>`;}
  paidSvg=`<svg class="pl-paid-stamp" viewBox="0 0 200 200" role="img" aria-label="Paid, thank you">
<defs><mask id="plPaidMask"><rect width="200" height="200" fill="#fff"/>${specks}</mask>
<path id="plPaidTop" d="M 48,100 A 52,52 0 0,1 152,100"/><path id="plPaidBottom" d="M 33,100 A 67,67 0 0,0 167,100"/></defs>
<g mask="url(#plPaidMask)" fill="#000">
<path d="${edge}Z"/><circle cx="100" cy="100" r="84" fill="#fff"/>
<circle cx="100" cy="100" r="78" fill="none" stroke="#000" stroke-width="4"/>
<text font-family="Inter,Arial,sans-serif" font-weight="800" font-size="13.5" letter-spacing="2.2"><textPath href="#plPaidTop" startOffset="50%" text-anchor="middle">-THANK YOU-</textPath></text>
<text font-family="Inter,Arial,sans-serif" font-weight="800" font-size="13.5" letter-spacing="2.2"><textPath href="#plPaidBottom" startOffset="50%" text-anchor="middle">-THANK YOU-</textPath></text>
<text x="100" y="117" text-anchor="middle" font-family="'Alfa Slab One',Rockwell,Georgia,serif" font-size="47" letter-spacing="1">PAID</text>
</g></svg>`;
  return paidSvg;
 }
 // amount: what is still owed. paidLine (optional): e.g. "Paid $50.00" for a partial payment.
 function due(amount,paidLine){return `<div class="pl-due-stamp"><div class="pl-due-word">DUE</div>${paidLine?`<div class="pl-due-paid">${esc(paidLine)}</div>`:''}<div class="pl-due-amt">${paidLine?'Bal ':''}${esc(amount||'')}</div></div>`;}
 window.PhoneFixReceiptMark={paid,due};
})();
