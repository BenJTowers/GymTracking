-- Invoker rights throughout. Use the existing owner policies and session snapshots.
-- Serialize changes to a session with completion by locking the same workout row.
create function public.save_working_set(
  p_workout uuid, p_exercise uuid, p_expected integer, p_load numeric,
  p_count smallint, p_effort numeric, p_edit uuid default null
) returns public.sets
language plpgsql security invoker set search_path = '' as $$
declare
  saved public.sets;
begin
  perform 1 from public.workouts
    where id=p_workout and user_id=(select auth.uid()) and status='in_progress' for update;
  if not found then raise exception 'Inactive session'; end if;
  perform 1 from public.workout_exercises
    where id=p_exercise and workout_id=p_workout and status <> 'skipped' for update;
  if not found or p_count is null or p_count < 1 or p_load is null or p_load < 0
    or p_effort not between 0 and 10 then raise exception 'Invalid entry'; end if;

  if p_edit is null then
    -- The expected count travels with the form. A retry after a lost response
    -- or a second tab must never create another set for the same slot.
    if p_expected is distinct from (select count(*)::integer from public.sets
        where workout_exercise_id=p_exercise and set_type='working') then
      raise exception 'Refresh sets' using errcode = 'PT409';
    end if;
    saved := public.log_set(p_exercise, p_load, p_count, p_effort, 'working');
  else
    update public.sets set load_kg=p_load, reps=p_count, rir=p_effort
      where id=p_edit and workout_exercise_id=p_exercise and set_type='working'
      returning * into saved;
    if not found then raise exception 'Unknown set'; end if;
  end if;
  return saved;
end $$;

create function public.finish_training_session(p_workout uuid, p_notes text, p_weight numeric)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  finished timestamptz;
begin
  if length(p_notes)>4000 or p_weight <= 0 then raise exception 'Invalid summary'; end if;
  update public.workouts set completed_at=now(), status='completed', notes=p_notes
    where user_id=(select auth.uid()) and id=p_workout and status='in_progress'
    returning completed_at into finished;
  if not found then
    if exists (select 1 from public.workouts where user_id=(select auth.uid())
        and id=p_workout and status='completed') then return; end if;
    raise exception 'Inactive session';
  end if;
  if p_weight is not null then
    insert into public.bodyweight_entries(user_id,workout_id,weight_kg,recorded_at)
      values ((select auth.uid()),p_workout,p_weight,finished);
  end if;
end $$;

create function public.move_template_slot(p_template uuid, p_slot uuid, p_step integer)
returns void language plpgsql security invoker set search_path = '' as $$
declare ordered uuid[];
  current_index integer;
begin
  perform 1 from public.workout_templates
    where id=p_template and user_id=(select auth.uid()) and not is_archived for update;
  if not found or p_step is null or p_step not in (-1,1) then raise exception 'Invalid move'; end if;
  select array_agg(id order by position,id) into ordered
    from public.workout_template_exercises where template_id=p_template;
  current_index := array_position(ordered,p_slot);
  if ordered[current_index+p_step] is null then raise exception 'Move out of range'; end if;
  update public.workout_template_exercises t set position=case
    when r.idx=current_index then r.idx+p_step
    when r.idx=current_index+p_step then current_index
    else r.idx end
  from unnest(ordered) with ordinality r(slot,idx)
  where t.template_id=p_template and t.id=r.slot;
end $$;

revoke execute on function public.save_working_set(uuid,uuid,integer,numeric,smallint,numeric,uuid),
  public.finish_training_session(uuid,text,numeric),public.move_template_slot(uuid,uuid,integer) from public, anon;
grant execute on function public.save_working_set(uuid,uuid,integer,numeric,smallint,numeric,uuid),
  public.finish_training_session(uuid,text,numeric), public.move_template_slot(uuid,uuid,integer) to authenticated;


-- A request queued behind Finish must never modify a completed snapshot.
create function public.adjust_training_session(
  p_workout uuid, p_item uuid, p_action text, p_sets smallint default null,
  p_low smallint default null, p_high smallint default null, p_text text default null
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.workouts where id=p_workout and user_id=(select auth.uid())
    and status='in_progress' for update;
  if not found then raise exception 'Inactive session'; end if;
  if p_action='add' then
    perform 1 from public.exercises where id=p_item and not is_archived
      and (owner_id is null or owner_id=(select auth.uid()));
    if not found then raise exception 'Unavailable exercise'; end if;
    insert into public.workout_exercises(workout_id,exercise_id,position,status,target_sets,target_reps_min,target_reps_max,target_text)
      select p_workout,p_item,coalesce(max(position),0)+1,'planned',p_sets,p_low,p_high,p_text
      from public.workout_exercises where workout_id=p_workout;
  elsif p_action in ('skip','restore') then
    update public.workout_exercises set status=case when p_action='skip' then 'skipped' else 'planned' end
      where workout_id=p_workout and id=p_item;
  elsif p_action='target' and p_sets>0 then
    update public.workout_exercises set target_sets=p_sets where workout_id=p_workout and id=p_item;
  else raise exception 'Invalid change';
  end if;
  if not found then raise exception 'Unknown item'; end if;
end $$;
revoke execute on function public.adjust_training_session(uuid,uuid,text,smallint,smallint,smallint,text) from public, anon;
grant execute on function public.adjust_training_session(uuid,uuid,text,smallint,smallint,smallint,text) to authenticated;
