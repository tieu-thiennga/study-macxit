-- Schema Supabase (tùy chọn) để đồng bộ tài khoản & tiến độ học trên mọi thiết bị
-- Chạy đoạn SQL này trong Supabase Dashboard -> SQL Editor

create table if not exists public.user_study_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Người học',
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_study_state enable row level security;

create policy "Users can view own study state"
  on public.user_study_state for select
  using (auth.uid() = user_id);

create policy "Users can insert own study state"
  on public.user_study_state for insert
  with check (auth.uid() = user_id);

create policy "Users can update own study state"
  on public.user_study_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
