-- Voer eenmalig uit in de Supabase SQL Editor. Gebruikers staan in auth.users.
create table subjects(id uuid primary key default gen_random_uuid(), name text not null);
create table projects(id uuid primary key default gen_random_uuid(), name text not null, subject_id uuid references subjects on delete set null, notes text);
create table tasks(id uuid primary key default gen_random_uuid(), title text not null, subject_id uuid references subjects on delete set null, project_id uuid references projects on delete set null, deadline date, priority text default 'normaal', status text default 'openstaand', progress int default 0 check (progress between 0 and 100), notes text);
create table work_shifts(id uuid primary key default gen_random_uuid(), date date not null, start_time time not null, end_time time not null, break_minutes int default 0 check (break_minutes>=0), supplement_pct numeric default 0, notes text);
create table salary_settings(id uuid primary key default gen_random_uuid(), hourly_rate numeric not null, holiday_pct numeric not null default 8);
create table workouts(id uuid primary key default gen_random_uuid(), date date not null, name text not null, type text default 'training', done text default 'gepland', notes text);
create table exercises(id uuid primary key default gen_random_uuid(), workout_id uuid references workouts on delete cascade, name text not null, sets int, reps int, weight_kg numeric);
create table transactions(id uuid primary key default gen_random_uuid(), date date not null, description text not null, type text not null, category text, amount numeric not null check (amount>0));
create table budgets(id uuid primary key default gen_random_uuid(), month date not null, amount numeric not null);
create table subscriptions(id uuid primary key default gen_random_uuid(), name text not null, amount numeric not null, period text default 'maand');
create table calendar_events(id uuid primary key default gen_random_uuid(), date date not null, time time, title text not null, category text default 'persoonlijk', notes text);
create table goals(id uuid primary key default gen_random_uuid(), name text not null, current numeric default 0, target numeric not null check (target>0), unit text, category text default 'persoonlijk');
create table habits(id uuid primary key default gen_random_uuid(), name text not null);
create table habit_logs(id uuid primary key default gen_random_uuid(), habit_id uuid not null references habits on delete cascade, date date not null, unique(habit_id,date));

do $$ declare t text; begin
  foreach t in array array['subjects','projects','tasks','work_shifts','salary_settings','workouts','exercises','transactions','budgets','subscriptions','calendar_events','goals','habits','habit_logs'] loop
    execute format('alter table %I add column user_id uuid not null default auth.uid() references auth.users on delete cascade', t);
    execute format('alter table %I enable row level security', t);
    execute format('create policy own on %I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
