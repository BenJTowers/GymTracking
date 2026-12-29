-- Run once in the Gym Tracker database after 003. The DO block is atomic.
-- For multiple accounts, replace NULL below with the intended profile UUID.
do $program$
declare
  account_id uuid := null;
  item record;
  chosen_id uuid;
  installed integer;
begin
  if account_id is null then
    if (select count(*) from public.profiles) <> 1 then
      raise exception 'Set account_id in 004 to the intended profile UUID.';
    end if;
    select id into account_id from public.profiles;
  end if;
  perform 1 from public.profiles where id = account_id for update;
  if not found then raise exception 'Unknown profile'; end if;

  -- Stable keys make a retry a no-op even after the user edits or archives a day.
  create temporary table program_days (
    day text primary key, description text, day_id uuid, expected_sets int
  ) on commit drop;
  insert into program_days (day, description, expected_sets) values
    ('Upper A', 'Bench strength, chest & back', 17),
    ('Lower A', 'Strength & hypertrophy · Aim for 1–3 RIR', 11),
    ('Upper B', 'Shoulder strength & hypertrophy', 20),
    ('Lower B', 'Mobility, stability & resilience · Aim for 3–4 RIR', 11);
  update program_days set day_id = md5('gym-tracker/004/' || account_id || '/' || day)::uuid;
  select count(*) into installed from public.workout_templates t
    join program_days d on d.day_id = t.id where t.user_id = account_id;
  if installed = 4 then return; end if;
  if installed > 0 then raise exception 'Incomplete 004 installation. Review templates before continuing.'; end if;

  create temporary table program_slots (
    day text references program_days(day), pos int, movement text, sets int,
    low int, high int, primary key(day, pos), unique(day, movement)
  ) on commit drop;
  insert into program_slots values
    ('Upper A', 1, 'Bench Press', 3, 3, 8),
    ('Upper A', 2, 'Chest-Supported Row', 3, 8, 12),
    ('Upper A', 3, 'Incline Chest Press', 2, 8, 12),
    ('Upper A', 4, 'Lat Pulldown', 3, 8, 12),
    ('Upper A', 5, 'Lateral Raise', 2, 12, 20),
    ('Upper A', 6, 'Cable Curl', 2, 8, 12),
    ('Upper A', 7, 'Triceps Extension', 2, 8, 12),
    ('Lower A', 1, 'Hack Squat', 3, 6, 10),
    ('Lower A', 2, 'Hip Thrust', 3, 8, 12),
    ('Lower A', 3, 'Seated Hamstring Curl', 3, 8, 12),
    ('Lower A', 4, 'Leg Extension', 2, 10, 15),
    ('Upper B', 1, 'Shoulder Press', 3, 3, 8),
    ('Upper B', 2, 'Pull-ups', 3, 6, 12),
    ('Upper B', 3, 'Chest Press', 2, 8, 12),
    ('Upper B', 4, 'Chest-Supported Row', 3, 8, 12),
    ('Upper B', 5, 'Lateral Raise', 3, 12, 20),
    ('Upper B', 6, 'Rear Delt Fly', 2, 12, 20),
    ('Upper B', 7, 'Hammer Curl', 2, 8, 12),
    ('Upper B', 8, 'Overhead Triceps Extension', 2, 8, 12),
    ('Lower B', 1, 'ATG Split Squat', 2, 6, 10),
    ('Lower B', 2, 'Single-Leg Romanian Deadlift', 2, 8, 10),
    ('Lower B', 3, 'Standing Calf Raise', 3, 10, 15),
    ('Lower B', 4, 'Bent-Knee Calf Raise', 2, 12, 20),
    ('Lower B', 5, 'Copenhagen Plank', 2, 20, 30);

  -- Resolve each movement once, including substitutes. Keep the original calf
  -- raise name in the database so history retains its original label.
  create temporary table program_library (
    movement text primary key, exercise_id uuid unique, created_here boolean default false
  ) on commit drop;
  insert into program_library (movement)
    select movement from program_slots union select 'Leg Press';
  for item in select movement from program_library loop
    select e.id into chosen_id from public.exercises e
      where (e.owner_id is null or e.owner_id = account_id)
        and (lower(trim(e.name)) = lower(item.movement)
          or (item.movement = 'Bent-Knee Calf Raise' and lower(trim(e.name)) = 'seated/bent-knee calf raise'))
      order by e.is_archived, exists (
        select 1 from public.workout_exercises we join public.workouts w on w.id = we.workout_id
        where we.exercise_id = e.id and w.user_id = account_id
      ) desc, e.owner_id nulls first, e.id
      limit 1;
    if chosen_id is not null and (select is_archived from public.exercises where id = chosen_id) then
      raise exception 'Reactivate the archived exercise % before applying 004.', item.movement;
    end if;
    if chosen_id is null then
      -- Match the existing category type and capitalization (text or enum).
      insert into public.exercises (name, category, owner_id)
        select item.movement, e.category, null
        from public.exercises e
        where e.owner_id is null and lower(e.category::text) = case
          when item.movement in ('Bench Press', 'Shoulder Press', 'Hack Squat', 'Hip Thrust',
            'Leg Press', 'Pull-ups', 'Chest-Supported Row', 'Single-Leg Romanian Deadlift',
            'ATG Split Squat', 'Copenhagen Plank') then 'strength' else 'hypertrophy' end
        limit 1 returning id into chosen_id;
      if chosen_id is null then raise exception 'Missing seed categories. Check 002 before applying 004.'; end if;
      update program_library set created_here = true where movement = item.movement;
    end if;
    update program_library set exercise_id = chosen_id where movement = item.movement;
  end loop;

  -- Supply analytics credits for new movements only. Keep existing mappings intact.
  insert into public.exercise_muscles (exercise_id, muscle_group_id, role, set_credit)
    select l.exercise_id, g.id, r.role, m.credit
    from (values
      ('Hack Squat', 'Quads', 1), ('Hack Squat', 'Glutes', 0.5),
      ('Leg Press', 'Quads', 1), ('Leg Press', 'Glutes', 0.5),
      ('Hip Thrust', 'Glutes', 1), ('Seated Hamstring Curl', 'Hamstrings', 1),
      ('Leg Extension', 'Quads', 1), ('Single-Leg Romanian Deadlift', 'Hamstrings', 1),
      ('Single-Leg Romanian Deadlift', 'Glutes', 0.5), ('Bent-Knee Calf Raise', 'Calves', 1)
    ) m(movement, muscle, credit)
    join program_library l on l.movement = m.movement and l.created_here
    join public.muscle_groups g on lower(g.name) = lower(m.muscle)
    join lateral (
      select role from public.exercise_muscles
      where lower(role::text) = case when m.credit = 1 then 'primary' else 'secondary' end limit 1
    ) r on true;

  -- Leave all snapshot rows, sets and source_template_exercise_id links intact.
  -- Free the names even on installations with unique (user_id, name).
  update public.workout_templates t
    set is_archived = true, name = t.name || ' (before 004 ' || left(t.id::text, 8) || ')'
    from program_days d
    where t.user_id = account_id and not t.is_archived and lower(trim(t.name)) = lower(d.day);
  insert into public.workout_templates (id, user_id, name, description, is_archived)
    select day_id, account_id, day, description, false from program_days;
  insert into public.workout_template_exercises
    (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, target_text)
    select d.day_id, l.exercise_id, s.pos, s.sets, s.low, s.high,
      case when s.movement = 'Copenhagen Plank' then '20–30 sec / side'
           when s.movement in ('ATG Split Squat', 'Single-Leg Romanian Deadlift')
             then s.low || '–' || s.high || ' / leg' end
    from program_slots s join program_days d using (day)
    join program_library l using (movement)
    order by d.day, s.pos;
  if (select count(*) from public.workout_template_exercises te
      join program_days d on d.day_id = te.template_id) <> 24
    or exists (select 1 from program_days d left join public.workout_template_exercises te on te.template_id = d.day_id
      group by d.day_id, d.expected_sets having sum(te.target_sets) is distinct from d.expected_sets)
  then raise exception 'Unexpected program totals. No changes saved.'; end if;
end
$program$;
