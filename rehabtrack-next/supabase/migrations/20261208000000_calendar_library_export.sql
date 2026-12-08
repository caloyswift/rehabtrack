-- Calendar support uses existing recurring plan schedules and activity dates.
-- Add the optional discomfort score and a separate immutable-by-copy shared library.
alter table public.condition_logs
  add column if not exists pain_score integer
    check (pain_score is null or pain_score between 0 and 10);

create table if not exists public.shared_exercises (
  id uuid primary key default gen_random_uuid(),
  published_by uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text not null default '',
  instructions text not null,
  target_repetitions integer not null default 0 check (target_repetitions >= 0),
  target_duration integer not null default 0 check (target_duration >= 0),
  image_url text not null default '',
  video_url text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists shared_exercises_created_idx on public.shared_exercises (created_at desc);
alter table public.shared_exercises enable row level security;
revoke all on public.shared_exercises from anon, authenticated;
grant select, insert on public.shared_exercises to authenticated;

create policy "Healthcare workers can browse shared exercises"
  on public.shared_exercises for select to authenticated
  using ((select public.is_current_therapist()));
create policy "Healthcare workers can publish shared exercises"
  on public.shared_exercises for insert to authenticated
  with check (published_by = (select auth.uid()) and (select public.is_current_therapist()));

-- Persist missed-activity alerts for the responsible healthcare worker.
create or replace function public.notify_therapist_of_missed_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_therapist_id uuid;
  v_patient_name text;
  v_exercise_name text;
begin
  if new.status <> 'missed' then return new; end if;
  select patient.therapist_id, patient.full_name, exercise.name
    into v_therapist_id, v_patient_name, v_exercise_name
  from public.patients patient
  left join public.exercises exercise on exercise.id = new.exercise_id
  where patient.id = new.patient_id;

  if v_therapist_id is not null then
    insert into public.notifications (user_id, patient_id, type, title, message)
    values (v_therapist_id, new.patient_id, 'missed', 'Missed rehabilitation activity',
      coalesce(v_patient_name, 'A patient') || ' marked ' || coalesce(v_exercise_name, 'an exercise') || ' as missed.');
  end if;
  return new;
end;
$$;

revoke all on function public.notify_therapist_of_missed_activity() from public, anon, authenticated;
drop trigger if exists notify_therapist_of_missed_activity on public.exercise_records;
create trigger notify_therapist_of_missed_activity
  after insert on public.exercise_records
  for each row execute procedure public.notify_therapist_of_missed_activity();
