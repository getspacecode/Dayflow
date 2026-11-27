# 📱 Life Organizer — Plan

> **The calm daily organizer.** Open once in the morning, know exactly what today looks like.

One app for everything — tasks, events, reminders, habits, notes, goals — in one calm daily flow.

---

## 🎯 VISION

- **Pitch:** The calm daily organizer
- **Loop:** Open → See Today → Do something → Feel on track → Return tomorrow
- **Different:** Unified items · Great Today view · Offline-first · 5-second quick capture · Private (no ads)

---

## 🧠 MENTAL MODEL

**Items:** task, event, reminder, habit, note, goal — all one entity with a `type`.
**Views:** Today, Calendar, List, Search, Project/Area — different lenses on the same items.

One query powers Today. Calendar shows everything together. Adding feature #8 doesn't break anything.

---

## 📂 SCREENS

- **Root:** `_layout.tsx`, `+not-found.tsx`
- **(auth) group:** `_layout.tsx`, `login.tsx`, `register.tsx`, `forgot-password.tsx`, `verify-email.tsx`
- **(tabs) group:** `_layout.tsx` (5 tabs max), `index.tsx` (TODAY home), `tasks/` (index.tsx + [id].tsx), `events/` (index.tsx + [id].tsx), `calendar.tsx`, `profile/` (index.tsx + settings.tsx)
- **Reminders:** `reminders/` (index.tsx + [id].tsx)
- **Habits (Tier 2):** `habits/` (index.tsx + [id].tsx)
- **Notes (Tier 2):** `notes/` (index.tsx + [id].tsx)
- **Projects:** `projects/` (index.tsx + [id].tsx)
- **Areas:** `areas/` (index.tsx + [id].tsx)
- **Goals (Tier 3):** `goals/` (index.tsx + [id].tsx)
- **Modal group:** `_layout.tsx` (presentation: 'modal'), `quick-capture.tsx`, `add-task.tsx`, `add-event.tsx`, `add-reminder.tsx`, `add-habit.tsx`, `add-note.tsx`, `search.tsx`, `filters.tsx`
- **Notifications:** `notifications.tsx` (presentation: 'modal')

**Tabs:** Today · Tasks · Events · Calendar · Profile
Everything else: FAB, pushed route, or profile shortcut.

---

## 📋 SCREENS IN SHORT

- **Today:** overdue → events today → tasks due → habits → "next up" card + FAB
- **Tasks:** search + filter chips + grouped list, swipe to complete/snooze/delete
- **Task detail:** title, notes, date, priority, tags, project, reminders, recurrence
- **Events:** upcoming grouped by day
- **Event detail:** time, location, notes, attendees, reminders
- **Calendar:** week/month toggle, dots per day, tap → day sheet, filter by type
- **Reminders:** grouped by time (Today/Tomorrow/Week/Later), swipe to snooze/done
- **Profile:** avatar, stats, shortcuts to Projects/Areas/Tags/Habits/Notes/Goals, settings
- **Settings:** theme, accent, notifications, timezone, calendar sync, export, delete account
- **Quick capture:** one text field with auto-parse (#tag, @project, !priority, dates), type selector, save + undo toast
- **Search:** search bar + filter chips + recent searches

---

## 🗄️ DATA MODEL

**One `items` collection.** Every type shares the same base.

**Common fields:**
id · userId · workspaceId (nullable) · type · title · notes · startAt · endAt · dueAt · allDay · timezone · recurrence (RRule) · remindAt[] · remindOffsets[] · location · status (todo/in_progress/done/cancelled) · priority (0–3) · tags[] · projectId · areaId · parentId · meta (type-specific) · createdAt · updatedAt · completedAt · schemaVersion

**Type-specific `meta`:**

- habit: frequency, targetDays, streak, lastCheckIn
- event: calendarId, attendees, videoLink
- goal: target, current, deadline
- note: markdown, folderId

**Related:** projects, areas, tags, notifications, devices, settings

---

## 🔥 FIREBASE

**Collections under each user:** `items/{itemId}`, `projects/{id}`, `areas/{id}`, `tags/{id}`, `notifications/{id}`, `devices/{deviceId}`, `settings/main`

**Indexes:** userId+status+dueAt · userId+type+startAt · userId+tags+dueAt · userId+projectId+status · userId+updatedAt

**Rules:** every collection = `request.auth.uid == userId`. Test with rules-unit-testing.

**Cloud Functions:** onItemCreate (schedule push) · onItemUpdate (reschedule) · scheduledReminder (cron) · onUserDelete (cleanup) · onExport

---

## 🧩 STATE

- **TanStack Query** — server state (Firestore reads, caching, optimistic updates)
- **Zustand** — UI state (filters, sheets, view mode)
- No Firestore listeners in screens — centralize in hooks: `useTodayItems()`, `useItemsByRange()`, `useItem()`

---

## 🎨 DESIGN

### Colors

**Light:** bg `#FAFAFA` · surface `#FFFFFF` · border `#E5E7EB` · text `#111827` / `#6B7280` · accent `#6366F1` · success `#10B981` · warning `#F59E0B` · danger `#EF4444`

**Dark:** bg `#0F0F12` · surface `#1A1A1F` · border `#2A2A33` · text `#F9FAFB` / `#9CA3AF` · accent `#818CF8` · success `#34D399` · warning `#FBBF24` · danger `#F87171`

**Priority:** P0 `#EF4444` · P1 `#F59E0B` · P2 `#3B82F6` · P3 `#9CA3AF`

**Type:** task `#6366F1` · event `#10B981` · reminder `#F59E0B` · habit `#EC4899` · note `#06B6D4` · goal `#8B5CF6`

**Project palette:** `#6366F1` `#EC4899` `#10B981` `#F59E0B` `#EF4444` `#06B6D4` `#8B5CF6` `#84CC16`

### Typography

Inter (or system). Display 32/bold · H1 24/semibold · H2 20/semibold · Body 16/regular · Caption 13 · Micro 11. Line height 1.4×.

### Spacing (4-point grid)

4 · 8 · 12 · 16 · 24 · 32 · 48. Screen padding 16. Card padding 16. Section gap 24.

### Radius

Chips 8 · Cards/buttons 12 · Sheets 16 · Pills 999.

### Shadows

Card light: `0 1 3 rgba(0,0,0,0.06)` · Dark: none (use border) · FAB: `0 4 12 rgba(99,102,241,0.3)`

### Icons & Motion

Lucide icons, stroke 1.75, sizes 20/24/28. Transitions 200ms ease-out. Haptics on complete/delete/drag/checkbox.

### Components

- **Button primary:** accent bg, white, radius 12, h48
- **Card:** surface bg, radius 12, padding 16, subtle shadow
- **Chip:** h28, radius 8, padding-h 10; selected = accent
- **Input:** h48, radius 12, focus = 2px accent border
- **Checkbox:** 24 circle, checked = accent fill + white check, bounce animation
- **FAB:** 56, accent, glow shadow, bottom-right 24
- **Sheet:** handle bar top, radius 24 top, black 40% backdrop
- **Empty state:** line-art illustration + heading + CTA
- **Toast:** bottom, dark surface, undo text in accent, 4s auto-dismiss

---

## 🛠️ STACK

Expo (SDK 51+) + expo-dev-client · Expo Router · TanStack Query · Zustand · Firebase (Auth, Firestore, Storage, Functions, FCM) · expo-notifications · @gorhom/bottom-sheet · date-fns + date-fns-tz · rrule · react-hook-form + zod · NativeWind · react-native-calendars · expo-local-authentication · expo-haptics · PostHog · Sentry · EAS Build

⚠️ Expo Go won't work with Firebase (persistence, push, offline). Use expo-dev-client from day 1.

---

## 🚧 PHASES

**1 — Spine (w1–3):** Auth · unified schema + rules + indexes · quick-add sheet · Today (tasks) · tasks CRUD · Query hooks

**2 — Calendar (w4–6):** Events CRUD · week/month view · Today shows events · reminders + local notifications

**3 — Life layer (w7–9):** Habits · Projects + Areas · Tags · Search · Recurring · Cloud Functions

**4 — Polish (w10–12):** Widgets · calendar sync (read-only) · full settings · onboarding · analytics + Sentry · store submission

**Post-launch:** notes, goals, focus mode, voice add, time blocking, sharing, AI.

---

## ⚠️ TRAPS

1. Building all types before nailing Today
2. Skipping the unified schema "to move fast"
3. No Cloud Functions until too late
4. Expo Go dependency (need dev build)
5. Over-designed navigation (5 tabs max)
6. No analytics / no error tracking
7. Untested Firestore rules (data leak)
8. Ignoring timezones (DST breaks recurring)
9. No schema versioning (old items break)
10. Confirm dialogs (use undo toasts)
11. Monetizing before retention

---

## 📊 METRICS

D1/D7/D30 retention · items created/week · Today opens/day (>1) · quick-add → save · notification tap rate · time to first item (<30s) · crash-free sessions (>99.5%)

Ignore installs. Obsess over returns.

---

## 💰 MONETIZATION

**Free:** unlimited items · 1 calendar sync · basic reminders
**Pro ($3–5/mo):** widgets · AI · unlimited calendar sync · collaboration · advanced filters · export formats
**Never:** ads · selling data · paywalling your own export

---

## ✅ NORTH STAR

If it doesn't improve the Today view, make quick capture faster, or make returning tomorrow more likely — it waits.

Build the spine. Ship it. Watch 20 users. Fix the Today loop. Then add features.
