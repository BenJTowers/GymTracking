import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const migration = await readFile(
  new URL("../supabase/migrations/005_atomic_training_actions.sql", import.meta.url),
  "utf8",
);
const fixture = `
create role anon;
create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql as $$ select current_setting('gym.uid')::uuid $$;
set gym.uid = '00000000-0000-0000-0000-000000000001';
create table workouts (id uuid primary key default gen_random_uuid(),user_id uuid,status text,notes text,completed_at timestamptz);
create table exercises (id uuid primary key default gen_random_uuid(),owner_id uuid,is_archived boolean default false);
create table workout_exercises(id uuid primary key default gen_random_uuid(),workout_id uuid,exercise_id uuid, status text, position int,target_sets smallint,target_reps_min smallint,target_reps_max smallint,target_text text,unique(workout_id,exercise_id));
create table sets (id uuid primary key default gen_random_uuid(),workout_exercise_id uuid, set_number int,set_type text,load_kg numeric,reps smallint,rir numeric);
create table bodyweight_entries(user_id uuid,workout_id uuid unique,weight_kg numeric check(weight_kg<1000),recorded_at timestamptz);
create table workout_templates(id uuid primary key default gen_random_uuid(),user_id uuid,is_archived boolean default false);
create table workout_template_exercises(id uuid primary key default gen_random_uuid(),template_id uuid,position int);
create function public.log_set(uuid,numeric,smallint,numeric,text) returns public.sets language sql as $$
insert into public.sets(workout_exercise_id,set_number,load_kg,reps,rir,set_type)
select $1,count(*)+1,$2,$3,$4,$5 from public.sets where workout_exercise_id=$1 returning * $$;
insert into workouts(user_id,status) values(auth.uid(),'in_progress');
insert into exercises default values;
insert into workout_templates(user_id) values (auth.uid());
insert into workout_template_exercises(template_id,position) select id,unnest(array[1,3,5]) from workout_templates;
`;
test("005 serializes set retries, reorders atomically and rolls back partial completion", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(fixture);
  await db.exec(migration);
  const rows = async (sql, args = []) => (await db.query(sql, args)).rows;
  const id = async (table) => (await rows("select id from " + table + " limit 1"))[0].id;
  const w = await id("workouts"),
    ex = await id("exercises"),
    template = await id("workout_templates");
  const slot = await id("workout_template_exercises");
  await rows("select move_template_slot($1,$2,1)", [template, slot]);
  assert.equal(
    (await rows("select position from workout_template_exercises where id=$1", [slot]))[0].position,
    2,
  );
  const adjust = (item, op) =>
    rows("select adjust_training_session($1,$2,$3,3::smallint)", [w, item, op]);
  await adjust(ex, "add");
  await assert.rejects(adjust(ex, "add"), /unique/);
  const we = await id("workout_exercises");
  const save = (expected, count, edit = null) =>
    rows("select * from save_working_set($1,$2,$3,50,$4,null,$5)", [w, we, expected, count, edit]);
  await adjust(we, "skip");
  await assert.rejects(save(0, 10), /Invalid/);
  await adjust(we, "restore");
  await adjust(we, "target");
  const [first] = await save(0, 8);
  await assert.rejects(save(0, 8), /Refresh sets/);
  await save(1, 9, first.id);
  assert.equal((await save(1, 9))[0].set_number, 2);
  assert.equal((await rows("select * from sets where reps=9")).length, 2);
  const finish = (weight) => rows("select finish_training_session($1,'Done',$2)", [w, weight]);
  await db.exec("set gym.uid = '00000000-0000-0000-0000-000000000002'");
  await assert.rejects(save(2, 8), /Inactive/);
  await assert.rejects(finish(70), /Inactive/);
  await assert.rejects(adjust(we, "skip"), /Inactive/);
  await db.exec("set gym.uid = '00000000-0000-0000-0000-000000000001'");
  await assert.rejects(finish(1001), /check constraint/);
  assert.equal((await rows("select status from workouts"))[0].status, "in_progress");
  await finish(70);
  await finish(70);
  assert.equal((await rows("select * from bodyweight_entries")).length, 1);
  assert.equal((await rows("select status from workouts"))[0].status, "completed");
  await assert.rejects(save(2, 11, first.id), /Inactive/);
  await assert.rejects(adjust(we, "restore"), /Inactive/);
});
