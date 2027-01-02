-- Local development only (runs on `supabase db reset`, never on the cloud).
-- The importer role's local password (decision 0008). The cloud password is
-- set once by the owner in the SQL editor.
alter role importer with password 'importer';

-- Fictional catalog for local development only. No login or student data.
-- The no-account /demo route uses the same examples and a fictional saved plan.
insert into public.scholarships
  (id, title, sponsor, sponsor_type, url, deadline_kind, stages, description, checked_at, retrieved_at, application_fee_cents)
select id, title, 'Fictional demo sponsor', 'private', 'https://example.test/' || id,
  'unknown','{high_school}', 'Fictional example for local testing only.', current_date, now(), fee
from (values
  ('zz-demo-data', 'Demo Data Science Award', null::integer),
  ('zz-demo-business', 'Demo Business Grant', 0),
  ('zz-demo-engineering', 'Demo Engineering Prize', 1250)
) as demo(id, title, fee)
on conflict (id) do nothing;
