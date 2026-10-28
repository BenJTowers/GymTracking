# Gym Tracker Web App — Master Implementation Plan

## 1. Project Overview

This project is a mobile-first workout tracking web app intended primarily for iPhone use as an installable PWA.

It replaces a working Notion prototype that was used to validate the workout structure, logging workflow, exercise history, and progression tracking needs.

The app should focus on:

- fast workout logging during a real gym session
- flexible workout templates
- exercise-specific history and progress
- simple training analytics
- bodyweight tracking
- a clean mobile-first experience
- preserving workout history even when templates change

The app should initially be built for a single user, but the backend and security model should support multiple users cleanly from the start.

---

## 2. Core Product Philosophy

The app should not be rigid.

Workout templates provide a planned structure, but once a workout begins the user should be free to:

- skip exercises
- reorder exercises
- add exercises that were not in the original template
- substitute exercises
- stop early
- leave notes

Historical workouts must never change when a workout template is edited later.

Key rule:

> A workout template is the current plan.
>
> A workout session is a snapshot of what was planned and what actually happened.

When a workout starts, the template exercises are copied into the active workout.

---

## 3. Intended User Flow

### Authentication

A user visits the site and logs in with valid credentials.

Authentication is handled by Supabase Auth.

After login, the user is taken to the dashboard.

### Dashboard

The dashboard should eventually include:

- recent workout history
- featured lift progress graph
- effective/direct sets per muscle group for the current week
- effective/direct sets per muscle group for the current month
- bodyweight trend over time
- quick action to start a workout
- active workout resume button if a workout is already in progress

The dashboard can begin simple in V1.

The workout logging flow is more important than analytics polish.

### Start Workout

The user taps `Record Workout`.

They choose one of their workout templates, such as:

- Upper A
- Lower A
- Upper B
- Lower B

Starting a workout should create:

1. a `workouts` row
2. `workout_exercises` rows copied from the selected template

The workout then exists independently from the template.

### Active Workout Screen

The user sees the planned exercises in order.

Example:

```text
Upper A

Bench Press
3 × 3–8
0 / 3 sets completed

Chest-Supported Row
3 × 8–12
0 / 3 sets completed

Incline Chest Press
3 × 8–12
0 / 3 sets completed
```

Each exercise should be tappable.

The user should also be able to:

- add another exercise
- reorder exercises
- skip an exercise
- optionally remove an exercise from the active session

These changes affect only the current workout.

### Exercise Logging Screen

When the user opens an exercise, they should see:

- exercise name
- target sets/reps
- last performance for that exercise
- progress graph over time
- sets already completed today
- controls for logging the next set

Example:

```text
BENCH PRESS
Target: 3 × 3–8

Last performance
185 × 8 @ 2 RIR
185 × 8 @ 1 RIR
185 × 7 @ 1 RIR

Today
Set 1 — 190 × 8 @ 2 RIR
Set 2 — 190 × 7 @ 1 RIR

Weight   [ 190 ]
Reps     [   8 ]
RIR      [   2 ]

[ LOG SET ]
```

The user should only enter:

- weight
- reps
- reps in reserve (RIR)

The system should automatically determine:

- set number
- volume
- estimated 1RM

Volume and e1RM should be derived rather than stored.

Recommended formulas:

```text
volume = load × reps
e1RM = load × (1 + reps / 30)
```

Use the Epley formula for the initial e1RM implementation.

### Previous Performance

For an exercise, the app should show the most recent previous workout in which that exercise was performed.

This should not depend on workout template.

If Bench Press was most recently done during Upper B because it was manually added, that Upper B session should be considered the previous Bench Press performance.

The lookup should be based on:

`exercise_id + most recent completed workout`

not:

`previous workout of the same template`

### Finish Workout

When the user finishes the workout, they should be able to:

- add workout notes
- optionally record bodyweight
- mark the workout completed

Bodyweight should be stored in a separate bodyweight history table even if entered during workout completion.

The workout should then appear in workout history and dashboard analytics.

---

## 4. V1 Scope

V1 should include:

- email/password authentication
- protected application routes
- workout dashboard
- workout templates
- start workout flow
- active workout screen
- exercise logging
- automatic set numbering
- weight / reps / RIR logging
- previous exercise performance
- exercise history
- exercise progress graph
- add exercise during workout
- skip exercise
- workout completion
- workout notes
- bodyweight entry
- workout history
- weekly/monthly muscle-set analytics
- bodyweight trend
- featured lift graph
- installable PWA behavior

---

## 5. Explicitly Deferred Features

These should NOT block V1:

- automatic progression recommendations
- AI-generated workout changes
- Apple Health integration
- HealthKit
- Apple Watch app
- Live Activities
- advanced offline sync
- social features
- rest timer
- notifications
- PR celebration system
- complex periodization
- coach accounts
- public profiles

A future progression system may use:

- weight
- reps
- RIR
- target rep ranges
- target sets
- previous session performance

Example future rule:

```text
If all target sets reach the top of the rep range
with acceptable RIR, recommend increasing weight.
```

This is V2.

---

## 6. Technology Stack

### Frontend

Use:

- Next.js
- TypeScript
- App Router
- Tailwind CSS
- mobile-first responsive design

The app should be optimized primarily for iPhone.

### Backend

Use Supabase:

- Supabase Auth
- PostgreSQL
- Row Level Security
- Supabase JavaScript client
- Supabase SSR utilities for Next.js

### Deployment

Recommended:

- Vercel for Next.js deployment
- Supabase hosted PostgreSQL/Auth
- install as an iPhone PWA using Safari → Add to Home Screen

No native iOS/Xcode application is required for V1.

---

## 7. Suggested Route Structure

```text
/
├── login
├── dashboard
├── workout
│   ├── start
│   └── [workoutId]
│       └── exercise
│           └── [workoutExerciseId]
├── history
├── exercises
│   └── [exerciseId]
└── settings
    └── templates
```

Possible later additions:

```text
/settings/profile
/settings/exercises
/settings/units
```

---

## 8. Database Architecture

The database has already been created in Supabase using migration files.

Current migrations:

```text
001_gym_tracker_v1.sql
002_seed_exercises.sql
003_seed_workout_templates.sql
```

The following schema is live.

---

## 9. Database Tables

### `profiles`

One row per Supabase Auth user.

Columns conceptually include:

```text
id
display_name
preferred_weight_unit
timezone
featured_exercise_id
created_at
updated_at
```

`id` references `auth.users.id`.

### `exercises`

Exercise catalogue.

System exercises have:

```text
owner_id = NULL
```

Custom user exercises have:

```text
owner_id = auth.uid()
```

Columns:

```text
id
owner_id
name
category
description
is_archived
created_at
```

Categories currently include:

```text
Strength
Hypertrophy
Power
Mobility
```

### `muscle_groups`

Global muscle group reference data.

Current groups include:

```text
Chest
Back
Lats
Biceps
Triceps
Front Delts
Side Delts
Rear Delts
Quads
Hamstrings
Glutes
Calves
Adductors
Core
Spinal Erectors
```

### `exercise_muscles`

Maps exercises to muscle groups.

Columns:

```text
exercise_id
muscle_group_id
role
set_credit
```

Example:

```text
Bench Press

Chest        primary     1.00
Triceps      secondary   0.50
Front Delts  secondary   0.50
```

These credits are approximate analytics weights, not physiological truths.

The UI should describe them as `effective sets` or similar.

### `workout_templates`

Stores the user's current workout plans.

Columns:

```text
id
user_id
name
description
is_archived
created_at
updated_at
```

Initial templates:

```text
Upper A
Upper B
Lower A
Lower B
```

### `workout_template_exercises`

Exercises contained within a workout template.

Columns:

```text
id
template_id
exercise_id
position
target_sets
target_reps_min
target_reps_max
target_text
notes
created_at
```

For unusual exercises, `target_text` can store things like:

```text
15–25 sec
20–40 sec / side
6–10 / leg
```

### `workouts`

One row per actual workout session.

Columns:

```text
id
user_id
template_id
template_name_snapshot
status
started_at
completed_at
notes
created_at
updated_at
```

Status values:

```text
in_progress
completed
abandoned
```

The schema currently allows only one active `in_progress` workout per user.

### `workout_exercises`

The actual exercises planned/performed in a workout.

These are copied from the template when the workout begins.

Columns:

```text
id
workout_id
exercise_id
source_template_exercise_id
position
target_sets
target_reps_min
target_reps_max
target_text
status
notes
created_at
```

Statuses:

```text
planned
in_progress
completed
skipped
```

If an exercise is manually added during a workout:

```text
source_template_exercise_id = NULL
```

### `sets`

Individual logged sets.

Columns:

```text
id
workout_exercise_id
set_number
set_type
load_kg
reps
rir
created_at
```

Set types:

```text
working
warmup
```

The UI should normally default to `working`.

The user should not need to manually choose set number.

### `bodyweight_entries`

Bodyweight history.

Columns:

```text
id
user_id
workout_id
weight_kg
recorded_at
notes
created_at
```

`workout_id` is optional.

This allows bodyweight to be entered during workout completion or independently from the dashboard.

---

## 10. Important Database Behavior

### Weight Storage

Store weight internally in kilograms.

The user's display preference comes from:

```text
profiles.preferred_weight_unit
```

Supported display units:

```text
kg
lb
```

Convert in the UI.

### Historical Snapshot Rule

When starting a workout:

```text
workout_template_exercises
        ↓ COPY
workout_exercises
```

Never read active workout targets directly from the live template.

This ensures historical sessions remain accurate when a template changes later.

### Template Editing

Workout templates should eventually be editable in the frontend.

Users should be able to:

- edit sets
- edit rep ranges
- add exercises
- remove exercises
- reorder exercises
- duplicate templates
- archive templates

Changing a template must not alter completed or active workout history.

---

## 11. Existing Database RPC Functions

### `start_workout(template_id)`

The database already includes:

```text
start_workout(template_id)
```

It:

1. verifies template ownership
2. creates an in-progress workout
3. snapshots the template name
4. copies all template exercises into `workout_exercises`
5. returns the new workout UUID

Prefer using this function when starting workouts rather than duplicating this logic in the frontend.

### `log_set(...)`

The database includes:

```text
log_set(
    workout_exercise_id,
    load_kg,
    reps,
    rir,
    set_type
)
```

It:

1. verifies ownership
2. locks the workout exercise
3. determines the next set number
4. inserts the set
5. returns the inserted row

Use this RPC for set logging.

This avoids race conditions and keeps set numbering server-side.

---

## 12. Existing Analytics Views

### `set_metrics`

Derived per-set analytics.

Includes:

```text
volume_kg
e1rm_kg
```

Use for:

- set history
- detailed exercise screens
- workout summaries

### `exercise_session_summary`

One row per exercise per workout.

Includes metrics such as:

```text
working_set_count
total_volume_kg
best_load_kg
best_e1rm_kg
total_reps
```

Use for:

- exercise progress graphs
- previous performance
- dashboard featured lift graph

### `muscle_set_credits`

One row per:

```text
working set × muscle group
```

Use to aggregate:

- weekly muscle sets
- monthly muscle sets
- arbitrary date-range muscle volume

Example:

```text
Chest      11 effective sets
Back       12 effective sets
Biceps      8 effective sets
```

---

## 13. Authentication and Security

Supabase Auth is already in use.

The schema uses Row Level Security.

Users should only be able to access:

- their own profile
- their own workout templates
- their own workouts
- their own workout exercises
- their own sets
- their own bodyweight entries
- system exercises
- their own custom exercises

System exercises are globally readable by authenticated users.

Do NOT bypass RLS from the client.

Do NOT expose the Supabase service role key to the browser.

Client-side code should use only safe public Supabase credentials and authenticated user sessions.

---

## 14. Current Seeded Exercises

```text
Broad Jump
Trap-Bar Deadlift
Romanian Deadlift
Rear-Foot-Elevated Split Squat
Nordic Hamstring Curl
45° Back Extension
Standing Calf Raise
Copenhagen Plank
Trap-3 Raise
Pogo Hops
Countermovement Jump
ATG Split Squat
Controlled Step-Down
Seated/Bent-Knee Calf Raise
Tibialis Raise
Shoulder Press
Pull-ups
Chest Press
Seated Row
Lateral Raise
Cable Curl
Triceps Extension
Overhead Triceps Extension
Hammer Curl
Rear Delt Fly
Chest Fly
Bench Press
Chest-Supported Row
Incline Chest Press
Lat Pulldown
```

---

## 15. Current Workout Templates

### Upper A

```text
Bench Press                3 × 3–8
Chest-Supported Row        3 × 8–12
Incline Chest Press        3 × 8–12
Lat Pulldown               3 × 8–12
Lateral Raise              3 × 8–12
Cable Curl                 2 × 8–12
Triceps Extension          2 × 8–12
Overhead Triceps Extension 2 × 8–12
Hammer Curl                2 × 8–12
```

### Upper B

```text
Shoulder Press             3 × 3–8
Pull-ups                   3 × 8–12
Chest Press                3 × 8–12
Seated Row                 3 × 8–12
Lateral Raise              3 × 8–12
Cable Curl                 2 × 8–12
Triceps Extension          2 × 8–12
Overhead Triceps Extension 2 × 8–12
Hammer Curl                2 × 8–12
Rear Delt Fly              3 × 8–12
Chest Fly                  3 × 8–12
```

### Lower A

Focus:

- knee capacity
- ankle capacity
- reactive/vertical power
- unilateral control
- back/trunk support

```text
Pogo Hops                   3 × 15–25 sec
Countermovement Jump        3 × 3
ATG Split Squat             3 × 6–10 / leg
Controlled Step-Down        3 × 8–12 / leg
Seated/Bent-Knee Calf Raise 3 × 8–15
Tibialis Raise              3 × 15–25
45° Back Extension          2–3 × 10–15
Trap-3 Raise                2 × 12–20
```

### Lower B

Focus:

- hip strength
- posterior chain
- horizontal power
- unilateral lower-body strength

```text
Broad Jump                      3 × 3
Trap-Bar Deadlift               3 × 4–6
Rear-Foot-Elevated Split Squat  3 × 6–10 / leg
Nordic Hamstring Curl           2–3 × 4–8
45° Back Extension              3 × 8–15
Standing Calf Raise             3 × 8–15
Copenhagen Plank                2 × 20–40 sec / side
Trap-3 Raise                    2 × 12–20
```

Romanian Deadlift can substitute for Trap-Bar Deadlift at approximately:

```text
3 × 6–8
```

---

## 16. Lower Body Training Philosophy

The lower-body plan is intentionally different from a pure hypertrophy program.

Primary goals:

- knee health/capacity
- ankle health/capacity
- hip health
- back/trunk strength
- mobility
- tendon loading
- unilateral control
- explosive strength

Guiding concept:

```text
Open → Own → Load → Express
```

Meaning:

1. open useful range through mobility
2. actively control that range
3. load the range with strength work
4. eventually express it explosively

---

## 17. Mobility Structure

Lower-day templates conceptually include two mobility sections.

These are currently not stored as structured database objects.

### Pre-workout: Open + Own

Examples:

```text
ankle rocks
90/90 transitions
bodyweight deep split-squat work
controlled hip/adductor movements
```

Then:

```text
power work
→ loaded strength work
```

### Post-workout / Separate Mobility

Examples:

```text
Couch Stretch
Deep Split-Squat Hold
Straight-Knee Calf Stretch
Bent-Knee Calf Stretch
90/90 Hip Work
Adductor Rockback / Frog Stretch
Hamstring Stretch
```

This does not need to be trackable in V1.

---

## 18. Dashboard Analytics

### Featured Lift

The user should be able to choose one:

```text
profiles.featured_exercise_id
```

Recommended V1 graph metric:

```text
best e1RM per completed session
```

Use:

```text
exercise_session_summary
```

### Muscle Group Sets

Support:

```text
This Week
This Month
```

Use:

```text
muscle_set_credits
```

Aggregate:

```text
SUM(set_credit)
GROUP BY muscle_group
```

Only completed workouts should normally count toward final analytics.

### Bodyweight Trend

Use:

```text
bodyweight_entries
```

Graph:

```text
date → weight
```

Display according to user preference.

---

## 19. Exercise Detail Screen

A standalone exercise page should eventually show:

- exercise name
- category
- description
- muscle groups
- performance graph
- recent session history
- best performance
- notes if added later

---

## 20. Previous Performance Query Logic

When opening an exercise during an active workout:

1. identify the `exercise_id`
2. find completed workouts before the current workout
3. find the most recent `workout_exercises` row using that exercise
4. return all working sets for that workout exercise
5. order by `set_number`

Do not restrict this to the same template.

---

## 21. Recommended Build Order

### Phase 1 — Project Foundation

1. create Next.js project
2. configure TypeScript
3. configure Tailwind
4. install Supabase packages
5. configure environment variables
6. build Supabase browser/server clients
7. implement auth middleware/session handling

### Phase 2 — Authentication

Build `/login`.

Support:

- email
- password
- login
- logout

After login:

```text
redirect → /dashboard
```

Protect authenticated routes.

### Phase 3 — Minimal Dashboard

Build a simple dashboard containing:

- user greeting
- Start Workout button
- active workout resume state
- recent workouts

Do not spend significant time on charts yet.

### Phase 4 — Start Workout

Build:

```text
/workout/start
```

Fetch user's templates.

When selected:

```text
start_workout(template_id)
```

Then redirect to:

```text
/workout/[workoutId]
```

### Phase 5 — Active Workout

Build:

```text
/workout/[workoutId]
```

Show:

- workout name
- planned exercises
- target sets/reps
- completed set count
- exercise status

Support:

- open exercise
- skip exercise
- add exercise
- eventually reorder

### Phase 6 — Exercise Logging

Build:

```text
/workout/[workoutId]/exercise/[workoutExerciseId]
```

Show:

- exercise target
- last performance
- today's sets
- weight input
- reps input
- RIR input
- Log Set button

Use:

```text
log_set(...)
```

After logging:

- refresh today's set list
- keep inputs efficient for mobile
- ideally prefill weight from previous set or previous session

Do not require manual set number entry.

### Phase 7 — Complete Workout

Add `Finish Workout`.

Allow:

- notes
- optional bodyweight

Then:

```text
status = completed
completed_at = now()
```

If bodyweight entered:

```text
insert into bodyweight_entries
```

### Phase 8 — History

Build `/history`.

Show completed workouts newest first.

Allow opening a workout to inspect:

- exercises
- sets
- notes
- bodyweight if logged

### Phase 9 — Analytics

Add dashboard:

- featured lift progress
- weekly muscle sets
- monthly muscle sets
- bodyweight graph

Use existing analytics views where possible.

### Phase 10 — Template Management

Build:

```text
/settings/templates
```

Support:

- change sets
- change rep ranges
- add exercise
- remove exercise
- reorder exercises
- archive template
- duplicate template

Do not mutate workout history.

### Phase 11 — PWA

After workflow is stable:

- add web app manifest
- app icons
- standalone display
- iPhone home-screen optimization
- viewport/mobile metadata
- install instructions

---

## 22. Mobile UX Priorities

The app must be comfortable to use between sets.

Prioritize:

- large tap targets
- minimal typing
- numeric keyboards for numbers
- very few modal layers
- one-handed operation where possible
- fast navigation
- persistent active workout state
- obvious Back to Workout control
- no unnecessary page reloads

Set logging should take only a few seconds.

---

## 23. Suggested Logging UX

```text
Weight
[ 190 ]

Reps
[ 8 ]

RIR
[ 2 ]

[ LOG SET ]
```

After logging:

```text
✓ Set 1 — 190 × 8 @ 2 RIR
```

Optional future convenience:

- prefill previous set's weight
- prefill previous workout's starting weight
- remember last RIR
- increment/decrement buttons

---

## 24. Data Integrity Rules

Important constraints already exist in the database.

Examples:

- one active workout per user
- unique set number per workout exercise
- one exercise occurrence per template
- one exercise occurrence per workout
- rep minimum cannot exceed rep maximum
- workout completion cannot occur before start time

Preserve these assumptions in frontend behavior.

---

## 25. Notes for Codex

Do not redesign the database before first building against it.

Use the existing migrations/schema as the source of truth.

If a frontend requirement appears impossible with the current schema:

1. document the issue
2. propose the smallest schema change
3. add a new numbered migration
4. never modify already-applied migrations in place

Example:

```text
004_add_something.sql
```

Do not edit:

```text
001_gym_tracker_v1.sql
```

after it has been applied.

---

## 26. Migration Discipline

Current migration history:

```text
001_gym_tracker_v1.sql
002_seed_exercises.sql
003_seed_workout_templates.sql
```

Future DB changes should always be additive:

```text
004_...
005_...
006_...
```

`003_seed_workout_templates.sql` should not be rerun after manual template customization because it intentionally replaces the contents of the four initial templates.

---

## 27. Environment Variables

Expected frontend environment variables:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Use the current Supabase-recommended public/publishable key configuration.

Never place the service role key in client-side code.

---

## 28. Initial Design Direction

Keep V1 visually clean and functional rather than over-designed.

Suggested direction:

- high contrast
- neutral dark/light theme
- large typography for exercise names
- compact cards
- clear numeric data
- minimal decoration
- strong hierarchy
- mobile-first spacing

Do not let visual polish delay the working gym flow.

---

## 29. Definition of V1 Success

V1 is successful when a user can:

1. open the app on an iPhone
2. log in
3. start Upper A
4. open Bench Press
5. see the last Bench Press performance
6. enter weight, reps, and RIR
7. log several sets
8. return to the workout
9. perform the remaining exercises
10. add an unplanned exercise
11. finish the workout
12. add notes and bodyweight
13. later open history
14. see exercise progress
15. see dashboard training analytics

If this flow is fast and pleasant, the project has achieved its first major milestone.

---

## 30. Immediate Next Task for Codex

Start with Phase 1 and Phase 2 only:

1. scaffold the Next.js + TypeScript + Tailwind project
2. add Supabase dependencies
3. configure environment variables
4. create server/browser Supabase clients
5. implement session-aware auth
6. create `/login`
7. protect `/dashboard`
8. add logout
9. confirm the existing Supabase user can log in successfully

Do not build the full dashboard yet.

Once authentication is working end-to-end, proceed to the workout workflow.
