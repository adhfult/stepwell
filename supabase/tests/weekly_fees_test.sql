-- Disposable subjects exist only inside this rolled-back local test.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into public.scholarships
  (id,title,sponsor,sponsor_type,url,deadline_kind,stages,description,checked_at,retrieved_at,application_fee_cents)
select 'zz-tap-' || n, 'Test grant', 'Fixture', 'private', 'https://example.test/grant',
       'unknown','{high_school}','Test only',current_date,now(),fee
from (values (1,null::integer),(2,0),(3,1250)) as fees(n,fee);
select throws_ok($$update public.scholarships set application_fee_cents = -1 where id = 'zz-tap-1'$$,
  '23514',null,'cannot store negative fees');

insert into auth.users(id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111','a@example.test','{"age_confirmed":true}'),
  ('22222222-2222-2222-2222-222222222222','b@example.test','{"age_confirmed":true}');
insert into public.saved_items(user_id,scholarship_id,title) values
  ('11111111-1111-1111-1111-111111111111','zz-tap-1','Grant A'),
  ('22222222-2222-2222-2222-222222222222','zz-tap-2','Grant B');

set local role anon;
select results_eq(
  $$select application_fee_cents from public.match_scholarships_with_fees()
    where id like 'zz-tap-%' order by id$$,
  $$values (null::integer),(0),(1250)$$,'fee RPC preserves unknown, zero and charge');
select throws_ok($$update public.saved_items set reviewed_on = current_date$$,
  '42501',null,'anonymous clients cannot record a review');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
select throws_ok($$update public.scholarships set application_fee_cents=0$$,
  '42501',null,'students cannot mark fees as zero');
select is((select count(*) from public.saved_items),1::bigint,'only the owner sees the review');
select lives_ok($$update public.saved_items set reviewed_on = current_date$$,'review your own save');
select is((select reviewed_on from public.saved_items),current_date,'completion persists on read');
select throws_ok($$update public.saved_items set title='Replaced'$$,'42501',null,'review grant excludes titles');
reset role;
select is((select reviewed_on from public.saved_items where scholarship_id='zz-tap-2'),null::date,'other review unchanged');
set local role authenticated;
update public.saved_items set reviewed_on = null;
select is((select reviewed_on from public.saved_items),null::date,'can undo a review');
insert into public.plan_items(title) values ('Plan visit');
update public.plan_items set done=true;
select is((select done_on from public.plan_items),(now() at time zone 'America/New_York')::date,'step stamped in Eastern time');
update public.plan_items set done=false;
select is((select done_on from public.plan_items),null::date,'undo clears completion day');
select * from finish();
rollback;
