# Dashboard rework — Variation 1

## Goal

Build the approved, today-first dashboard mockup as a working page. The dashboard should connect a person's Plan, goals and steps, and daily reflection without turning into a collection of unrelated metrics. Use Recharts for the weekly completion chart, goal progress bars, and the saved reflection curve preview.

The visual reference is `../../../generated_images/exec-1b2c0a96-86d6-4dae-b796-6a708e26777b.png`. Its names, dates, numbers, and sample activities are illustrative. Render only the signed-in user's real data. Preserve the existing light/dark tokens, Inter typography, sidebar, breadcrumb, and shared button/card patterns.

This plan changes the frontend. The current Plan and reflection endpoints provide the needed data; no database migration is required.

## Why the current dashboard changes

- `src/app/(workspace)/dashboard/page.tsx` currently waits for every goal's step query before showing *any* dashboard content. Plan and reflection are absent, and an account without goals sees an almost empty dashboard.
- `deadline-rhythm.tsx` calls a chart **This week**, but calculates today plus six days and plots due step counts. It is a rolling deadline chart, not a Monday–Sunday Plan score. Replace it with the new weekly completion chart. Do not relabel its due counts as completion.
- `project-progress-chart.tsx` renders twelve CSS blocks per goal. Replace this with the new goal progress component and Recharts bars.
- The page is capped at `max-w-6xl`. Use the broader layout in the mockup, with responsive widths and clear hierarchy.

## Page layout and ownership

Keep `src/app/(workspace)/dashboard/page.tsx` as the readable composition layer. It calls the actual sections directly; it should not render one opaque `DashboardContent` component. Move query coordination and calculations into a dashboard hook and pure data helpers. Section components receive prepared props and own their presentation, empty state, and localized error/retry state.

```tsx
<DashboardHeader date={today} />
<DashboardKpis ... />
<div className="dashboard-primary-grid">
  <TodayPlan ... />
  <WeeklyCompletionChart ... />
</div>
<div className="dashboard-secondary-grid">
  <GoalProgressChart ... />
  <ComingDue ... />
  <ReflectionPreview ... />
</div>
```

The real JSX should use the app's Tailwind grid utilities rather than a new global layout class. A practical desktop split is approximately 7/5 for the primary row and 5/4/3 for the secondary row. At narrower widths, stack sections in reading order: Today’s plan, This week, Goals in motion, Coming due, How was your day? Do not force a fixed minimum width or horizontal page scroll. Widen the content container to `max-w-7xl` (or the largest width that still fits comfortably inside the existing sidebar inset).

Suggested route-owned files:

| File | Responsibility |
| --- | --- |
| `dashboard/page.tsx` | Call the hooks, derive the view model, and compose all six visible sections. Keep only lightweight layout and query wiring here. |
| `dashboard/_components/dashboard-header.tsx` | Title, local date, and a short factual context line. |
| `dashboard/_components/dashboard-kpis.tsx` | Four compact metrics: Planned today, Completed of elapsed, Open steps, Due soon. Refactor the existing component. |
| `dashboard/_components/today-plan.tsx` | Time rail, current-time marker, up to four relevant activities, review state, and View plan link. |
| `dashboard/_components/weekly-completion-chart.tsx` | Recharts Monday–Sunday completion graph, score, legend, tooltip, and accessible summary. Replaces `deadline-rhythm.tsx`. |
| `dashboard/_components/goal-progress-chart.tsx` | Recharts horizontal goal progress bars, real counts, goal links, and All goals link. Replaces `project-progress-chart.tsx`. |
| `dashboard/_components/coming-due.tsx` | Due/overdue step rows, links, optional working completion action, and empty state. Consolidate the useful parts of `dashboard-task-list.tsx`. |
| `dashboard/_components/reflection-preview.tsx` | Today's word, an editable one-word draft, saved curve preview, and link to the reflection page. |
| `dashboard/_components/dashboard-skeleton.tsx` | Skeletons that match each new section, used locally rather than as a single page-wide gate. |
| `dashboard/_lib/dashboard-view-model.ts` | Pure date, scoring, sorting, and chart-row functions with typed inputs/outputs. No React hooks. |
| `src/features/dashboard/data.ts` | Hook coordinating existing goal, step, Plan, and reflection queries; exposes independent loading and error states. Do not add a second API layer that duplicates existing endpoints. |

Keep route-owned components substantial and focused. Extract small chart tooltip/row helpers inside their parent component file unless they need reuse elsewhere. Remove the obsolete dashboard components after the replacement is connected.

## Existing data and query flow

1. Get the signed-in user from `useCurrentUser()` and run `useLegacyDailyExperienceImport(userId)` before enabling the new Plan/reflection queries. That keeps imported browser data visible. A failed import affects the Plan/reflection areas and offers a retry; it does not hide goal data.
2. Get goals from `useProjects()`. `ProjectSummary` already has `taskCount` and `incompleteTaskCount`, sufficient for Open steps and goal progress.
3. Get step summaries for the goals with the existing `taskKeys.byProject(id)` / `tasksApi.getProjectSummaries` pattern. Only Coming due and Due soon depend on these results. Goal progress, Plan, and reflection render independently. If one step query fails, show a localized retry for the deadline area instead of silently presenting incomplete totals as complete.
4. Get today's Plan activities with `usePlanActivities(todayKey, todayKey, ready)`. Preserve the schedule's `startMinute`, `endMinute`, `review`, optional goal/step link, and notes. Do not infer activity completion from a linked step's status.
5. Get the current Monday–Sunday summary with `usePlanSummary(weekStartKey, browserTimeZone, ready)`. Use `startOfWeek`, `localDateKey`, and the time-zone helpers already in `src/lib/date-time.ts`. The backend requires a Monday `weekStart`.
6. Get today's reflection through `useDailyReflection(todayKey, ready)`. A null response means the user has not saved one.
7. Refresh the local clock at least once per minute while the page is open, refetch the Plan summary as activities become eligible, and update the date/query keys at local midnight. A focus refresh is useful after the user returns to the app. Plan/task/reflection mutations should continue using their existing React Query invalidation or cache updates.

`src/features/plan/types.ts` and `backend/app/services/plan_service.py` define the completion semantics. Past days have `eligible = total`; today counts only activities whose end time has passed; future days have `eligible = 0`. The backend's `week` aggregate currently counts **final past days only**. For this dashboard's *week so far*, derive the headline from `summary.days`:

```ts
eligibleSoFar = sum(days.map(day => day.eligible));
doneSoFar = sum(days.map(day => day.done));
score = eligibleSoFar > 0 ? Math.round(doneSoFar / eligibleSoFar * 100) : null;
```

This includes today's elapsed activities, matching the chart and the top Completed metric. Do not use `summary.week.percentage` for this particular headline unless the API semantics are deliberately changed across the product. No activities eligible yet means a neutral “Your week is ahead of you”, not 0%.

## Section behavior

### Header and compact metrics

- Header: “A clearer view of today” and the user's local weekday/date. Avoid motivational copy based on guessed performance.
- Planned today = `todaySummary.total` (or today's fetched activity count while the summary is loading).
- Completed = `todaySummary.done` of `todaySummary.eligible` elapsed. If zero are eligible, show “Nothing elapsed yet” rather than `0 of 0`.
- Open steps = sum of `incompleteTaskCount` across goal summaries. Show zero correctly even when no goals exist.
- Due soon = number of open steps with due dates from today through six days from today, inclusive. Overdue steps are separate; show their count as an attention note in Coming due.
- Each metric has a targeted skeleton or unavailable state while its own source is pending or failed. Do not block the other metrics.

### Today's plan

- Render today's activities in time order. Show a narrow vertical time rail and a marker for the current local time where it falls within the shown range. Use the minute clock to update it.
- Prefer a compact window of the current/next activities plus recent completed ones, at most four rows. A View plan link opens `/plan`; do not pretend the preview is the full schedule.
- Done rows use the existing muted green treatment and check icon from Plan. Planned, elapsed unreviewed, and marked not done remain visually distinct. Display optional linked goal/step names only when a link exists.
- Rows link to the appropriate Plan day or linked step as the design allows. The destination is today's `/plan` for unlinked activities. Avoid duplicate or fake completion controls in the preview; reviewing happens on Plan.
- Empty state: invite the user to plan today with a clear Add activity or View plan action. A saved reflection and goals remain visible even if Plan is empty.

### This week — Recharts

- Use `BarChart`, stacked `Bar`s, `XAxis`, `YAxis` with 0–100% domain, a restrained `CartesianGrid`, `Tooltip`, and `ResponsiveContainer`. Give its parent a definite height so it resizes reliably. Keep the chart in a client component. Official references: [BarChart](https://recharts.github.io/en-US/api/BarChart/), [Tooltip](https://recharts.github.io/en-US/api/Tooltip/), [ResponsiveContainer](https://recharts.github.io/en-US/api/ResponsiveContainer/).
- Data rows are the seven `PlanDaySummary` records, Monday through Sunday. For a day with `eligible > 0`, chart `done / eligible * 100` in amber and the remainder of eligible activity in pale cream. The tooltip shows the raw `done`, `eligible`, `total`, and the full date; the axis gives a percentage scale.
- For a future day, or today before any activity has ended, `eligible = 0` and `total > 0`: show a separate pale *planned* indicator, with an em dash for completion. It is not a 0% completion bar. A day with no activities gets an honest empty slot.
- Highlight today with a subtle axis treatment. Use theme tokens for bars, labels, grid, and tooltip in light and Cocoa Slate dark mode. The legend says Completed, Remaining eligible, Planned future. No hard-coded sample percentages.
- Show “Week so far · X of Y elapsed activities · Z%” from the derived score. The chart and headline always use the same denominator. Never count a future activity as missed.
- Include a short screen-reader summary of daily counts alongside the visual chart. Hover tooltips add detail; they are not the only way to read the data. Respect reduced-motion settings for chart animation.

### Goals in motion — Recharts

- Select a small, stable set of active goals, up to three in the compact dashboard; sort by outstanding steps (then name) so ongoing work stays visible. Give goals with no steps a sensible “No steps yet” state; do not divide by zero.
- For each goal, `completed = taskCount - incompleteTaskCount` and `percentage = taskCount ? completed / taskCount * 100 : null`. Use a horizontal Recharts bar chart for completion, theme colors/goal color, and a tooltip with the exact count. Keep the name and count as visible text and make the goal name a link to `/projects/[id]`; the chart is not the only navigation target.
- “All goals” opens `/projects`. If there are more than the displayed goals, state that this is a preview.

### Coming due

- Show the next four open steps, sorted by due date then due time, with overdue steps first and a clear overdue label. Keep `Today`, `Tomorrow`, or a short date readable. Each row links to `/tasks/[taskId]`.
- The mockup shows checkboxes. If those appear in the implementation, they must be functional: call the existing `useUpdateTask` mutation with `completed: true`, disable the row while saving, show a localized error on failure, and allow the existing query invalidation to refresh counts and the list. Otherwise render a neutral status icon instead of a fake checkbox.
- With no due steps, show a calm empty state; with a step query failure, show Retry and do not show a misleading zero due count.

### How was your day?

- If today's reflection exists, show its saved one-word entry and a compact preview of its saved curve. Map normalized curve points to a small Recharts `LineChart` with the vertical scale inverted so the same high/low direction is preserved. Keep the paragraph and person field private to the reflection page preview flow; do not dump journal text into the dashboard.
- If there is no saved word, show a one-word field and an explicit Save action. Use `useSaveDailyReflection` with `expectedRevision` and preserve the existing paragraph, person, curve, and markers when updating an existing record. Handle a revision conflict by keeping the draft and offering a reload or a link to the full page. Keep the 48-character field limit. Do not autosave partial text silently.
- If no curve is saved, show a clear invitation to draw it on `/how-was-your-day`, rather than a pretend data curve. The full page remains the place to edit markers and the journal. The dashboard card links there.

## Loading, error, and responsive states

- Replace the existing all-or-nothing `DashboardSkeleton` with shapes matching the metric strip, timeline, chart, goal bars, due rows, and reflection preview. Keep the sections mounted and load them independently. Errors in Plan, reflection, or one goal's steps should not blank unrelated sections.
- If the user has no goals, still render today's Plan, weekly completion, and reflection. If they have no Plan entries, still render goals and due steps. Avoid a global “Nothing on the board yet” branch.
- On narrow screens, charts get a fixed minimum vertical height but no horizontal page overflow. Tooltip content must fit the viewport; a visible textual summary remains available.
- Use the existing theme tokens, card border radius and spacing, shared `Button` and `Skeleton`, and the same heading font. The primary chart may have the strongest visual weight, but Today's plan leads the reading order as in Variation 1.
- Do not use fake progress, prefilled reflection text, or placeholder goals after data has resolved. Loading states can use shapes without sample labels.

## Implementation order

1. Install `recharts` in the frontend and update the lockfile. Build the pure dashboard view-model helpers and typed chart rows first.
2. Add the dashboard data hook using the existing feature APIs and cache keys. Keep separate query states, legacy import readiness, the minute clock, and local date rollover.
3. Build the top metrics and Today's plan, then the Recharts weekly chart with exact eligibility semantics.
4. Build the goal progress chart, due list, and reflection preview with working actions. Remove the old deadline blocks and progress display when their replacements are connected.
5. Compose the components visibly in `dashboard/page.tsx`, widen the layout, and replace the skeletons. Keep the page easy to scan from top to bottom.
6. Verify actual data and edge states: no goals, no Plan, future-only Plan, today partly elapsed, completed/not-done reviews, all days empty, no reflection, saved word/curve, many goals, overdue steps, partial query failures, midnight rollover, light/dark themes, and narrow/large desktop widths. Confirm the displayed weekly percentage matches raw daily counts and never treats future activities as missed.

## Completion criteria

- Variation 1's hierarchy and visual language are recognizable in the working dashboard.
- `page.tsx` directly calls the named section components; data mapping and charts live outside the page.
- “This week” is Monday–Sunday Plan completion, with today included only to the extent its activities have elapsed. Deadlines have their own Coming due section.
- The chart, KPIs, and preview use live account data, Recharts renders the data graphs, and each section has its own loading, empty, and error behavior.
- All visible actions navigate or save as labeled; the dashboard updates after existing mutations without a hard page refresh.
