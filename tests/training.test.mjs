import { test } from "node:test";
import assert from "node:assert/strict";
import { additionTarget, movement, progression, readSet, targetLabel } from "../src/lib/training.ts";
import { changeRest, needsRest, remaining } from "../src/lib/rest.ts";

test("rest defaults cover every movement and Leg Press", () => {
  const durations = {
    180: [
      "Bench Press",
      "Shoulder Press",
      "Hack Squat",
      "Leg Press",
      "Hip Thrust",
      "Pull-ups",
      "Chest-Supported Row",
    ],
    120: [
      "Incline Chest Press",
      "Chest Press",
      "Lat Pulldown",
      "Seated Hamstring Curl",
      "Leg Extension",
    ],
    90: [
      "Lateral Raise",
      "Rear Delt Fly",
      "Cable Curl",
      "Hammer Curl",
      "Triceps Extension",
      "Overhead Triceps Extension",
      "Standing Calf Raise",
      "Bent-Knee Calf Raise",
      "Seated/Bent-Knee Calf Raise",
      "ATG Split Squat",
      "Single-Leg Romanian Deadlift",
      "Copenhagen Plank",
    ],
  };
  for (const [duration, names] of Object.entries(durations)) {
    for (const name of names) assert.equal(movement(name).rest, Number(duration), name);
  }
});

test("substitute and timed picker defaults are usable without editing the template", () => {
  assert.deepEqual(additionTarget("Leg Press"), additionTarget("Hack Squat"));
  assert.equal(targetLabel(additionTarget("Leg Press"), movement("Leg Press")), "3 × 6–10");
  assert.equal(
    targetLabel(additionTarget("Copenhagen Plank"), movement("Copenhagen Plank")),
    "2 × 20–30 sec / side",
  );
});

test("rest runs only between working sets and follows the wall clock", () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((n) => needsRest(n, 3)),
    [false, true, true, false, false],
  );
  assert.equal(needsRest(1, null), false);
  assert.equal(needsRest(1, 1), false);
  const initial = { duration: 90000, remaining: 90000, started: 1000 };
  assert.equal(remaining(initial, 200000), 0);
  const paused = changeRest(initial, "pause", 11000);
  assert.equal(remaining(paused, 200000), 80000);
  const more = changeRest(paused, 15, 220000);
  assert.equal(remaining(more, 310000), 95000);
  const active = changeRest(more, "resume", 320000);
  const less = changeRest(active, -15, 330000);
  assert.equal(remaining(less, 340000), 60000);
  const skipped = changeRest(less, "skip", 350000);
  assert.equal(remaining(skipped, 350000), 0);
  assert.equal(remaining(changeRest(skipped, "restart", 360000), 361000), 89000);
});

function entry(values) {
  const form = new FormData();
  for (const [field, value] of Object.entries(values)) form.set(field, value);
  return readSet(form);
}
const goal = { target_sets: 2, target_reps_min: 8, target_reps_max: 10, target_text: null };

test("whole seconds per side and reps per leg each produce one count, even outside the target", () => {
  const plank = movement("Copenhagen Plank");
  assert.equal(plank.timed, true);
  assert.equal(
    targetLabel({ ...goal, target_reps_min: 20, target_reps_max: 30 }, plank),
    "2 × 20–30 sec / side",
  );
  assert.equal(entry({ seconds: "37", loadLb: "0" }).reps, 37);
  assert.equal(movement("Pogo Hops").timed, true);
  assert.equal(movement("Custom hold", "45 seconds").timed, true);
  const single = movement("Single-Leg Romanian Deadlift");
  assert.equal(targetLabel(goal, single), "2 × 8–10 / leg");
  assert.deepEqual(entry({ reps: "5", loadLb: "22.5", rir: "3" }), { reps: 5, loadLb: 22.5, rir: 3 });
  for (const reps of ["", "0", "-1", "2.2", "x"]) assert.equal(entry({ reps, loadLb: "0" }), null);
  assert.equal(entry({ reps: "1", loadLb: "-5" }), null);
  assert.equal(entry({ reps: "1", loadLb: "0", rir: "-1" }), null);
});

test("only complete top-of-range performances prompt load progression", () => {
  const lift = movement("Bench Press");
  const set = { load_kg: 40, reps: 10 };
  assert.match(progression(goal, lift, [set]), /Build toward/);
  assert.match(progression(goal, lift, [set, { ...set, reps: 9 }]), /Build toward/);
  assert.match(progression(goal, lift, [set, set]), /increase.*8 reps/);
  assert.match(progression(goal, lift, [set, { ...set, load_kg: 30 }]), /different loads/);
  const bw = { load_kg: 0, reps: 12 };
  assert.match(progression(goal, movement("Pull-ups"), [bw, bw]), /external weight/);
  assert.match(progression(goal, movement("Copenhagen Plank"), [bw, bw]), /longer hold/);
  assert.equal(progression({ ...goal, target_sets: null }, lift, [set]), null);
});
