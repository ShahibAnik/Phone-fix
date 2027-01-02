// Opening screen (3 shuffled stories) and page loaders (4 shuffled robots).
// Pure HTML + CSS animations: nothing is downloaded and nothing waits on them.
(function(){
 'use strict';
 const PHONE='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/></svg>';
 const CRACKS=cls=>`<svg class="${cls}" viewBox="0 0 60 110" preserveAspectRatio="none" aria-hidden="true"><path d="M34 40 L20 18 M34 40 L48 12 M34 40 L56 50 M34 40 L10 58 M34 40 L40 76 L30 100 M20 18 L8 10 M48 50 L56 70"/></svg>`;
 const WRENCH='<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#ffd0a5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
 const BRAND=`<div class="pfb-brand"><div class="pfb-mark">${PHONE}</div><b class="pfb-word">phonefix<span>.</span></b><small>Store workspace</small></div>`;

 const BOOT=[
  // 1. A broken phone comes in and gets fixed
  `${BRAND}<div class="pfb-bench"><div class="pfb-phone"><div class="pfb-screen">${CRACKS('pfb-cracks')}<i class="pfb-scan"></i><span class="pfb-ok">✓</span></div><i class="pfb-notch"></i></div><div class="pfb-wrench">${WRENCH}</div><i class="pfb-spark s1"></i><i class="pfb-spark s2"></i><i class="pfb-spark s3"></i></div>
   <div class="pfb-caps"><span class="c1">A broken phone comes in</span><span class="c2">Fixing it…</span><span class="c3">Fixed. Opening your workspace</span></div><div class="pfb-prog"><i></i></div>`,
  // 2. Repair line
  `${BRAND}<div class="pfb-line"><i class="pfb-press"></i><i class="pfb-belt"></i>${[0,-1,-2].map(d=>`<i class="pfb-mini" style="animation-delay:${d}s"><i class="pfb-mini-s" style="animation-delay:${d}s">${CRACKS('pfb-mini-c')}</i></i>`).join('')}</div><div class="pfb-cap">Repair line running</div>`,
  // 6. Heartbeat
  `${BRAND}<div class="pfb-heart-wrap"><div class="pfb-hphone"><div class="pfb-hscreen"><svg class="pfb-ecg" viewBox="0 0 60 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60 H16 L21 50 L25 72 L30 26 L35 84 L39 60 H60"/></svg><b class="pfb-heart">♥</b></div></div></div><div class="pfb-cap">Bringing your workspace to life</div>`
 ];

 const PAGE=[
  // A. Robot with magnifying glass
  `<div class="pfl-robot"><svg class="pfl-bot" viewBox="0 0 160 160" width="150" height="150" aria-hidden="true"><ellipse class="pfl-shadow" cx="62" cy="142" rx="30" ry="5"/><g class="pfl-hover"><line x1="62" y1="12" x2="62" y2="28" stroke="#30251f" stroke-width="3"/><circle class="pfl-ant" cx="62" cy="10" r="5"/><rect x="22" y="40" width="8" height="18" rx="3" fill="#cf4d0c"/><rect x="94" y="40" width="8" height="18" rx="3" fill="#cf4d0c"/><rect x="28" y="28" width="68" height="48" rx="15" fill="#30251f"/><rect x="36" y="37" width="52" height="30" rx="10" fill="#140e0a"/><g class="pfl-eyes"><circle cx="52" cy="52" r="6.5" fill="#ff9b47"/><circle cx="72" cy="52" r="6.5" fill="#ff9b47"/><circle cx="54" cy="50" r="2" fill="#fff"/><circle cx="74" cy="50" r="2" fill="#fff"/></g><rect x="38" y="82" width="48" height="44" rx="12" fill="#cf4d0c"/><circle class="pfl-core" cx="62" cy="100" r="7"/><rect x="48" y="114" width="28" height="4" rx="2" fill="#a73705"/><rect x="26" y="88" width="10" height="26" rx="5" fill="#a73705"/><g class="pfl-arm"><rect x="86" y="86" width="10" height="26" rx="5" fill="#a73705"/><line x1="92" y1="110" x2="104" y2="122" stroke="#30251f" stroke-width="4" stroke-linecap="round"/><circle cx="112" cy="130" r="11" fill="#ffffff66" stroke="#30251f" stroke-width="4"/><circle cx="108" cy="126" r="3" fill="#fff"/></g></g></svg><div class="pfl-recs">${'<div class="pfl-rec"><i></i><div><b></b><em></em></div></div>'.repeat(4)}</div></div>`,
  // C. Scanner drone
  `<div class="pfl-drone"><div class="pfl-d"><i class="pfl-rotor l"></i><i class="pfl-rotor r"></i><i class="pfl-dbody"></i><i class="pfl-beam"></i></div><div class="pfl-grid">${'<i></i>'.repeat(8)}</div></div>`,
  // E. Radar
  `<div class="pfl-radar"><i class="pfl-sweep"></i>${[[68,22,.18],[78,62,.62],[30,72,1.25],[24,30,1.7]].map(([x,y,d])=>`<i class="pfl-blip" style="left:${x}%;top:${y}%;animation-delay:${d}s"></i>`).join('')}</div>`,
  // F. Scanner gate
  `<div class="pfl-gatebox"><i class="pfl-gate"><i class="pfl-laser"></i></i><i class="pfl-belt"></i>${[0,-1,-2].map(d=>`<i class="pfl-file" style="animation-delay:${d}s"><b style="animation-delay:${d}s">✓</b></i>`).join('')}</div>`
 ];

 // Pick a random index, never the same as last time.
 function pick(key,n){
  let last=-1;try{last=Number(localStorage.getItem(key));}catch(_){/* storage blocked */}
  let i=Math.floor(Math.random()*n);
  if(n>1&&i===last)i=(last+1+Math.floor(Math.random()*(n-1)))%n;
  try{localStorage.setItem(key,String(i));}catch(_){/* storage blocked */}
  return i;
 }

 let hideTimer,safety;
 function showBoot(){
  if(window.PhoneFixWorkspace?.ready)return;
  let el=document.getElementById('pfBoot');
  if(!el){el=document.createElement('div');el.id='pfBoot';el.setAttribute('role','status');el.setAttribute('aria-label','Opening your workspace');el.innerHTML=`<div class="pfb-box">${BOOT[pick('pf.anim.boot',BOOT.length)]}</div>`;document.body.prepend(el);}
  clearTimeout(hideTimer);el.classList.remove('out');
  clearTimeout(safety);safety=setTimeout(hideBoot,20000);
 }
 function hideBoot(){
  const el=document.getElementById('pfBoot');if(!el)return;
  clearTimeout(safety);el.classList.add('out');
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>el.remove(),400);
 }
 function page(label){
  const text=String(label||'Loading records').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return `<div class="pf-card pfl-card" role="status" aria-live="polite">${PAGE[pick('pf.anim.page',PAGE.length)]}<div class="pfl-text">${text}<span class="d1">.</span><span class="d2">.</span><span class="d3">.</span></div></div>`;
 }

 window.addEventListener('pf:ready',hideBoot);
 // The PIN screen needs the user, so step aside when it appears.
 new MutationObserver(()=>{if(document.getElementById('pfAccessGate'))hideBoot();}).observe(document.body,{childList:true});
 window.PhoneFixLoaders={showBoot,hideBoot,page,count:{boot:BOOT.length,page:PAGE.length}};
})();
