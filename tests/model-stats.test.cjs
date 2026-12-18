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
