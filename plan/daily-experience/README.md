# Daylight Plan and Daily Reflection: full-stack implementation plan

This is the single implementation brief for the existing /plan and /how-was-your-day pages. Luna should implement the backend and refactor the frontend in the current branches, preserving the approved UI and user-entered browser data. This is a plan, not an implementation. All paths below are relative to the Daylight workspace root.

## Current state and non-negotiable structure

- Frontend routes already exist under frontend/src/app/(workspace)/plan and frontend/src/app/(workspace)/how-was-your-day. They currently use frontend/src/features/daily-experience/local-store.ts and one large plan-screen.tsx or reflection-screen.tsx for orchestration. The browser storage key is daylight:daily:v1:<user-id>.
- The app is Next.js App Router with React Query. frontend/AGENTS.md and frontend/ARCHITECTURE.md place a screen's state/composition in its route page.tsx, small screen-owned UI in adjacent _components, network contracts in features/<feature>/{types,api,data}.ts, and transport/CSRF in lib/api-client.ts. /projects/page.tsx and /account/page.tsx show this pattern. Follow it strictly here: do not keep an additional screen component that simply wraps each page, and do not put network calls in a UI component.
- The backend is FastAPI + SQLAlchemy + Alembic. Its pattern is app/models/<entity>.py, app/schemas/<feature>.py using APIModel for camelCase JSON, app/services/<feature>_service.py for queries/validation, app/api/<feature>.py for thin routers, model exports in app/models/__init__.py, and router registration in app/main.py. A request gets the owner from get_current_user; all writes also depend on require_csrf.
- Current migration chain ends at 7e12c4a8f1d0 (verify the head again before generating a revision). PostgreSQL is the default in backend/app/database.py; test fixtures in backend/tests/conftest.py use SQLite with foreign keys enabled.
- UI language is Goals/Steps. The existing database, URLs, and query contracts still use projects/tasks, projectId/taskId. Keep those internal identifiers. Do not change existing task completion or Kanban stages when a Plan activity is reviewed.
- Keep the one-column expandable hour layout, optional Link to Step switch, Add note reveal, green Done row, collapsed View other days control, and two-column reflection page with one word, paragraph, person, SVG curve, Flare and Shadow. No reminders, recurring plans, or assistant/MCP exposure of journal contents in this phase.

## Persistence contract and decisions

### Plan activities

Create a plan_activities table, one row per activity:

| Column | Type / constraint | Purpose |
| --- | --- | --- |
| id | UUID string primary key | Server-generated for ordinary creates; imported local UUID reused for idempotency |
| owner_id | UUID string, not null, FK users.id ON DELETE CASCADE, indexed | Ownership is always from session |
| plan_date | Date, not null | Local calendar day selected in UI; never derive it from UTC timestamp |
| title | String(90), not null | Trimmed, nonblank |
| start_minute | Integer, not null | Minute since local midnight, 0 through 1438 |
| end_minute | Integer, not null | 1 through 1439; must exceed start_minute |
| time_zone | String(64), not null | IANA zone captured by browser for this scheduled activity |
| note | Text, not null, default empty string | Optional activity note |
| task_id | UUID string, nullable, FK tasks.id ON DELETE SET NULL, indexed | Optional linked Step; project ID is derived from the current task |
| review | String(20), not null, default unreviewed | unreviewed, done, not-done |
| revision | Integer, not null, default 1 | Reject stale edits and review changes with HTTP 409 |
| created_at, updated_at | timezone-aware DateTime, not null | Audit and ordering |

Use CHECK constraints for start/end bounds and their ordering, a CHECK for review, and an (owner_id, plan_date, start_minute, id) lookup index. **Do not add a unique constraint on owner/date/hour**: multiple entries, including overlapping entries, are intentional. Keep task_id only in the table to avoid an inconsistent project_id; read the Goal from the linked Task's current project. Eager-load Task and Project in day/week reads so resolving labels does not create a query per activity. When a Step is deleted, task_id becomes null; keep the activity and its own title/note/review. A transferred Step automatically resolves to its new Goal. Review changes affect only plan_activities.review.

The public PlanActivity read object includes id, date, title, startMinute, endMinute, timeZone, note, review, revision, createdAt, updatedAt, and link. link is null or {projectId, taskId, goalName, stepTitle}; goalName/stepTitle are read-only display fields. Create and update accept link as null or {projectId, taskId}. Check that the Step exists, belongs to the authenticated user through its Goal, and currently belongs to the supplied projectId. Return 422 for an invalid or mismatched link. On PATCH, omitted link means unchanged; explicit null unlinks. Do not accept ownerId, review, names, or IDs in general create/update bodies.

Use Python zoneinfo.ZoneInfo to validate timeZone. Frontend sends Intl.DateTimeFormat().resolvedOptions().timeZone on create and when intentionally changing an activity's zone; retain the stored zone on ordinary edits. The server decides if a review is allowed by comparing the stored plan_date + end_minute against datetime.now(ZoneInfo(activity.time_zone)). On an earlier date it is eligible, on the same date only after its end, and on a future date it is not. If editing moves a reviewed activity's end into the future, reset it to unreviewed and return that state. The frontend mirrors this timing only to enable/disable controls; the backend enforces it.

### Daily reflections

Create a daily_reflections table, one row per authenticated user and date:

| Column | Type / constraint | Purpose |
| --- | --- | --- |
| id | UUID string primary key | Server-generated |
| owner_id | UUID string, not null, FK users.id ON DELETE CASCADE | Owner from session |
| reflection_date | Date, not null | User's selected local day |
| word | String(48), not null, default empty | Optional one-word answer |
| paragraph | Text, not null, default empty | Optional free writing, max 4,000 characters |
| person | String(120), not null, default empty | Optional person to remember/thank |
| curve | JSON, not null | Array of normalized {x,y} points |
| markers | JSON, not null | Array of {kind,x,note}; at most one flare and one shadow |
| revision | Integer, not null, default 1 | Protect unsaved journal edits across tabs/devices |
| created_at, updated_at | timezone-aware DateTime, not null | Audit |

Add UNIQUE(owner_id, reflection_date), plus an owner/date lookup index if not supplied by the unique constraint. APIModel schemas validate and trim inputs; a nonempty word must contain no whitespace, paragraph length <= 4,000, and marker note <= 280. Curve has a bounded number of points (for example 512), finite coordinates in [0,1], nondecreasing x order, and no enormous payload. Markers are unique by kind and may exist only with a nonempty curve; x must lie between the first and last curve x. An empty overall reflection must not create a row. Preserve the distinction between an absent reflection and an intentionally empty field. The graph remains native SVG in the frontend.

### Weekly and daily scoring

Persist activity review states; derive percentages when requested. Do not store a second mutable score that can drift from activities. Monday begins the week, using the browser's validated IANA zone for deciding the current local date. A finished day has total = all planned activities on that date, done = those reviewed done, percentage = round(100 * done / total), or null when total is zero. Unreviewed and not-done are both in the denominator but remain distinct in data. Today shows live done / elapsed activities (end time already passed in each activity's stored zone) with null percentage if none elapsed. Future days have null scores. Weekly percentage aggregates done / total from finished dates in that week; today's live result is separate. Return counts and nullable percentages, not a misleading 0% for an empty denominator. Reflection text/curve never contributes to the score.

## Backend file changes

~~~text
backend/app/models/plan_activity.py
backend/app/models/daily_reflection.py
backend/app/models/__init__.py               # export both
backend/app/models/user.py                   # owner relationships / cascade
backend/app/schemas/plan.py                  # create, sparse update, review, read, summary
backend/app/schemas/reflection.py            # full write/read and graph validation
backend/app/schemas/daily_experience_import.py
backend/app/services/plan_service.py         # ownership, linkage, review, aggregate
backend/app/services/reflection_service.py   # one-per-day CRUD, revision check
backend/app/services/daily_experience_import_service.py
backend/app/api/plan.py                      # thin authenticated routes
backend/app/api/reflections.py               # thin authenticated routes
backend/app/api/daily_experience_import.py
backend/app/main.py                          # include routers BEFORE app.mount("/", mcp_app)
backend/migrations/versions/<new_revision>_daily_experience.py
backend/tests/test_plan.py
backend/tests/test_reflections.py
backend/tests/test_daily_experience_import.py
~~~

Use SQLAlchemy 2.0 Mapped/mapped_column, Uuid(as_uuid=False), Date, JSON, DateTime(timezone=True), explicit FK ondelete, and the naming convention via Base.metadata/op.f. Avoid a generic EAV table, a new backend framework layer, or adding scheduling fields to tasks. Register the models in app/models/__init__.py so backend/migrations/env.py sees them. Inspect the generated migration for both PostgreSQL and SQLite compatibility; do not rely on autogenerate alone for CHECK constraints, indexes, and defaults. Write a downgrade in dependency order. Do not mutate the database as part of writing the plan.

### Exact endpoints

| Method and route | Input | Success | Notes |
| --- | --- | --- | --- |
| GET /plan/activities?start=YYYY-MM-DD&end=YYYY-MM-DD | Inclusive dates; max 31 days | 200 PlanActivityRead[] ordered date/start/id | Owner-filtered; frontend requests selected Monday–Sunday week |
| POST /plan/activities | PlanActivityCreate | 201 PlanActivityRead | Date/title/time/timeZone/note/link; review starts unreviewed |
| PATCH /plan/activities/{id} | PlanActivityUpdate with expectedRevision + sparse changes | 200 PlanActivityRead | 404 for foreign/missing ID, 409 on stale revision, 422 validation |
| PATCH /plan/activities/{id}/review | {review: "done" or "not-done", expectedRevision} | 200 PlanActivityRead | Server enforces elapsed time; can correct an earlier review |
| DELETE /plan/activities/{id} | No body | 204 | Owner scoped; frontend removes from cached week |
| GET /plan/summary?weekStart=YYYY-MM-DD&timeZone=IANA | Monday and zone | 200 {days: PlanDaySummary[], week: PlanWeekSummary} | Validate weekStart is Monday; only completed dates in weekly denominator |
| GET /reflections/{date} | Local ISO calendar date | 200 DailyReflectionRead or JSON null | Null means no saved entry, not a prefilled mock |
| PUT /reflections/{date} | Full ReflectionWrite + expectedRevision null/number | 200 DailyReflectionRead | First save expects null; stale/mismatched revision 409 |
| DELETE /reflections/{date}?expected_revision=N | Expected revision | 204 | Clear saved reflection only after explicit empty-save/delete action |
| POST /daily-experience/import | Bounded legacy payload, described below | 200 import report | Auth + CSRF, retry-safe and owner scoped |

Keep APIModel camelCase JSON for body/response, explicit snake_case query names where noted, and FastAPI date parsing. Route functions only inject db/current user/CSRF and call services. Return clear error details. If using revision checks, lock rows or use conditional updates within the transaction; do not rely on a read/compare/write that allows concurrent requests to pass on PostgreSQL. For PUT create, handle the unique(owner_id, reflection_date) race as a 409 rather than 500.

Representative JSON contracts (IDs are examples; the server supplies id and owner):

~~~text
POST /plan/activities
{"date":"2026-11-27","title":"Practice DSA","startMinute":1080,"endMinute":1140,"timeZone":"Asia/Kolkata","note":"","link":{"projectId":"<owned-goal-uuid>","taskId":"<owned-step-uuid>"}}

PATCH /plan/activities/<activity-uuid>/review
{"review":"done","expectedRevision":1}

PUT /reflections/2026-11-27
{"word":"Steady","paragraph":"I worked through a difficult problem.","person":"Maya","curve":[{"x":0,"y":0.5},{"x":0.5,"y":0.2},{"x":1,"y":0.7}],"markers":[{"kind":"flare","x":0.5,"note":"The problem finally clicked"}],"expectedRevision":null}

GET /plan/summary?weekStart=2026-11-23&timeZone=Asia%2FKolkata
{"days":[{"date":"2026-11-23","total":2,"done":1,"eligible":2,"percentage":50,"isFinal":true}],"week":{"done":1,"eligible":2,"percentage":50}}
~~~

The days array in the actual summary response contains all seven dates. On today, eligible means elapsed; on a finished date, eligible equals total; on future dates, eligible is zero and percentage is null. For the week object, eligible is the sum of totals for finished dates only. A 409 response includes a stable conflict detail so the UI can offer a reload without losing the draft.

### Existing browser data: one-time import

Existing users may have real entries under daylight:daily:v1:<user-id>. Do not silently abandon them or overwrite server records. Add a bounded import request carrying version=1, the browser's IANA timeZone, activities with their existing UUID IDs/date/time/link/review, and reflections with their date/word/paragraph/person/curve/markers. Use batches with a documented limit (for example <=100 activities, <=31 reflections, <=512 points per reflection and a server request-size cap). Validate every record and date match; do not trust the user ID in the body.

The import service uses the session owner. For an imported activity ID already owned by that user, skip it; for an ID owned by someone else, reject the batch. For a same-date reflection already on the server, skip it and report it, never overwrite it. Missing/deleted/foreign Step links become null and are counted in the report; do not reject the user's entire activity for a lost link. Preserve valid historical review states; reset a future reviewed state to unreviewed. Make each batch transactional and retry-safe. Respond with imported/skipped counts and link warnings so a retry cannot duplicate entries.

On the frontend, after authentication and before treating the new API as the only source of records, detect local legacy data for that exact user. Offer a clear one-time import state in Plan/Reflection and send batches through the import API; retry safely on failure. Do not set the per-user import-complete marker until every batch succeeds. Keep the old browser key untouched as a recovery copy until the server data is confirmed readable; once import is complete, always render the API response, not the local copy. A new user without local data proceeds directly. Do not force other routes to load the full legacy store.

## Frontend structure and flow

Refactor to match the actual /account and /projects pattern. Their page.tsx files own the screen's state, query orchestration, and composition; route _components contain discrete sections. Keep route/page.tsx as a client page where the existing data hooks are used. Do not introduce a new PlanScreen/ReflectionScreen pass-through component, a shared workspace provider, or a generic UI abstraction for product behavior.

~~~text
frontend/src/app/(workspace)/plan/page.tsx             # Plan state, date selection, progress, query/error/loading, compose sections
frontend/src/app/(workspace)/plan/layout.tsx           # server metadata if the page becomes a client component
frontend/src/app/(workspace)/plan/_components/activity-editor.tsx
frontend/src/app/(workspace)/plan/_components/activity-row.tsx
frontend/src/app/(workspace)/plan/_components/hour-row.tsx
frontend/src/app/(workspace)/how-was-your-day/page.tsx # selected day, saved/draft reflection, mutation orchestration
frontend/src/app/(workspace)/how-was-your-day/layout.tsx # server metadata
frontend/src/app/(workspace)/how-was-your-day/_components/reflection-fields.tsx
frontend/src/app/(workspace)/how-was-your-day/_components/day-curve.tsx
frontend/src/features/plan/types.ts                    # Plan read/write/summary contracts
frontend/src/features/plan/api.ts                      # request() calls
frontend/src/features/plan/data.ts                     # query keys/hooks/invalidation
frontend/src/features/reflections/types.ts             # reflection and curve contracts
frontend/src/features/reflections/api.ts
frontend/src/features/reflections/data.ts
frontend/src/features/daily-experience/types.ts        # legacy import request/report types
frontend/src/features/daily-experience/api.ts          # import endpoint via request()
frontend/src/features/daily-experience/data.ts         # import mutation hook
frontend/src/features/daily-experience/legacy-store.ts # read-only legacy parser and completion marker
frontend/src/lib/date-time.ts                          # shared pure local-date/minute helpers
~~~

Do not split a component just to wrap a few lines; activity-row and hour-row should own actual distinct behavior/markup. Move composition/handlers out of plan-screen.tsx and reflection-screen.tsx into their corresponding page.tsx and remove those wrapper files when replaced. Move the current shared types into the appropriate feature types. Replace the current daily-experience/local-store.ts read/write subscription in both routes with API hooks; keep only a read-only legacy parser in the temporary import adapter. Move shared date helpers to lib/date-time.ts only if both pages use them. Keep installed Shadcn primitives in components/ui untouched. Preserve the existing sidebar entries and breadcrumbs.

The current route page.tsx files export metadata because they are server wrappers. A client page cannot export metadata: move each page's title to its small server layout.tsx (or an existing server layout if appropriate) when moving the screen logic into page.tsx. Do not accidentally drop the browser title.

Plan page:
1. Derive selected date and Monday week from local calendar helpers. Fetch one week of activities plus week summary with separate React Query keys containing weekStart and timeZone; switching to another day in the same week reuses the cached result. Handle loading, error/retry, and empty week/day without displaying old cached data for the wrong week.
2. Keep the seven-day picker collapsed behind View other days, hour times vertically centered, multiple activities per hour, compact planned rows without a whole-row hover, green tick on Done, and an inline editor expanding inside the chosen hour. The centered placement of Add activity is **vertical only**; it remains left aligned within the activity column.
3. Editor owns title/start/end/note/link switch/Goal/Step draft. Use useProjects and useProjectTasks from existing features; selecting a new Goal clears Step. Save is a sparse PATCH for edits (send only changed fields + expectedRevision), POST for new entries, and a separate review mutation for Done/Not done. Do not send Step completion mutations. If backend returns a changed review after a time edit, use the returned state.
4. Keep the draft intact on mutation failures and 409 conflicts; display the server error and allow reload/retry. Revalidate selected week's activity and summary queries after create/update/delete/review. Prefer replacing the single changed item in the week cache when helpful, without a full page reload.
5. Render link names from the PlanActivityRead payload. Existing ActivityBlock's per-entry useProjectTasks can be removed; the editor still uses it to populate Step choices.

Reflection page:
1. Fetch selected date with a key containing the date. Distinguish null server result from an editable empty draft. Keep local draft state in page.tsx; background refetch or other-tab update must not overwrite edits.
2. Preserve the three writing fields and responsive two-column layout. DayCurve owns only pointer/placement UI and emits normalized points/markers. Save sends the complete document and expectedRevision; all-empty draft with a saved row uses DELETE, while a fresh empty draft does nothing. Keep the draft and show an error on network/409 failures.
3. Preserve the graph's High-top/Low-bottom axis, smooth SVG path, Clear line, optional single Flare and Shadow, note hover/click, and whole-reflection Save. Never seed mockup text. Show an accurate saved status from server response; remove Saved on this device wording.
4. Date changes check dirty state before discarding. On a 409 conflict, keep the user's draft visible and offer an explicit reload of the current saved entry; do not silently choose a winner.

Feature modules:
- Use request() from frontend/src/lib/api-client.ts, which already carries credentials and X-CSRF-Token for writes. API functions do transport/encoding, data.ts owns query keys, hooks, and mutation invalidation; pages call hooks, never fetch() directly.
- Handle API errors using ApiError and readable inline messages; match account/projects loading and empty states. Do not add a global data provider, put route orchestration in a new feature UI folder, or continue using useSyncExternalStore/localStorage as primary persistence.
- Keep owner ID out of request bodies. Owner scope is enforced by authenticated backend, not the sidebar or client filtering.

## Sequence for Luna

1. Inspect the latest working tree and migration head. Preserve unrelated local changes and reuse the current goal/step naming. Read backend/app/main.py, model/schema/service/router conventions, frontend/AGENTS.md, frontend/ARCHITECTURE.md, /account/page.tsx, and /projects/page.tsx.
2. Create models and one Alembic migration with constraints, FKs, indexes, and owner relationships. Apply to a local disposable database and inspect the schema; leave existing production data alone.
3. Implement Pydantic schemas, service functions, and thin routes; register routers before the MCP catch-all. Build owner validation and revision handling before wiring UI.
4. Implement Plan and reflection endpoints, score query, and idempotent legacy import with bounded payloads. Add backend tests for authentication, CSRF, ownership, validation, review timing, link deletion/transfer, concurrent revisions, score boundaries, empty reflection, import retry, and another user's data.
5. Create frontend feature types/api/data modules; refactor the two page.tsx files to own state while keeping useful _components. Preserve the approved layout and interactions. Replace normal local storage persistence with server queries/mutations.
6. Add the one-time browser-data import flow. Test it with an existing local Plan/reflection entry, a fresh user, a skipped server conflict, a missing linked Step, and a retry after a partial failure. Only then remove the old primary local-store use.
7. Check both themes and narrower widths, same-hour activities, week/date navigation, graph marker persistence, draft retention after network failure, server-refetched data after reload or another device, and corrected daily/weekly scores. Run the project's relevant backend and frontend checks.

## Acceptance criteria

- A signed-in user can create/edit/delete multiple activities for one hour and optionally link a Step without altering the Step's own completion. Future activities cannot be reviewed early through either the UI or API.
- Reviewing an elapsed activity turns it green with a tick. Switching weeks and devices shows server data, and the daily/weekly scores reproduce the persisted review states.
- A reflection can contain any nonempty subset of one word, paragraph, person, and graph. It round-trips the curve and Flare/Shadow notes after reload. Empty unsaved reflections create no row.
- User A cannot read or change User B's activities/reflections by guessing IDs or dates. Mutations require CSRF. Stale edits return 409 and retain the unsaved frontend draft.
- Existing browser data can be imported once without duplication or overwriting existing server records. No normal Plan/reflection screen reads the browser store after migration.
- Frontend screen state and composition live in route page.tsx like account/projects. Backend concerns are divided into models, schemas, services, routers, and an Alembic revision like existing features.
