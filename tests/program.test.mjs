import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { exerciseName, movement, programOrder, targetLabel } from "../src/lib/training.ts";

const migration = await readFile(
  new URL("../supabase/migrations/004_four_day_program.sql", import.meta.url),
  "utf8",
);
const report = await readFile(new URL("../supabase/verify_program.sql", import.meta.url), "utf8");
const expected = {
  "Upper A": [
    "Bench Press 3 × 3–8",
    "Chest-Supported Row 3 × 8–12",
    "Incline Chest Press 2 × 8–12",
    "Lat Pulldown 3 × 8–12",
    "Lateral Raise 2 × 12–20",
    "Cable Curl 2 × 8–12",
    "Triceps Extension 2 × 8–12",
  ],
  "Lower A": [
    "Hack Squat 3 × 6–10",
    "Hip Thrust 3 × 8–12",
    "Seated Hamstring Curl 3 × 8–12",
    "Leg Extension 2 × 10–15",
  ],
  "Upper B": [
    "Shoulder Press 3 × 3–8",
    "Pull-ups 3 × 6–12",
    "Chest Press 2 × 8–12",
    "Chest-Supported Row 3 × 8–12",
    "Lateral Raise 3 × 12–20",
    "Rear Delt Fly 2 × 12–20",
    "Hammer Curl 2 × 8–12",
    "Overhead Triceps Extension 2 × 8–12",
  ],
  "Lower B": [
    "ATG Split Squat 2 × 6–10 / leg",
    "Single-Leg Romanian Deadlift 2 × 8–10 / leg",
    "Standing Calf Raise 3 × 10–15",
    "Bent-Knee Calf Raise 2 × 12–20",
    "Copenhagen Plank 2 × 20–30 sec / side",
  ],
};

// Model the documented tables with real foreign keys and unique constraints.
// Both a finished and an in-flight session still reference old template slots.
const fixture = `
  create table profiles (id uuid primary key default gen_random_uuid());
  create type category as enum ('strength','hypertrophy','power');
  create table exercises (id uuid primary key default gen_random_uuid(), name text unique,
    owner_id uuid, category category not null, is_archived boolean default false);
  create table muscle_groups (id uuid primary key default gen_random_uuid(), name text);
  create table exercise_muscles (exercise_id uuid references exercises, muscle_group_id uuid references muscle_groups,
    role text, set_credit numeric, primary key(exercise_id, muscle_group_id));
  create table workout_templates (id uuid primary key default gen_random_uuid(), user_id uuid references profiles,
    name text, description text, is_archived boolean default false, unique(user_id, name));
  create table workout_template_exercises (id uuid primary key default gen_random_uuid(), template_id uuid references workout_templates,
    exercise_id uuid references exercises, position int, target_sets int, target_reps_min int, target_reps_max int,
    target_text text, unique(template_id, position), unique(template_id, exercise_id));
  create table workouts (id uuid primary key default gen_random_uuid(), user_id uuid references profiles,
    template_id uuid references workout_templates, template_name_snapshot text, status text);
  create table workout_exercises (id uuid primary key default gen_random_uuid(), workout_id uuid references workouts,
    exercise_id uuid references exercises, source_template_exercise_id uuid references workout_template_exercises, target_sets int);
  create table sets (workout_exercise_id uuid references workout_exercises, load_kg numeric, reps int);
  insert into profiles default values;
  insert into exercises (name, category) values ('Chest-Supported Row','strength'), ('Pogo Hops','power'),
    ('Seated/Bent-Knee Calf Raise','hypertrophy'), ('Bench Press','strength');
  insert into exercises (name, category, owner_id) select 'Hip Thrust', 'strength', id from profiles;
  insert into muscle_groups (name) values ('Back'), ('Biceps'), ('Glutes'), ('Quads'), ('Hamstrings'), ('Calves');
  insert into exercise_muscles select e.id, g.id, case when g.name = 'Back' then 'primary' else 'secondary' end, 1
    from exercises e, muscle_groups g where e.name = 'Chest-Supported Row' and g.name in ('Back','Biceps');
  insert into workout_templates (user_id, name)
    select id, unnest(array['Upper A','Lower A','Upper B','Lower B']) from profiles;
  insert into workout_template_exercises(template_id, exercise_id, position, target_sets)
    select t.id, e.id, 1, 4 from workout_templates t, exercises e
    where (e.name = 'Pogo Hops' and t.name = 'Lower A') or (e.name = 'Chest-Supported Row' and t.name = 'Upper A');
  insert into workouts (user_id, template_id, template_name_snapshot, status)
    select user_id, id, name, case when name = 'Upper A' then 'completed' else 'in_progress' end
    from workout_templates where name in ('Lower A','Upper A');
  insert into workout_exercises (workout_id, exercise_id, source_template_exercise_id, target_sets)
    select w.id, te.exercise_id, te.id, te.target_sets from workouts w join workout_template_exercises te on te.template_id = w.template_id;
  insert into sets select id, 50, 9 from workout_exercises;
`;
const history = `select w.*, we.*, e.name, s.load_kg, s.reps, te.target_sets as original
  from workouts w join workout_exercises we on w.id = we.workout_id
  join exercises e on we.exercise_id = e.id join sets s on s.workout_exercise_id = we.id
  join workout_template_exercises te on we.source_template_exercise_id = te.id order by w.status`;
const active = `select t.name, te.*, e.name as movement from workout_templates t
  join workout_template_exercises te on t.id = te.template_id join exercises e on te.exercise_id = e.id
  where not t.is_archived order by t.name, te.position`;

test("004 preserves snapshots, shares IDs, installs the exact program once and protects later edits", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const rows = async (sql) => (await db.query(sql)).rows;
  await db.exec(fixture);
  const before = await rows(history);
  const [original] = await rows(report);
  assert.deepEqual(original.history_counts, {
    completed: 1,
    in_progress: 1,
    workout_exercises: 2,
    logged_sets: 2,
  });
  assert.equal(original.shared_row, false);
  assert.equal(before.length, 2);
  const custom = await rows("select id from exercises where name = 'Hip Thrust'");
  await db.exec("update exercises set is_archived=true where name='Chest-Supported Row'");
  await assert.rejects(db.exec(migration), /Reactivate/);
  assert.equal((await rows("select * from exercises")).length, 5);
  assert.deepEqual(await rows(history), before);
  await db.exec("update exercises set is_archived=false where name='Chest-Supported Row'");
  await db.exec(migration);
  assert.deepEqual(await rows(history), before);
  const [updated] = await rows(report);
  assert.deepEqual(updated.history_counts, original.history_counts);
  assert.equal(Number(updated.weekly_slots), 24);
  assert.equal(Number(updated.weekly_sets), 59);
  assert.equal(updated.shared_row, true);
  assert.deepEqual(
    updated.templates.map((day) => day.sets),
    [17, 11, 20, 11],
  );
  const slots = (await rows(active)).sort(programOrder);
  assert.equal(slots.length, 24);
  assert.equal(slots.find((s) => s.movement === "Hip Thrust").exercise_id, custom[0].id);
  assert.equal(
    slots.reduce((sum, s) => sum + s.target_sets, 0),
    59,
  );
  assert.deepEqual([...new Set(slots.map((s) => s.name))], Object.keys(expected));
  for (const [day, goals] of Object.entries(expected)) {
    const today = slots.filter((s) => s.name === day);
    assert.deepEqual(
      today.map((s) => s.position),
      goals.map((_, i) => i + 1),
    );
    assert.deepEqual(
      today.map(
        (s) => exerciseName(s.movement) + " " + targetLabel(s, movement(s.movement, s.target_text)),
      ),
      goals,
    );
  }
  const oldRow = before.find((s) => s.name === "Chest-Supported Row").exercise_id;
  assert.deepEqual(
    slots.filter((s) => s.movement === "Chest-Supported Row").map((s) => s.exercise_id),
    [oldRow, oldRow],
  );
  assert.equal((await rows("select * from exercises where name like '%Calf Raise'")).length, 2);
  assert.equal(
    (await rows("select * from exercises where name='Leg Press' and not is_archived")).length,
    1,
  );
  assert.equal(
    (
      await rows(
        "select * from exercise_muscles em join exercises e on e.id=em.exercise_id where e.name='Hack Squat'",
      )
    ).length,
    2,
  );
  await db.exec("update workout_template_exercises set target_sets = 5 where position = 2");
  const edited = await rows(active);
  await db.exec(migration);
  assert.deepEqual(await rows(active), edited);
  assert.deepEqual(await rows(history), before);
  assert.equal((await rows("select * from workout_templates")).length, 8);
  await db.exec("insert into profiles default values");
  const [ambiguous] = await rows(report);
  assert.equal(ambiguous.templates, null);
  assert.equal(ambiguous.history_counts, null);
  await assert.rejects(db.exec(migration), /account_id/);
  assert.deepEqual(await rows(active), edited);
});
