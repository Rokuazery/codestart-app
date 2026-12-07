create table public.contestants (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  display_name_key text not null unique,
  rejoin_code_hash text not null,
  created_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  contestant_id uuid not null references public.contestants (id),
  problem_slug text not null,
  verdict text not null,
  created_at timestamptz not null default now(),
  constraint submissions_verdict_check check (
    verdict in ('pending', 'accepted', 'wrong_answer', 'compilation_error', 'time_limit', 'runtime_error')
  )
);

create index submissions_contestant_idx on public.submissions (contestant_id, created_at);

alter table public.contestants enable row level security;
alter table public.submissions enable row level security;

revoke all on table public.contestants from anon, authenticated;
revoke all on table public.submissions from anon, authenticated;

grant select, insert, update, delete on table public.contestants to service_role;
grant select, insert, update, delete on table public.submissions to service_role;

create or replace function public.begin_submission(p_contestant uuid, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existing integer;
  new_id uuid;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9-]+$' then
    return null;
  end if;

  perform 1 from contestants where id = p_contestant for update;
  if not found then
    return null;
  end if;

  delete from submissions
  where contestant_id = p_contestant
    and verdict = 'pending'
    and created_at < now() - interval '2 minutes';

  select count(*) into existing
  from submissions
  where contestant_id = p_contestant
    and problem_slug = p_slug;

  if existing >= 5 then
    return null;
  end if;

  insert into submissions (contestant_id, problem_slug, verdict)
  values (p_contestant, p_slug, 'pending')
  returning id into new_id;

  return new_id;
end;
$$;

revoke all on function public.begin_submission(uuid, text) from public, anon, authenticated;
grant execute on function public.begin_submission(uuid, text) to service_role;
