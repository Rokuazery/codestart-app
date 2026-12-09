alter table public.submissions
  add column if not exists source_code text;
