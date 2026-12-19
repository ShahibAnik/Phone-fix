// Local PostgreSQL only: npm install --prefix /tmp/phonefix-sql-tests @electric-sql/pglite. Fictional rows only.
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const {PGlite}=require('/tmp/phonefix-sql-tests/node_modules/@electric-sql/pglite');
const root=path.resolve(__dirname,'..');const M=require('../site/assets/model-stats.js');
const OWNER='00000000-0000-0000-0000-000000000001',MANAGER='00000000-0000-0000-0000-000000000005',VIEWER='00000000-0000-0000-0000-000000000003',GONE='00000000-0000-0000-0000-000000000004';
async function setup(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema phonefix_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.pf_members(user_id uuid,store_id text default 'philadelphia',role text,team_role text,permissions text[],revoked_at timestamptz);
 grant usage on schema auth,phonefix_private to authenticated,anon;
 insert into public.pf_members(user_id,role,team_role,permissions,revoked_at) values
  ('${OWNER}','owner',null,null,null),('${MANAGER}','employee','manager','{history_edit}',null),('${VIEWER}','employee',null,'{history_edit,costs_view}',null),('${GONE}','owner',null,null,now());
 create function phonefix_private.can(perm text) returns boolean language sql stable as $$select true$$;`);
 await db.exec(fs.readFileSync(path.join(root,'database/legacy-repairs.sql'),'utf8'));
 await db.exec(fs.readFileSync(path.join(root,'database/legacy-model-stats.sql'),'utf8'));
 await db.exec(fs.readFileSync(path.join(root,'database/legacy-model-stats.sql'),'utf8')); // re-run is safe
 await db.exec(`insert into phonefix_private.legacy_repairs(row_no,phone,name,repair_date,device,service,paid) values
  (1,'5550001111','Ann','2025-01-02','iPhone 11','Screen','90'),
  (2,'5550002222','Ben','2026-03-09','iphone11','Battery','$70'),
  (3,'5550003333','Cy','2026-03-10','IPHONE 11 ','Screen','90.00'),
  (4,'5550004444','Di','2026-08-02','iPhone 11','Screen','95'),
  (5,null,'Walk-in','2024-05-05','Pixel 7','LCD','1,200'),
  (6,'5550005555','Ed','2024-01-15','Pixel 7','Screen','paid cash'),
  (7,'5550006666','Fa','2024-01-16','','Screen','40')`);
 return db;
}
async function as(db,user,sql,params){
 await db.exec(`reset role;select set_config('request.jwt.claim.sub','${user||''}',false);set role ${user?'authenticated':'anon'};`);
 try{return await db.query(sql,params);}finally{await db.exec('reset role;');}
}
const stats=(db,u,from,to)=>as(db,u,'select public.pf_legacy_model_stats($1,$2) r',[from||null,to||null]).then(x=>x.rows[0].r);
const hist=(db,u,k,from,to)=>as(db,u,'select public.pf_legacy_model_history($1::text[],$2,$3) r',[Array.isArray(k)?k:[k],from||null,to||null]).then(x=>x.rows[0].r);

test('local PostgreSQL: old model stats group spellings, parse amounts, honour cutoff and period, owner/manager only',async()=>{
 const db=await setup();try{
  const r=await stats(db,OWNER);
  assert.deepEqual(r.models,[
   {key:'iphone11',name:'iPhone 11',count:3,prices:[[90,2,'2026-03-10'],[70,1,'2026-03-09']]},
   {key:'pixel7',name:'Pixel 7',count:2,prices:[[1200,1,'2024-05-05']]}]);
  assert.equal(M.modelKey('IPHONE 11 '),'iphone11','website and database use the same raw key');
  assert.deepEqual((await stats(db,MANAGER,'2026-01-01')).models.map(m=>[m.key,m.count]),[['iphone11',2]]);
  const h=await hist(db,OWNER,'iPhone 11');assert.equal(h.count,3);assert.deepEqual(h.rows.map(x=>x.date),['2026-03-10','2026-03-09','2025-01-02']);
  for(const row of h.rows)assert.deepEqual(Object.keys(row).sort(),['date','device','name','paid','service'],'no phone numbers');
  assert.equal((await hist(db,OWNER,'pixel7','2024-05-01')).count,1);
  assert.deepEqual((await stats(db,OWNER,'2026-03-01','2026-03-09')).models.map(m=>[m.key,m.count]),[['iphone11',1]],'calendar range, both ends included');
  assert.deepEqual((await hist(db,OWNER,'iphone11',null,'2026-03-09')).rows.map(r=>r.date),['2026-03-09','2025-01-02']);
  await assert.rejects(hist(db,OWNER,' - '),/Choose a phone model/);await assert.rejects(hist(db,OWNER,[]),/Choose a phone model/);
  assert.equal((await hist(db,OWNER,['iphone11','Pixel 7'])).count,5,'several spellings in one call');
  for(const u of [VIEWER,GONE]){await assert.rejects(stats(db,u),/cannot view model statistics/);await assert.rejects(hist(db,u,'iphone11'),/cannot view model statistics/);}
  await assert.rejects(stats(db,null),/permission denied/);
 }finally{await db.close();}
});
