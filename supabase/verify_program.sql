-- Read-only report for the SQL editor before and after migration 004.
-- On a multi-account project, replace NULL with the same profile UUID as 004.
with selection as (
  select null::uuid as account_id
), account as (
  select p.id from public.profiles p cross join selection s
  where p.id = s.account_id
     or (s.account_id is null and (select count(*) from public.profiles) = 1)
), slots as (
  select t.name as day, te.position, e.id as exercise_id, e.name,
         te.target_sets, te.target_reps_min, te.target_reps_max, te.target_text
  from public.workout_templates t
  join account a on a.id = t.user_id
  left join public.workout_template_exercises te on te.template_id = t.id
  left join public.exercises e on e.id = te.exercise_id
  where not t.is_archived and t.name in ('Upper A','Lower A','Upper B','Lower B')
), days as (
  select day, count(position) as slots, sum(target_sets) as sets,
         string_agg(name || ' ' || target_sets || ' × ' ||
           coalesce(target_text, target_reps_min || '–' || target_reps_max),
           ', ' order by position) as prescription
  from slots group by day
), history as (
  select count(distinct w.id) filter (where w.status = 'completed') as completed,
         count(distinct w.id) filter (where w.status = 'in_progress') as in_progress,
         count(distinct we.id) as workout_exercises, count(s.workout_exercise_id) as logged_sets
  from public.workouts w join account a on a.id = w.user_id
  left join public.workout_exercises we on we.workout_id = w.id
  left join public.sets s on s.workout_exercise_id = we.id
)
select case when exists (select 1 from account) then 'Profile selected'
            else 'Set account_id to the intended profile UUID' end as profile_status,
       (select jsonb_agg(to_jsonb(d) order by array_position(
         array['Upper A','Lower A','Upper B','Lower B'], d.day::text)) from days d) as templates,
       (select count(position) from slots) as weekly_slots,
       (select sum(target_sets) from slots) as weekly_sets,
       (select count(distinct day) = 2 and count(distinct exercise_id) = 1 from slots
        where lower(trim(name)) = 'chest-supported row' and day in ('Upper A','Upper B')) as shared_row,
       (select to_jsonb(h) from history h where exists (select 1 from account)) as history_counts;
