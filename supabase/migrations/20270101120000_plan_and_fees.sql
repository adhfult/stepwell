-- No default. Neither a private sponsor nor covered tuition establishes a zero fee.
alter table public.scholarships add column application_fee_cents integer
  check (application_fee_cents >= 0);
comment on column public.scholarships.application_fee_cents is
  'USD cents. Null is unknown. Zero requires positive evidence.';

-- Keep the existing full-list import contract. Include fee-only changes in the count.
create or replace function ingest.merge_scholarships(p_run_id bigint)
returns table (added integer, changed integer, removed integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_added integer;
  v_changed integer;
  v_removed integer;
begin
  if not exists (
    select from ingest.import_runs r
    where r.id = p_run_id and r.status = 'running' and r.source_id = 'official_list'
  ) then
    raise exception 'Run % is not a running official list run', p_run_id;
  end if;

  create temporary table pg_temp.incoming on commit drop as
  select x.*
  from ingest.staged_records s,
       jsonb_to_record(s.payload) as x(
         id text, title text, sponsor text, sponsor_type text, url text,
         application_fee_cents integer, award_min integer, award_max integer, award_text text,
         deadline_kind text, deadline_date date, deadline_month_day text, stages text[],
         state text, min_gpa numeric, fields text[], citizenship text,
         first_generation boolean, military_family boolean, needs_fafsa boolean,
         other_requirements text, description text, checked_at date
       )
  where s.run_id = p_run_id and s.kind = 'scholarship' and s.status = 'valid';

  if not exists (select from pg_temp.incoming) then
    raise exception 'Refusing to merge zero scholarships';
  end if;

  select count(*) into v_added
  from pg_temp.incoming i where not exists (select from public.scholarships s where s.id = i.id);
  select count(*) into v_changed
  from pg_temp.incoming i join public.scholarships s on s.id = i.id
  where (s.title, s.url, s.application_fee_cents, s.award_text, s.deadline_date, s.deadline_month_day, s.description, s.checked_at)
        is distinct from (i.title, i.url, i.application_fee_cents, i.award_text, i.deadline_date, i.deadline_month_day, i.description, i.checked_at);

  delete from public.scholarships s where not exists (select from pg_temp.incoming i where i.id = s.id);
  get diagnostics v_removed = row_count;

  insert into public.scholarships (
    id, title, sponsor, sponsor_type, url, application_fee_cents, award_min, award_max, award_text,
    deadline_kind, deadline_date, deadline_month_day, stages, state, min_gpa, fields, citizenship,
    first_generation, military_family, needs_fafsa, other_requirements, description, checked_at,
    source_id, retrieved_at
  )
  select
    i.id, i.title, i.sponsor, i.sponsor_type, i.url, i.application_fee_cents, i.award_min, i.award_max, i.award_text,
    i.deadline_kind, i.deadline_date, i.deadline_month_day, i.stages, i.state, i.min_gpa,
    coalesce(i.fields, '{}'), i.citizenship, coalesce(i.first_generation, false),
    coalesce(i.military_family, false), coalesce(i.needs_fafsa, false), i.other_requirements,
    i.description, i.checked_at, 'official_list', now()
  from pg_temp.incoming i
  on conflict (id) do update
  set title = excluded.title, sponsor = excluded.sponsor, sponsor_type = excluded.sponsor_type,
      application_fee_cents = excluded.application_fee_cents,
      url = excluded.url, award_min = excluded.award_min, award_max = excluded.award_max,
      award_text = excluded.award_text, deadline_kind = excluded.deadline_kind,
      deadline_date = excluded.deadline_date, deadline_month_day = excluded.deadline_month_day,
      stages = excluded.stages, state = excluded.state, min_gpa = excluded.min_gpa,
      fields = excluded.fields, citizenship = excluded.citizenship,
      first_generation = excluded.first_generation, military_family = excluded.military_family,
      needs_fafsa = excluded.needs_fafsa, other_requirements = excluded.other_requirements,
      description = excluded.description, checked_at = excluded.checked_at,
      retrieved_at = excluded.retrieved_at;

  drop table pg_temp.incoming;
  return query select v_added, v_changed, v_removed;
end;
$$;

-- Keep the original RPC available to older clients. Match under the caller's RLS.
create function public.match_scholarships_with_fees(p_state text default null, p_stage text default null)
returns table (
  id text, title text, sponsor text, sponsor_type text, url text,
  award_min integer, award_max integer, award_text text,
  deadline_kind text, deadline_date date, deadline_month_day text,
  description text, checked_at date, fields text[], match text, to_check text[],
  application_fee_cents integer
)
language sql stable security invoker set search_path = '' as $$
  select m.*, s.application_fee_cents
  from public.match_scholarships(p_state, p_stage) m
  join public.scholarships s on s.id = m.id;
$$;
revoke execute on function public.match_scholarships_with_fees(text, text) from public;
grant execute on function public.match_scholarships_with_fees(text, text) to anon, authenticated;

-- A review of a saved listing recurs weekly. A completed personal step stays done.
alter table public.saved_items add column reviewed_on date;
grant update (reviewed_on) on public.saved_items to authenticated;
create policy "Students review only their own saved listings"
  on public.saved_items for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter table public.plan_items add column done_on date;
create function public.stamp_plan_completion()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.done is distinct from old.done then
    new.done_on := case when new.done then (now() at time zone 'America/New_York')::date end;
  end if;
  return new;
end;
$$;
revoke execute on function public.stamp_plan_completion() from public, anon, authenticated;
create trigger stamp_plan_completion before update of done on public.plan_items
  for each row execute function public.stamp_plan_completion();
