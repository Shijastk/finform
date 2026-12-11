-- Run this in Supabase Dashboard → SQL Editor → New query.
create table if not exists public.edfest_assessments (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  age smallint not null check (age between 10 and 100),
  phone text not null,
  answers jsonb not null,
  submitted_at timestamptz not null default now(),
  constraint answers_must_have_15_questions check (
    jsonb_typeof(answers) = 'object'
    and answers ?& array[
      '1','2','3','4','5','6','7','8','9','10','11','12','13','14','15'
    ]
  )
);

-- Keep browser access disabled. Inserts are made only by the Next.js server
-- using the Supabase service-role key stored in .env.local.
alter table public.edfest_assessments enable row level security;

-- Do not create public INSERT/SELECT policies for this table.
-- Review submissions from Supabase Dashboard → Table Editor.
