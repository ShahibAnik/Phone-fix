import {createPhone} from './phone.js';
const $=id=>document.getElementById(id),PI=Math.PI;
const DESIGNS=[
 {name:'Orange',theme:{font:'Gabarito',metal:'#4a4543',back:'#2b2320',ink:'#21140e',wall:['#bde4f4'],shadow:[1.6,-1.2,-3,.32],
  wide:{all:{s:.97},0:{ry:-.42,rx:.06},1:{ry:.42,rx:.04},2:{ry:-.3,rx:.02},done:{ry:0,s:1.02}},small:{all:{s:1.6,y:-3.3},0:{ry:-.42,rz:.05},1:{ry:.4,rz:-.05},2:{ry:-.32,s:1.02,y:0,rz:.06},done:{s:1.5,y:-3}}}},
 {name:'Repair bench',theme:{font:'"Sofia Sans Condensed"',metal:'#e4e6ea',back:'#f3f4f6',ink:'#fff',wall:['#e2461f'],bench:true,sway:.35,shadow:[.9,-.9,-.9,.55],paint(c,w,h){c.fillStyle='#ff8a3d';c.beginPath();c.arc(w,h,900,0,7);c.fill();c.fillStyle='#ffc23d';c.beginPath();c.arc(w,h,540,0,7);c.fill();},
  wide:{all:{s:.86,rx:-.3},0:{rz:.2},1:{rz:-.1},2:{rz:.08},done:{rz:0,rx:0}},small:{all:{s:1.3,rx:-.3,y:-1.8},0:{rz:.24},1:{rz:-.14},2:{rz:.1,s:1.02,y:0},done:{rx:0,s:1.45,y:-3}}}},
 {name:'Inside the phone',theme:{font:'"Red Hat Display"',metal:'#dfe6ff',back:'#ff7a1f',ink:'#fff',wall:['#0c1f9c'],noFocus:true,sway:.8,shadow:[2,-2,-9,.28],paint(c,w,h){c.fillStyle='#4d7bff';c.beginPath();c.arc(w/2,h*.98,620,0,7);c.fill();},
  wide:{all:{rx:.2,ry:-.95,s:.8},0:{e:.3},1:{e:.62},2:{e:1,s:.74},done:{e:0,ry:0,rx:0,s:1}},small:{all:{rx:.22,ry:-1,s:1.05},0:{e:.3},1:{e:.62},2:{e:1,s:.95},done:{e:0,ry:0,rx:0,s:1.5,y:-3}}}},
 {name:'Toy pack',theme:{font:'"Lilita One"',metal:'#ff4fa0',metalRough:.4,back:'#ff4fa0',ink:'#1a1a6e',wall:['#fff27a'],shadow:[.7,-.8,-2,.4],paint(c,w,h){c.fillStyle='#ff9ccb';for(let y=760;y<h;y+=130)for(let x=(y/130%2)*70;x<w+60;x+=140){c.beginPath();c.arc(x,y,34,0,7);c.fill();}},
  wide:{all:{s:.84},0:{ry:-.32},1:{ry:.36},2:{ry:-.24},done:{ry:0}},small:{all:{s:.88},0:{ry:-.4,rz:.1},1:{ry:.42,rz:-.1},2:{ry:-.3,rz:.08},done:{s:.95}}}},
 {name:'Showroom',theme:{font:'"Instrument Sans"',metal:'#c8bfb4',back:'#d8d0c6',ink:'#fff',wall:['#c9421a'],shadow:[3.2,-2.4,-5,.22],paint(c,w,h){const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#5a1230');g.addColorStop(.5,'#e4521b');g.addColorStop(1,'#ffc46b');c.fillStyle=g;c.fillRect(0,0,w,h);},
  wide:{all:{s:1.12},0:{ry:-.62,rx:.1,rz:.05},1:{ry:PI-.62,rx:.08},2:{ry:.5,rx:.06},done:{ry:0}},small:{all:{s:1.7,y:-3.8},0:{ry:-.6,rz:.08},1:{ry:PI-.55,y:-3.4,s:1.5},2:{ry:.45,s:1.05,y:0},done:{s:1.5,y:-3}}}}];
const TITLES=['How do we reach you?','Which model is it?','What’s wrong with it?'];
let step=0,issues=[],design=0,phone=null;
try{phone=createPhone($('phone3d'));}catch(e){document.body.classList.add('no3d');}
const digits=v=>String(v||'').replace(/\D/g,'').slice(-10);
$('fPhone').addEventListener('input',e=>{const d=digits(e.target.value);e.target.value=d.length<=3?d:d.length<=6?`(${d.slice(0,3)}) ${d.slice(3)}`:`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;});
const sync=()=>phone?.set({step,issues,name:$('fName').value.trim(),device:$('fDevice').value.trim(),time:new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(new Date()).replace(/\s?[AP]M/i,'')});
['fName','fDevice'].forEach(i=>$(i).addEventListener('input',sync));setInterval(sync,20000);
function err(m,f){$('formErr').textContent=m||'';$('formErr').hidden=!m;if(f)$(f).focus();if(m)$('formErr').scrollIntoView({block:'nearest'});}
function paint(n,focus){step=n;err();document.body.dataset.step=n;document.querySelectorAll('.step').forEach(s=>s.hidden=Number(s.dataset.step)!==n);$('stepTitle').textContent=TITLES[n];$('stepCount').textContent=`Step ${n+1} of 3`;$('backBtn').hidden=!n;$('nextBtn').textContent=n===2?($('fPriority').checked?'Check in, priority +$10':'Check in'):'Next';$('scroll').scrollTop=0;sync();if(focus)$('stepTitle').focus({preventScroll:true});}
const checks=[()=>{const p=digits($('fPhone').value),e=$('fEmail').value.trim();if($('fName').value.trim().length<2)return['Please enter your name.','fName'];if(!p&&!e)return['Please enter your phone number or your email so we can reach you.','fPhone'];if(p&&p.length!==10)return['Please enter a 10-digit mobile number, or leave it empty and use your email.','fPhone'];if(e&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e))return['Please check your email address (for example name@gmail.com).','fEmail'];},
 ()=>{if($('fDevice').value.trim().length<2)return['Please enter your device model, for example iPhone 13.','fDevice'];if(!$('fCode').value.trim())return['Please enter the device passcode so the technician can test the repair.','fCode'];},
 ()=>{if(!issues.length&&!$('fDetails').value.trim())return['Tap what’s wrong with the device, or write a short note.'];}];
$('checkinForm').addEventListener('submit',e=>{e.preventDefault();const b=checks[step]();if(b)return err(...b);if(step<2)return paint(step+1,true);
 const id='FIX-'+new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date()).replaceAll('-','')+'-0012';document.body.classList.add('is-done');$('stepTitle').textContent='You’re checked in';$('stepCount').textContent='';$('doneTicket').textContent=id;$('donePrio').hidden=!$('fPriority').checked;phone?.set({ticket:id,issues:[]});$('stepTitle').focus({preventScroll:true});});
$('backBtn').addEventListener('click',()=>paint(step-1,true));
$('againBtn').addEventListener('click',()=>{$('checkinForm').reset();issues=[];document.querySelectorAll('.chip').forEach(c=>{c.classList.remove('on');c.setAttribute('aria-pressed','false');});document.body.classList.remove('is-done');phone?.set({ticket:''});$('prioBox').classList.remove('on');paint(0,true);});
$('issueChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const v=b.textContent.trim(),on=!issues.includes(v);issues=on?[...issues,v]:issues.filter(x=>x!==v);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);err();sync();if(on)phone?.look(v);});
$('fPriority').addEventListener('change',e=>{$('prioBox').classList.toggle('on',e.target.checked);$('nextBtn').textContent=e.target.checked?'Check in, priority +$10':'Check in';});
async function pick(n){design=n;const d=DESIGNS[n];document.body.dataset.design=n+1;document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.pick)===n));$('pickName').textContent=`${n+1}. ${d.name}`;history.replaceState(null,'','?design='+(n+1));phone?.theme(d.theme);try{await Promise.all([document.fonts.load(`800 40px ${d.theme.font}`),document.fonts.load(`600 40px ${d.theme.font}`)]);}catch(_){}if(design===n)phone?.theme(d.theme);}
document.querySelector('.picker').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)pick(Number(b.dataset.pick));});
paint(0);pick(Math.max(0,Math.min(4,(Number(new URLSearchParams(location.search).get('design'))||1)-1)));
