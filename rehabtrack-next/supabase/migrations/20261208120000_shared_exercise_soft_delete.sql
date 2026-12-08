-- Keep a publication linked to its source exercise so its status is reliable.
-- Unpublishing hides a shared exercise while preserving its history.
alter table public.shared_exercises
  add column if not exists source_exercise_id uuid references public.exercises (id) on delete set null,
  add column if not exists deleted_at timestamptz;

-- Retain accidental duplicate publications as history while leaving one active entry.
with ranked_publications as (
  select id,
    row_number() over (
      partition by published_by, name, description, instructions, target_repetitions, target_duration, image_url, video_url
      order by created_at desc, id desc
    ) as publication_rank
  from public.shared_exercises
  where deleted_at is null
)
update public.shared_exercises shared
set deleted_at = now()
from ranked_publications ranked
where shared.id = ranked.id and ranked.publication_rank > 1;

-- Link existing published copies to their source where the exercise details still match.
update public.shared_exercises shared
set source_exercise_id = (
  select exercise.id
  from public.exercises exercise
  where exercise.therapist_id = shared.published_by
    and exercise.name = shared.name
    and exercise.description = shared.description
    and exercise.instructions = shared.instructions
    and exercise.target_repetitions = shared.target_repetitions
    and exercise.target_duration = shared.target_duration
    and exercise.image_url = shared.image_url
    and exercise.video_url = shared.video_url
  order by exercise.created_at desc, exercise.id
  limit 1
)
where shared.source_exercise_id is null;

create unique index if not exists shared_exercises_active_source_unique
  on public.shared_exercises (source_exercise_id)
  where source_exercise_id is not null and deleted_at is null;

drop policy if exists "Healthcare workers can browse shared exercises" on public.shared_exercises;
create policy "Healthcare workers can browse shared exercises"
  on public.shared_exercises for select to authenticated
  using ((select public.is_current_therapist()) and (deleted_at is null or published_by = (select auth.uid())));

grant update (deleted_at) on public.shared_exercises to authenticated;
drop policy if exists "Healthcare workers can unpublish their own exercises" on public.shared_exercises;
create policy "Healthcare workers can unpublish their own exercises"
  on public.shared_exercises for update to authenticated
  using (published_by = (select auth.uid()) and (select public.is_current_therapist()))
  with check (published_by = (select auth.uid()) and (select public.is_current_therapist()));
