// Local PostgreSQL only: npm install --prefix /tmp/phonefix-sql-tests @electric-sql/pglite
// Fictional rows only. Set LEGACY_LOAD_DIR to also load the real data files (kept outside the repo).
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const {PGlite}=require('/tmp/phonefix-sql-tests/node_modules/@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const OWNER='00000000-0000-0000-0000-000000000001',CLERK='00000000-0000-0000-0000-000000000002',VIEWER='00000000-0000-0000-0000-000000000003',GONE='00000000-0000-0000-0000-000000000004';

async function setup(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema phonefix_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create table phonefix_private.pin_credentials(user_id uuid,version bigint);
 create table phonefix_private.pin_sessions(user_id uuid,version bigint,session_id text,expires_at timestamptz);
 create table public.pf_members(user_id uuid,store_id text default 'philadelphia',role text,team_role text,permissions text[],revoked_at timestamptz);
 grant usage on schema auth,phonefix_private to authenticated,anon;
 insert into public.pf_members(user_id,role,permissions,revoked_at) values
  ('${OWNER}','owner',null,null),('${CLERK}','employee','{intake_create}',null),
  ('${VIEWER}','employee','{history_edit}',null),('${GONE}','owner',null,now());`);
 // The production permission check, unchanged.
 const sp=fs.readFileSync(path.join(root,'database/save-print-permissions.sql'),'utf8'),a=sp.indexOf('create or replace function phonefix_private.can(');
 await db.exec(sp.slice(a,sp.indexOf('$$;',a)+3));
 await db.exec(fs.readFileSync(path.join(root,'database/legacy-repairs.sql'),'utf8'));
 return db;
}
async function as(db,user,sql,params){
 await db.exec(`reset role;select set_config('request.jwt.claim.sub','${user||''}',false);set role ${user?'authenticated':'anon'};`);
 try{return await db.query(sql,params);}finally{await db.exec('reset role;');}
}
const lookup=(db,user,phone)=>as(db,user,'select public.pf_legacy_lookup($1) r',[phone]).then(x=>x.rows[0].r);

test('local PostgreSQL: old records lookup is staff-only, read-only, cut off at Aug 2026, newest first',async()=>{
 const db=await setup();try{
  await db.exec(`insert into phonefix_private.legacy_repairs(row_no,phone,name,repair_date,device,service,paid) values
   (1,'5550001111','Ann','2025-01-02','iPhone 11','Screen','90'),
   (2,'5550001111','Ann','2026-03-09','iPhone 13',E'Battery\\nand back glass','120'),
   (3,'5550001111','Ann','2026-08-02','iPhone 13','Charge port','60'),
   (4,'5550001111','Ann','2026-03-09','iPhone 13',E'Battery\\nand back glass','120'),
   (5,null,'Walk-in','2024-05-05','A03s','LCD','70'),
   (6,'5550002222','Ben','2024-01-15','Pixel 7','Screen','')`);
  for(const q of ['(555) 000-1111','+1 555 000 1111','5550001111']){
   const r=await lookup(db,OWNER,q);
   assert.equal(r.count,3);assert.deepEqual(Object.keys(r).sort(),['count','ok','rows']);
   assert.deepEqual(r.rows.map(x=>x.date),['2026-03-09','2026-03-09','2025-01-02']);
   assert.equal(r.rows[0].service,'Battery\nand back glass');
   for(const row of r.rows)assert.deepEqual(Object.keys(row).sort(),['date','device','name','paid','service']);
  }
  assert.deepEqual((await lookup(db,VIEWER,'5550002222')).rows,[{date:'2024-01-15',name:'Ben',device:'Pixel 7',service:'Screen',paid:''}]);
  assert.equal((await lookup(db,OWNER,'5559999999')).count,0);
  await assert.rejects(lookup(db,OWNER,'555000111'),/10-digit/);
  await assert.rejects(lookup(db,CLERK,'5550001111'),/cannot view customer history/);
  await assert.rejects(lookup(db,GONE,'5550001111'),/cannot view customer history/);
  await assert.rejects(lookup(db,null,'5550001111'),/permission denied/);
  for(const u of [OWNER,null]){
   await assert.rejects(as(db,u,'select * from phonefix_private.legacy_repairs'),/permission denied/);
   await assert.rejects(as(db,u,"update phonefix_private.legacy_repairs set paid='0'"),/permission denied/);
   await assert.rejects(as(db,u,'delete from phonefix_private.legacy_repairs'),/permission denied/);
  }
 }finally{await db.close();}
});

test('local PostgreSQL: real data files load and add up (only when LEGACY_LOAD_DIR is set)',{skip:!process.env.LEGACY_LOAD_DIR},async()=>{
 const db=await setup();try{
  const dir=process.env.LEGACY_LOAD_DIR;
  for(const f of fs.readdirSync(dir).filter(f=>/^load-.*\.sql$/.test(f)).sort())await db.exec(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const f of fs.readdirSync(dir).filter(f=>/^load-.*\.sql$/.test(f)))await db.exec(fs.readFileSync(path.join(dir,f),'utf8')); // re-run is safe
  const c=(await db.query(`select count(*)::int n, count(phone)::int p, count(*) filter (where phone is not null and repair_date<'2026-08-01')::int shown, count(distinct phone)::int phones from phonefix_private.legacy_repairs`)).rows[0];
  assert.deepEqual(c,{n:4961,p:4847,shown:4761,phones:3519});
  // Busiest customer, found from the data so no real phone number is written here.
  const top=(await db.query(`select phone, count(*)::int n from phonefix_private.legacy_repairs where phone is not null and repair_date<'2026-08-01' group by phone order by n desc limit 1`)).rows[0];
  const r=await lookup(db,OWNER,top.phone);assert.equal(r.count,top.n);assert.equal(top.n,11);
 }finally{await db.close();}
});
