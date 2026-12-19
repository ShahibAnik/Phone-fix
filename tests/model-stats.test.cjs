const {test}=require('node:test');const assert=require('node:assert/strict');
const M=require('../site/assets/model-stats.js');
const DAY=86400000,now=Date.UTC(2026,11,18,12);
const t=(device,subtotal,daysAgo,extra)=>Object.assign({id:'T'+Math.random(),device,subtotal,price:subtotal*1.08,createdAt:now-daysAgo*DAY},extra||{});

test('before-tax price uses subtotal, else removes 8% tax unless the ticket was not taxed',()=>{
 assert.equal(M.priceBeforeTax({subtotal:100,price:108}),100);
 assert.equal(M.priceBeforeTax({price:108}),100);
 assert.equal(M.priceBeforeTax({price:90,isTaxable:false}),90);
 assert.equal(M.priceBeforeTax({}),0);
});

test('models group across spellings, show the most used spelling, and sort most / least fixed',()=>{
 const recs=[t('iPhone 13',120,1),t('iphone13',120,2),t('IPHONE 13 ',100,3),t('Pixel 7',80,1),t('Galaxy S22',150,1),t('Galaxy S22',150,2),{device:''},null];
 const list=M.groupModels(recs,'all',now);
 assert.equal(list.length,3);
 const most=M.sortModels(list,'most').map(g=>[g.name,g.count]);
 assert.deepEqual(most,[['iPhone 13',3],['Galaxy S22',2],['Pixel 7',1]]);
 assert.deepEqual(M.sortModels(list,'least').map(g=>g.name),['Pixel 7','Galaxy S22','iPhone 13']);
});

test('period filters by ticket date',()=>{
 const recs=[t('Pixel 7',80,5),t('Pixel 7',80,45),t('Pixel 7',80,400)];
 const c=p=>(M.groupModels(recs,p,now)[0]||{count:0}).count;
 assert.equal(c('30'),1);assert.equal(c('90'),2);assert.equal(c('all'),3);
});

test('stats: average, most common price (tie goes to most recent), range, unpriced tickets left out of prices',()=>{
 const s=M.modelStats([t('X',120,1),t('X',120,2),t('X',100,3),t('X',100,0.5),t('X',150,9),t('X',0,1)]);
 assert.equal(s.count,6);assert.equal(s.priced,5);assert.equal(s.unpriced,1);
 assert.equal(s.average,118);assert.equal(s.min,100);assert.equal(s.max,150);assert.equal(s.total,590);
 assert.equal(s.common,100,'120 and 100 both twice; 100 was charged most recently');assert.equal(s.commonN,2);
 assert.deepEqual(s.prices.map(p=>[p.price,p.n]),[[100,2],[120,2],[150,1]]);
});

test('old records: amounts parsed as typed, summaries merge into current models and count as old',()=>{
 assert.equal(M.oldPaid('$1,200'),1200);assert.equal(M.oldPaid(' 89.99 '),89.99);assert.equal(M.oldPaid('cash'),null);assert.equal(M.oldPaid(''),null);
 const old=M.summarizeOld([{date:'2025-01-02',device:'iPhone 11',paid:'90'},{date:'2026-03-09',device:'iphone11',paid:'$70'},{date:'2024-01-01',device:'LG Stylo 6',paid:''},{date:'2024-01-01',device:'',paid:'5'}]);
 assert.deepEqual(old.map(m=>[m.key,m.name,m.count]).sort(),[['iphone11','iPhone 11',2],['lgstylo6','LG Stylo 6',1]].sort());
 assert.deepEqual(M.summarizeOld([{date:'2025-01-02',device:'iPhone 11',paid:'90'},{date:'2026-03-09',device:'iPhone 11',paid:'70'}],'2026-01-01')[0].count,1,'period start');
 const list=M.groupModels([t('IPHONE 11',100,1),t('iPhone 11',100,2)],'all',now,old);
 const i11=list.find(g=>g.key==='iphone11'),lg=list.find(g=>g.key==='lgstylo6');
 assert.equal(i11.name,'iPhone 11');assert.equal(i11.count,4);assert.equal(i11.stats.oldCount,2);assert.equal(i11.stats.priced,4);assert.equal(i11.stats.average,90);assert.equal(i11.stats.common,100);assert.equal(i11.stats.min,70);
 assert.equal(lg.name,'LG Stylo 6');assert.equal(lg.count,1);assert.equal(lg.stats.priced,0);assert.equal(lg.stats.unpriced,1);
 assert.equal(M.periodFrom('all',now),null);assert.match(M.periodFrom('30',now),/^2026-11-1[89]$/);
});

test('clean names merge shorthand across current and old records and keep every old spelling for history',()=>{
 const old=M.summarizeOld([{date:'2025-01-02',device:'ip 13 pm',paid:'200'},{date:'2025-02-02',device:'ip13pm',paid:'200'},{date:'2025-03-02',device:'13 pmx',paid:'180'}]);
 const list=M.groupModels([t('iPhone 13 Pro Max',190,1),t('IP 13 PM',190,2)],'all',now,old);
 assert.equal(list.length,1);const g=list[0];
 assert.equal(g.name,'iPhone 13 Pro Max');assert.equal(g.count,5);assert.equal(g.stats.oldCount,3);
 assert.deepEqual(g.oldKeys.sort(),['13pmx','ip13pm']);
});

test('calendar range: both ends included, blank end open, old rows filtered the same way',()=>{
 const d=n=>{const x=new Date(now-n*DAY);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
 const recs=[t('Pixel 7',80,2),t('Pixel 7',80,10),t('Pixel 7',80,40)];
 const cnt=p=>(M.groupModels(recs,p,now)[0]||{count:0}).count;
 assert.equal(cnt('custom:'+d(10)+':'+d(2)),2);assert.equal(cnt('custom:'+d(40)+':'),3);assert.equal(cnt('custom::'+d(10)),2);assert.equal(cnt('custom:'+d(2)+':'+d(2)),1);
 const r=M.periodRange('custom:2026-03-01:2026-03-09',now);assert.equal(r.from,'2026-03-01');assert.equal(r.to,'2026-03-09');
 assert.deepEqual(M.summarizeOld([{date:'2026-02-28',device:'x1',paid:'1'},{date:'2026-03-01',device:'x1',paid:'1'},{date:'2026-03-09',device:'x1',paid:'1'},{date:'2026-03-10',device:'x1',paid:'1'}],'2026-03-01','2026-03-09')[0].count,2);
});
