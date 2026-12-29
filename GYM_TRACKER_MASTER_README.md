# Gym Tracker

[Open Gym Tracker](https://gymyracking.vercel.app) · [GitHub](https://github.com/BenJTowers/GymTracking)

A personal, mobile-first workout log built with Next.js App Router, TypeScript, Tailwind CSS and Supabase. Sign in with the existing email and password. On an iPhone, open the production site in Safari and choose **Share → Add to Home Screen**. The manifest opens Home in standalone mode. Authentication uses Supabase session cookies. There is no offline write queue or service worker cache of private workouts.

## Training on a phone

- **Home** shows weekly workouts, working sets and minutes, recent sessions and the featured graph. Start a workout, or resume the single in-progress session. The other tabs also show a resume link.
- **Start workout** shows the exercise and set totals. Tap Preview for the ordered list or start directly. The session clock and progress bar update as you train. Use any order, or follow Next exercise.
- **In a workout**, open an exercise's options to skip or adjust today's sets. The restore button brings a skipped exercise back. Search to add movements outside the plan. These changes stay in the current session.
- **Log set** starts with the most recent load, comparing with the same exercise's prior session. Tap a number to replace it or use the step buttons. RIR is optional. Tap the pencil to correct a set before finishing. If a save fails, keep the form open and retry after reconnecting. If another request has already logged a set, check Today before continuing.
- **Finish** opens the session summary, notes, optional bodyweight and an explicit save button. Early completion shows what remains. Completing a session and recording any bodyweight succeed or fail together.
- **History** groups completed sessions by month. Search by workout name or open older results in batches of 25. Deletion requires confirmation and removes the session and sets. The separate bodyweight entry remains.
- **Analytics** lets you change the featured exercise for both Analytics and Home. Touch or drag across the chart to inspect each entry. Charts use up to 40 recent sessions or bodyweight readings. Loaded sets use the best Epley estimate (load × (1 + reps / 30)), with added load only for weighted bodyweight work. Unloaded reps and timed movements have separate metrics. Reporting uses the device's local time zone, with UTC as fallback. The week starts Monday. Weekly and calendar-month muscle totals page through the existing effective-set credits, including partial credits.
- **Templates** lets you edit names, targets and cues, reorder or add exercises, and confirm removals or archiving. Changes affect future sessions. Restoring an archived template requires database access.

## Exercise library

Migration 004 resolves movements by name within the system library and the selected user's exercises. It reuses exercise IDs, including the same Chest-Supported Row ID for both upper days. The original Seated/Bent-Knee Calf Raise appears as Bent-Knee Calf Raise on current screens. The database and historical workout screens retain the original name.

The additions to the original 30 exercises are Hack Squat, Leg Press, Hip Thrust, Seated Hamstring Curl, Leg Extension and Single-Leg Romanian Deadlift. New lower-body movements receive muscle group credits using the existing primary/secondary roles. Old movements such as jumps, Trap-Bar Deadlift, Romanian Deadlift and Seated Row remain available in the exercise picker.

## Current workout templates

One pass through the four days includes **24 exercise slots and 59 working sets**. The two upper days prioritize strength and hypertrophy with manageable volume. The lower days balance progressive loading with lower-fatigue movement work. Track the three weekly runs separately in Strava.

### Upper A — Bench strength, chest and back

7 exercises, 17 sets.

| Exercise | Sets × reps | Rest |
|---|---|---|
| Bench Press | 3 × 3–8 | 180 s |
| Chest-Supported Row | 3 × 8–12 | 180 s |
| Incline Chest Press | 2 × 8–12 | 120 s |
| Lat Pulldown | 3 × 8–12 | 120 s |
| Lateral Raise | 2 × 12–20 | 90 s |
| Cable Curl | 2 × 8–12 | 90 s |
| Triceps Extension | 2 × 8–12 | 90 s |

### Lower A — Strength and hypertrophy

4 exercises, 11 sets. Aim for 1–3 reps in reserve (RIR) on stable, supported movements.

| Exercise | Sets × reps | Rest |
|---|---|---|
| Hack Squat | 3 × 6–10 | 180 s |
| Hip Thrust | 3 × 8–12 | 180 s |
| Seated Hamstring Curl | 3 × 8–12 | 120 s |
| Leg Extension | 2 × 10–15 | 120 s |

To substitute Leg Press, skip Hack Squat and add Leg Press. Use the same 3 × 6–10 target and 180 seconds of rest.

### Upper B — Shoulder strength and hypertrophy

8 exercises, 20 sets.

| Exercise | Sets × reps | Rest |
|---|---|---|
| Shoulder Press | 3 × 3–8 | 180 s |
| Pull-ups | 3 × 6–12 | 180 s |
| Chest Press | 2 × 8–12 | 120 s |
| Chest-Supported Row | 3 × 8–12 | 180 s |
| Lateral Raise | 3 × 12–20 | 90 s |
| Rear Delt Fly | 2 × 12–20 | 90 s |
| Hammer Curl | 2 × 8–12 | 90 s |
| Overhead Triceps Extension | 2 × 8–12 | 90 s |

### Lower B — Mobility, stability and resilience

5 exercises, 11 sets. Aim for 3–4 RIR on strength work. Emphasize control, balance and range of motion.

| Exercise | Sets × reps or duration | Rest |
|---|---|---|
| ATG Split Squat | 2 × 6–10 per leg | 90 s |
| Single-Leg Romanian Deadlift | 2 × 8–10 per leg | 90 s |
| Standing Calf Raise | 3 × 10–15 | 90 s |
| Bent-Knee Calf Raise | 2 × 12–20 | 90 s |
| Copenhagen Plank | 2 × 20–30 seconds per side | 90 s |

## Logging, rest and progression

- Log **one set after both sides**. Enter the count for one leg or the duration for one side. Use 0 lb for unweighted movements. You can log outside the target, edit a set in the active workout, or change today's set count with **Sets for today**. Template changes only affect future workouts.
- The optional timer starts after a working set if the prescribed count has not been reached. Pause, resume, adjust by 15 seconds, skip or restart it freely. It never blocks logging. The timer follows elapsed time and saves adjustments for that set in the current browser tab. Exercises without a set target can use **Sets for today**. Movements without a specified rest default to 90 seconds.
- The most recent completed workout with working sets for this exercise supplies the date and previous performance, across all templates. Skips and warmup-only sessions do not replace that performance.
- Add reps within the range. Once every prescribed set reaches the upper bound with good form at a consistent weight, consider adding a little load and starting near the bottom of the range. For bodyweight work, build reps before adding weight. For holds, build time or add a small load. Suggestions never change the logged weight.
- The existing `log_set` RPC stores a whole-number count in `sets.reps`. For timed movements this count is **seconds**, and the two target range fields also use seconds. `src/lib/training.ts` recognizes Copenhagen Plank, Pogo Hops and time units in snapshot target text. The app plots duration for timed sets and reps for unloaded sessions. Generic database volume and estimated 1RM views assume repetitions and should be excluded for timed work. Historical count values are never converted.

## Optional Lower B finisher

Spend 1–2 minutes each on knee-to-wall ankle mobility, 90/90 hip transitions, adductor rock-backs and a deep squat hold. This is an informational section after the exercise list. It adds no logged exercises, sets or muscle credits.


## Local setup and checks

Use Node.js 22.13+ on the 22.x line and npm. In an ignored `.env.local` file set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the matching project URL and publishable key. Use a separate test project for interactive writes. No service role or database password is required by the app.

```sh
npm ci
npm run dev
```

Run the release checks with the development server stopped.

```sh
npm test
npm run lint
npx tsc --noEmit
npm run build
```

The Node test suite uses isolated PGlite databases for SQL tests. It covers migration retries and historical snapshots, transaction failures, duplicate set submissions, training rules, rest controls, redirects, reporting boundaries and pagination. Check mobile screens with disposable accounts before release.

## Supabase prerequisites and deployment

This repository upgrades the existing GymTracking database. A blank project first needs the original schema and library from a trusted backup or the original `001_gym_tracker_v1.sql`, `002_seed_exercises.sql` and `003_seed_workout_templates.sql` files, which are outside this repository. Keep Supabase Auth, the profile, owner-scoped RLS policies, the `muscle_set_credits` view and the unique active-workout and exercise indexes. Never rerun the seed scripts on a populated installation.

1. Check [the read-only report](supabase/verify_program.sql) before applying changes. For multiple profiles, set the intended profile UUID in the report and in migration 004. Existing dashboard SQL installs may be absent from the migration ledger.
2. On an older installation only, apply [004](supabase/migrations/004_four_day_program.sql) as one block. It archives the four previous templates and keeps their rows and exercise references. An interrupted session retains its snapshot. The default program should show 24 slots, 59 sets and `shared_row = true`. Compare the history counts before and after. The existing production program already has 004.
3. Apply [005](supabase/migrations/005_atomic_training_actions.sql) once before deploying this version. It adds four authenticated, security-invoker functions. `save_working_set` checks ownership, status and the expected count before delegating numbering to the original `log_set`. `adjust_training_session` serializes changes with `finish_training_session`, which saves notes and optional weight in the same transaction. `move_template_slot` reorders a template in a single operation. Existing `start_workout` still snapshots templates. Confirm all four new functions exist and are executable by the authenticated role.
4. Use the same two environment variables in the existing Vercel project. A push to `main` triggers the GitHub integration. SQL changes require a separate Supabase migration. Verify the deployed commit, signed-out redirects, login page and `/manifest.webmanifest`. Keep production smoke tests read-only.

Server actions validate inputs and ownership using the signed-in user's session. Weight entry and display use pounds. Storage uses kilograms. Timer adjustments are scoped to the current browser tab and set. A fresh tab rebuilds the timer from the saved set timestamp.
