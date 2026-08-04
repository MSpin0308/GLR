-- Create rolodex sweep logs table for audit trail
create table if not exists public.rolodex_sweep_logs (
  id uuid primary key default gen_random_uuid(),
  run_started_at timestamptz not null default now(),
  run_finished_at timestamptz,
  duration_ms bigint,
  added_count integer not null default 0,
  removed_count integer not null default 0,
  total_orgs integer not null default 0,
  trigger_type text not null check (trigger_type in ('manual','cron')),
  error_message text,
  state_breakdown jsonb,
  created_by uuid,
  created_at timestamptz not null default now()
);

-- Indexes for performance
create index if not exists idx_sweeplogs_started_at on public.rolodex_sweep_logs (run_started_at desc);
create index if not exists idx_sweeplogs_trigger_type on public.rolodex_sweep_logs (trigger_type);
create index if not exists idx_sweeplogs_created_by on public.rolodex_sweep_logs (created_by);

-- Enable RLS
alter table public.rolodex_sweep_logs enable row level security;

-- Admin can read sweep logs
create policy "Admins can view sweep logs"
  on public.rolodex_sweep_logs
  for select
  to authenticated
  using ( has_role(auth.uid(), 'admin'::app_role) );