import { test } from "node:test";
import assert from "node:assert/strict";
import {
  quantity,
  summary,
  nextSlot,
  periods,
  dayKey,
  timezone,
  destination,
  duration,
  clockText,
  bodyweight,
  positive,
} from "../src/lib/session.ts";
import { collectPages, trend, totals } from "../src/lib/stats.ts";
import { readSet } from "../src/lib/training.ts";

test("login redirects stay within training routes", () => {
  for (const url of [
    "//elsewhere.test",
    "/\\elsewhere",
    "/dashboard?x=1",
    "/login",
    "/%2fanything",
    "https://example.test",
  ])
    assert.equal(destination(url), "/dashboard");
  for (const url of ["/workout/start", "/settings/templates", "/analytics", "/history"])
    assert.equal(destination(url), url);
});
test("working set progress caps extras, counts partial skipped work and wraps around", () => {
  const slots = [0, 1, 3, 4, 1].map((n, id) => ({
    id: String(id),
    target_sets: 3,
    sets: Array(n),
    status: id === 4 ? "skipped" : "planned",
  }));
  assert.deepEqual(summary(slots), {
    done: 2,
    skipped: 1,
    logged: 9,
    trained: 4,
    target: 12,
    progress: 7,
    unfinished: 2,
  });
  assert.equal(nextSlot(slots, "0").id, "1");
  assert.equal(nextSlot(slots, "2").id, "0");
  assert.equal(nextSlot(slots.slice(2)), undefined);
});
test("local dates, Monday boundaries, DST and overlapping months", () => {
  const zone = "America/Phoenix";
  assert.equal(dayKey("2026-03-02T06:59:00Z", zone), "2026-03-01");
  const { week, month } = periods("2026-03-02T06:59:00Z", zone);
  assert.deepEqual([week, month], ["2026-02-23", "2026-03-01"]);
  assert.equal(periods("2026-03-09T04:00:00Z", "America/New_York").week, "2026-03-09");
  assert.equal(timezone("bogus"), "UTC");
  assert.equal(quantity(1, "exercise"), "1 exercise");
  assert.equal(quantity(0, "set"), "0 sets");
  assert.equal(clockText(179), "02:59");
  assert.equal(clockText(3601), "01:00:01");
  assert.equal(duration("2026-12-01T07:52Z", "2026-12-01T09:03Z"), "1h 11m");
  const rows = ["2026-02-28", "2026-03-01"].map((performed_at) => ({
    performed_at,
    muscle_group_name: "Back",
    set_credit: 0.5,
  }));
  assert.deepEqual(
    totals(rows, week, month, (x) => x),
    [{ name: "Back", week: 1, month: 0.5 }],
  );
});
test("pagination goes past the API limit and propagates page failures", async () => {
  const items = Array.from({ length: 1304 }, (_, i) => i);
  assert.deepEqual(await collectPages(async (a, b) => items.slice(a, b + 1)), items);
  await assert.rejects(
    collectPages(async (a) => {
      if (a) throw new Error("offline");
      return items.slice(0, 500);
    }),
  );
});
test("chart data keeps holds, unloaded counts and weighted estimates distinct", () => {
  const sample = [
    { timed: false, date: "today", sets: [{ load_kg: 60, reps: 10 }] },
    { timed: false, date: "earlier", sets: [{ load_kg: 0, reps: 20 }] },
  ];
  assert.deepEqual(trend(sample, false, false).points, [{ date: "today", value: 80 }]);
  assert.equal(trend(sample.slice(1), false, true).metric, "reps");
  assert.equal(trend([{ ...sample[0], timed: true }], true, true).points[0].value, 10);
  assert.equal(trend([], true, true).metric, "seconds");
});
test("database bounds reject invalid effort, counts, and nonpositive bodyweight", () => {
  for (const s of ["0", "-1", "0.3", "32768", "x"]) assert.equal(positive(s), null);
  assert.equal(bodyweight(""), null);
  assert.equal(bodyweight("180.5"), 180.5);
  for (const n of ["0", "Infinity", "-1", "na"]) assert.equal(bodyweight(n), false);
  const form = new FormData();
  form.set("loadLb", "0");
  form.set("reps", "12");
  for (const n of ["11", "1.01", "-2"]) {
    form.set("rir", n);
    assert.equal(readSet(form), null);
  }
});
