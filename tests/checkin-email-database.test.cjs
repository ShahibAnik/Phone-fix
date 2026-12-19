// Local PostgreSQL only (pglite). Fictional data only. Checks database/checkin-email.sql on top of public-checkin.sql.
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const {PGlite}=require('/tmp/phonefix-sql-tests/node_modules/@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
async function setup(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema phonefix_private;
 create function phonefix_private.can(perm text) returns boolean language sql stable as $$select true$$;
 create sequence phonefix_private.t;
 create function phonefix_private.allocate_identifier(k text,m bigint) returns jsonb language sql as $$select jsonb_build_object('id','FIX-20261219-'||lpad(nextval('phonefix_private.t')::text,4,'0'),'stamp','20261219','seq',currval('phonefix_private.t'))$$;`);
 await db.exec(fs.readFileSync(path.join(root,'database/public-checkin.sql'),'utf8'));
 const sql=fs.readFileSync(path.join(root,'database/checkin-email.sql'),'utf8').replace(/notify pgrst[^;]*;/,'');
 await db.exec(sql);await db.exec(sql);// safe to run twice
 return db;
}
const base={name:'Mail Fixture',device:'iPhone 13',notes:'Screen',code:'1234'};
async function submit(db,p){return (await db.query('select public.pf_public_checkin_submit($1::jsonb) j',[JSON.stringify(p)])).rows[0].j;}
async function fails(db,p,re){await assert.rejects(()=>submit(db,p),re);}
test('self check-in takes phone, email or both, stores email lowercase, and limits per email',async()=>{const db=await setup();try{
 const a=await submit(db,{...base,requestId:uuid(1),phone:'2155550101'});assert.match(a.id,/^FIX-/);
 const b=await submit(db,{...base,requestId:uuid(2),email:'  Mail.Fixture@Example.invalid '});
 const c=await submit(db,{...base,requestId:uuid(3),phone:'2155550103',email:'both@example.invalid'});
 const rows=(await db.query("select phone,email,record from phonefix_private.public_checkins order by created_at")).rows;
 assert.equal(rows[0].phone,'2155550101');assert.equal(rows[0].email,null);assert.equal(rows[0].record.email,'');
 assert.equal(rows[1].phone,null);assert.equal(rows[1].email,'mail.fixture@example.invalid');assert.equal(rows[1].record.phone,'');assert.equal(rows[1].record.email,'mail.fixture@example.invalid');
 assert.equal(rows[2].record.phone,'2155550103');assert.equal(rows[2].record.email,'both@example.invalid');
 // same request retried returns the same ticket
 assert.equal((await submit(db,{...base,requestId:uuid(2),email:'mail.fixture@example.invalid'})).id,b.id);
 await fails(db,{...base,requestId:uuid(10)},/phone number or an email/);
 await fails(db,{...base,requestId:uuid(11),phone:'215555'},/10-digit/);
 await fails(db,{...base,requestId:uuid(12),email:'not-an-email'},/valid email/);
 for(let i=0;i<4;i++)await submit(db,{...base,requestId:uuid(20+i),email:'mail.fixture@example.invalid'});
 await fails(db,{...base,requestId:uuid(30),email:'MAIL.FIXTURE@example.invalid'},/limit reached/);
}finally{await db.close();}});
