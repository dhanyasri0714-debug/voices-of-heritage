-- Voices of Heritage: Initial Schema

create table if not exists public.languages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  region text not null,
  status text not null default 'endangered',
  speakers_approx integer,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

create table if not exists public.records (
  id uuid primary key default gen_random_uuid(),
  language_id uuid references public.languages(id) on delete cascade,
  word text not null,
  pronunciation text,
  meaning text not null,
  example_sentence text,
  access_level text not null default 'public'
    check (access_level in ('private', 'family', 'community', 'public')),
  review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'restricted')),
  consent_given boolean not null default false,
  contributor_name text,
  audio_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  record_id uuid references public.records(id) on delete cascade,
  action text not null,
  actor text not null default 'Authorized Reviewer',
  note text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.languages enable row level security;
alter table public.records enable row level security;
alter table public.audit_logs enable row level security;

-- Public read access for languages & approved public records
create policy "Public can view languages"
  on public.languages for select using (true);

create policy "Public can view approved public records"
  on public.records for select
  using (access_level = 'public' and review_status = 'approved');