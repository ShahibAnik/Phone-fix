// Local PostgreSQL only (pglite). Fictional data only. Checks database/track-repair.sql.
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const {PGlite}=require('/tmp/phonefix-sql-tests/node_modules/@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
async function setup(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema phonefix_private;
 create table public.pf_records(store_id text,kind text,record_id text,data jsonb,deleted boolean default false);
 create table phonefix_private.public_checkins(request_id uuid primary key,phone text,email text,input jsonb,record jsonb,created_at timestamptz default now(),sheet_sent_at timestamptz);`);
 const sql=fs.readFileSync(path.join(root,'database/track-repair.sql'),'utf8').replace(/notify pgrst[^;]*;/,'');
 await db.exec(sql);await db.exec(sql);// safe to run twice
 const rec=(id,d,deleted=false)=>db.query("insert into public.pf_records values('philadelphia','repairs',$1,$2::jsonb,$3)",[id,JSON.stringify({id,...d}),deleted]);
 await rec('FIX-1',{phone:'(215) 555-0101',email:'',device:'iPhone 13',code:'9999',notes:'secret note',fixedBy:'Tech',name:'Fixture',queueStatus:'progress',readyByLabel:'4:30 PM',readyBy:1797000000000,totalAmount:'108',price:'108',payments:[{amount:'50'},{amount:'-5'}]});
 await rec('FIX-2',{phone:'',email:'mail@example.invalid',device:'Galaxy S22',queueStatus:'ready',price:'64.80',isPaid:true});
 await rec('FIX-3',{phone:'2155550103',device:'iPad 9',isDelivered:true,deliveredAt:'2026-12-18T15:00:00Z',price:'',queueStatus:'ready'});
 await rec('FIX-4',{phone:'2155550104',device:'Pixel 7',selfIntake:true,queueStatus:'queued'});
 await rec('FIX-5',{phone:'2155550105',device:'Gone'},true);
 await db.query("insert into phonefix_private.public_checkins(request_id,phone,input,record) values('00000000-0000-4000-8000-000000000001','2155550106','{}',$1::jsonb)",[JSON.stringify({id:'FIX-6',phone:'2155550106',email:'',device:'Moto G',code:'1111'})]);
 await db.query("insert into phonefix_private.public_checkins(request_id,phone,input,record) values('00000000-0000-4000-8000-000000000005','2155550105','{}',$1::jsonb)",[JSON.stringify({id:'FIX-5',phone:'2155550105',device:'Gone'})]);
 return db;
}
const track=async(db,t,c)=>(await db.query('select public.pf_track_repair($1,$2) j',[t,c])).rows[0].j;
test('tracking returns only status fields for a matching phone or email',async()=>{const db=await setup();try{
 const a=await track(db,' fix-1 ','215-555-0101');
 assert.deepEqual(a,{ok:true,ticket:'FIX-1',device:'iPhone 13',stage:'fixing',readyByLabel:'4:30 PM',readyBy:1797000000000,deliveredAt:'',total:108,balance:58,paid:50,subtotal:null,tax:null,fixingPrice:null,priorityFee:null});
 const txt=JSON.stringify(a);for(const bad of ['9999','secret','Tech','Fixture','555'])assert.ok(!txt.includes(bad),bad);
 const b=await track(db,'FIX-2','  MAIL@example.invalid ');assert.equal(b.stage,'ready');assert.equal(b.balance,0);assert.equal(b.total,64.8);
 const c=await track(db,'FIX-3','+1 215 555 0103');assert.equal(c.stage,'picked_up');assert.equal(c.deliveredAt,'2026-12-18T15:00:00Z');assert.equal(c.total,0);
 assert.equal((await track(db,'FIX-4','2155550104')).stage,'checked_in');
 const p=await track(db,'FIX-6','2155550106');assert.equal(p.stage,'checked_in');assert.equal(p.device,'Moto G');assert.ok(!JSON.stringify(p).includes('1111'));
}finally{await db.close();}});
test('wrong contact, unknown and deleted tickets get the same refusal, and tries are limited',async()=>{const db=await setup();try{
 const wrong=await track(db,'FIX-1','2155550999'),none=await track(db,'FIX-404','2155550101'),gone=await track(db,'FIX-5','2155550105');
 assert.equal(wrong.ok,false);assert.equal(wrong.error,none.error);assert.equal(gone.error,none.error);
 assert.equal((await track(db,'FIX-2','2155550101')).ok,false);// email-only ticket cannot match an empty phone
 assert.equal((await track(db,'FIX-1','')).ok,false);
 for(let i=0;i<7;i++)await track(db,'FIX-1','2155550999');
 const locked=await track(db,'FIX-1','2155550101');assert.equal(locked.ok,false);assert.match(locked.error,/Too many tries/);
 assert.equal((await track(db,'FIX-2','mail@example.invalid')).ok,true);// other tickets unaffected
 const anon=await db.query("select has_function_privilege('anon','public.pf_track_repair(text,text)','execute') a, has_table_privilege('anon','phonefix_private.track_attempts','select') b");
 assert.equal(anon.rows[0].a,true);assert.equal(anon.rows[0].b,false);
}finally{await db.close();}});
test('price lines are sent only when they add up to the total',async()=>{const db=await setup();try{
 const add=(id,d)=>db.query("insert into public.pf_records values('philadelphia','repairs',$1,$2::jsonb,false)",[id,JSON.stringify({id,phone:'2155550110',...d})]);
 const lines=async id=>{const{subtotal,tax,fixingPrice,priorityFee,paid,balance}=await track(db,id,'2155550110');return[fixingPrice,priorityFee,subtotal,tax,paid,balance];};
 await add('FIX-P1',{totalAmount:129.6,subtotal:120,taxAmount:9.6,fixingPrice:110,priorityFee:10,payments:[{amount:50}]});assert.deepEqual(await lines('FIX-P1'),[110,10,120,9.6,50,79.6]);
 await add('FIX-P2',{totalAmount:108,subtotal:100,taxAmount:8,fixingPrice:100,priorityFee:0,priority:true,isPaid:true});assert.deepEqual(await lines('FIX-P2'),[null,null,100,8,108,0]);
 await add('FIX-P3',{totalAmount:140.4,subtotal:130,taxAmount:10.4,fixingPrice:110,priorityFee:10});assert.deepEqual(await lines('FIX-P3'),[null,null,130,10.4,0,140.4]);
 await add('FIX-P4',{totalAmount:200,subtotal:100,taxAmount:8,fixingPrice:90,priorityFee:10});assert.deepEqual(await lines('FIX-P4'),[null,null,null,null,0,200]);
 await add('FIX-P5',{totalAmount:50,subtotal:50,taxAmount:0});assert.deepEqual(await lines('FIX-P5'),[null,null,50,0,0,50]);
}finally{await db.close();}});
