-- Self check-in accepts a phone number, an email, or both (D032).
-- Run once in the Supabase SQL editor after database/public-checkin.sql. Safe to run again.
-- Phone-only check-ins behave exactly as before; email is stored lowercase.
begin;

alter table phonefix_private.public_checkins add column if not exists email text;
alter table phonefix_private.public_checkins alter column phone drop not null;
create index if not exists public_checkins_email_created on phonefix_private.public_checkins(email,created_at) where email is not null;

create or replace function phonefix_private.public_checkin_submit(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare req uuid; input_phone text; input_email text; name text; device text; notes text; code text; clean jsonb; prior phonefix_private.public_checkins; ticket jsonb; rec jsonb; ms bigint; stamp text; display_time text;
begin
 if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>12000 then raise exception 'Invalid check-in'; end if;
 req:=(payload->>'requestId')::uuid;
 name:=trim(payload->>'name');device:=trim(payload->>'device');notes:=trim(payload->>'notes');code:=trim(payload->>'code');
 input_phone:=nullif(trim(coalesce(payload->>'phone','')),'');
 input_email:=nullif(lower(trim(coalesce(payload->>'email',''))),'');
 if input_phone is null and input_email is null then raise exception 'Enter a phone number or an email'; end if;
 if input_phone is not null and input_phone !~ '^[0-9]{10}$' then raise exception 'Enter a 10-digit phone number'; end if;
 if input_email is not null and (length(input_email)>254 or input_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$') then raise exception 'Enter a valid email address'; end if;
 if req is null or coalesce(length(name),0) not between 2 and 100 or coalesce(length(device),0) not between 2 and 150 or coalesce(length(notes),0) not between 1 and 2000 or coalesce(length(code),0) not between 1 and 100 then raise exception 'Enter a valid name, device, passcode and repair issue'; end if;
 -- Phone-only input keeps the earlier shape, so retries of earlier requests still match.
 clean:=jsonb_build_object('name',name,'phone',coalesce(input_phone,''),'device',device,'notes',notes,'code',code,'priority',coalesce((payload->>'priority')::boolean,false));
 if input_email is not null then clean:=clean||jsonb_build_object('email',input_email); end if;
 -- A global lock makes quota checks and allocation atomic under concurrent calls.
 perform pg_advisory_xact_lock(hashtextextended('phonefix-public-checkin',0));
 select * into prior from phonefix_private.public_checkins where request_id=req;
 if found then
  if prior.input is distinct from clean then raise exception 'This request was already used for a different check-in'; end if;
  return jsonb_build_object('id',prior.record->>'id','createdAt',prior.record->'createdAt');
 end if;
 if (select count(*) from phonefix_private.public_checkins where created_at>now()-interval '1 minute')>=120 or
    (input_phone is not null and (select count(*) from phonefix_private.public_checkins c where c.phone=input_phone and created_at>now()-interval '24 hours')>=5) or
    (input_email is not null and (select count(*) from phonefix_private.public_checkins c where c.email=input_email and created_at>now()-interval '24 hours')>=5) then
  raise exception 'Check-in limit reached. Please visit the counter';
 end if;
 ticket:=phonefix_private.allocate_identifier('ticket',0);
 ms:=floor(extract(epoch from clock_timestamp())*1000)::bigint;stamp:=ticket->>'stamp';display_time:=to_char(timezone('America/New_York',clock_timestamp()),'Mon DD, YYYY HH12:MI AM');
 rec:=jsonb_build_object('id',ticket->>'id','customerId','','name',name,'phone',coalesce(input_phone,''),'email',coalesce(input_email,''),'device',device,'code',code,'notes',notes,'fixedBy','','price',0,'subtotal',0,'taxAmount',0,'totalAmount',0,'priceFormatted','$0.00','subtotalFormatted','$0.00','taxFormatted','$0.00','totalFormatted','$0.00','isTaxable',false,'isPaid',false,'isDelivered',false,'selfIntake',true,'queueStatus','queued','queueDay',stamp,'queueSerial',(ticket->>'seq')::bigint,'priority',clean->'priority','warrantyDays',7,'createdAt',ms,'dateDisplay',display_time,'intakeAt',display_time,'updatedAt',display_time,'statusChangedAt',display_time);
 insert into phonefix_private.public_checkins(request_id,phone,email,input,record) values(req,input_phone,input_email,clean,rec);
 return jsonb_build_object('id',ticket->>'id','createdAt',ms);
end $$;
revoke all on function phonefix_private.public_checkin_submit(jsonb) from public;
grant execute on function phonefix_private.public_checkin_submit(jsonb) to anon,authenticated;

notify pgrst, 'reload schema';
commit;
