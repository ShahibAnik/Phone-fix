/* Old Records (before Aug 2026): read-only lookup of the old shop's repair log.
   Each row shows the repair date, customer name, phone model, what was fixed and the amount paid.
   Shown below current results when staff search history by phone or type a phone at intake.
   Rows are plain text: no edit, delete or ticket buttons, and nothing is ever written back. */
(function(){
  'use strict';
  var TITLE='Old Records (before Aug 2026)';
  var PREVIEW=new URLSearchParams(location.search).get('preview')==='1';
  // Fictional rows for the sample workspace (?preview=1), which never reads live data.
  var SAMPLE={'2155550142':[
    {date:'2026-05-18',name:'Jordan',device:'iPhone 13',service:'Screen\nclear protector added',paid:'110'},
    {date:'2025-11-02',name:'Jordan',device:'iPhone 13',service:'Battery',paid:'70'},
    {date:'2024-03-09',name:'Jordan',device:'Galaxy A14',service:'Charging port',paid:''}
  ]};
  var cache={};

  function phone10(v){
    var s=String(v==null?'':v).trim();
    // Only treat the box as a phone search when it holds nothing but phone characters.
    if(!s||/[^\d\s().+\-]/.test(s))return '';
    var d=s.replace(/\D/g,'');
    if(d.length===11&&d.charAt(0)==='1')d=d.slice(1);
    return d.length===10?d:'';
  }
  function money(p){var s=String(p==null?'':p).trim();if(!s)return '—';var n=Number(s);return isFinite(n)?'$'+n.toFixed(2):'$'+s;}
  function niceDate(iso){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');if(!m)return iso||'';var d=new Date(+m[1],+m[2]-1,+m[3]);return d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});}

  function lookup(p){
    if(cache[p])return cache[p];
    if(PREVIEW){var rows=SAMPLE[p]||[];return cache[p]=Promise.resolve({ok:true,phone:p,count:rows.length,rows:rows});}
    // Signed-in request; the server checks the customer history permission (database/legacy-repairs.sql).
    cache[p]=window.PhoneFixAuth.request('/rest/v1/rpc/pf_legacy_lookup',{method:'POST',body:JSON.stringify({p_phone:p})}).then(function(j){if(!j||!j.ok)throw new Error('Lookup failed');return j;});
    cache[p].catch(function(){delete cache[p];});
    return cache[p];
  }

  // Same rule as the server: only staff who may view customer history see old records.
  function allowed(){if(PREVIEW)return true;var A=window.PhoneFixAccess;return !!(window.PhoneFixAuth&&A&&!A.locked&&A.can('customer_history_view'));}

  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}

  function panel(id,place){
    var box=document.getElementById(id);
    if(!box){box=el('section','old-records');box.id=id;box.hidden=true;box.setAttribute('aria-live','polite');place(box);}
    return box;
  }
  function head(box,countText){
    box.textContent='';
    var h=el('div','or-head');h.appendChild(el('span','or-title',TITLE));
    if(countText!=null)h.appendChild(el('span','or-count',countText));
    box.appendChild(h);
  }
  function render(box,data){
    if(!data.count){box.hidden=true;box.textContent='';return;}
    head(box,data.count+(data.count===1?' visit':' visits'));
    var list=el('ol','or-list');
    data.rows.forEach(function(r){
      var li=el('li','or-row');
      li.appendChild(el('span','or-date',niceDate(r.date)));
      li.appendChild(el('span','or-name',r.name||'—'));
      li.appendChild(el('span','or-device',r.device||'—'));
      li.appendChild(el('span','or-service',r.service||'—'));
      li.appendChild(el('span','or-paid',money(r.paid)));
      list.appendChild(li);
    });
    box.appendChild(list);
    box.hidden=false;
  }

  function watch(input,box){
    var seq=0;
    function run(){
      var my=++seq,p=phone10(input.value);
      if(!p||!allowed()){box.hidden=true;box.textContent='';return;}
      head(box,'Looking up…');box.hidden=false;
      lookup(p).then(function(d){if(my===seq)render(box,d);},function(){
        if(my!==seq)return;head(box,null);box.appendChild(el('p','or-note','Old records could not be loaded. Try again in a moment.'));
      });
    }
    var t;input.addEventListener('input',function(){clearTimeout(t);t=setTimeout(run,250);});
    input.addEventListener('change',run);
    if(input.value)run();
  }

  function start(){
    var search=document.getElementById('searchHistory');
    if(search){
      var after=document.getElementById('emptyState')||document.getElementById('historyMobileList');
      watch(search,panel('oldRecordsHistory',function(b){after.parentNode.insertBefore(b,after.nextSibling);}));
    }
    var phone=document.getElementById('custPhone');
    if(phone){
      // Below the phone/name row, so the field the staff member is typing in never moves.
      var row=phone.closest('.field-row')||phone.parentNode;
      watch(phone,panel('oldRecordsIntake',function(b){row.parentNode.insertBefore(b,row.nextSibling);}));
    }
  }
  window.PhoneFixOldRecords={phone10:phone10};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
