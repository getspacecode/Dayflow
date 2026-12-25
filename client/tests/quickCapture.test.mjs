import test from "node:test";
import assert from "node:assert/strict";

import {
  formatCaptureDateChip,
  formatCaptureLanding,
  formatDateKey,
  formatTimeKey,
  parseQuickCapture,
} from "../src/utils/quickCapture.ts";

const now = new Date(2026, 11, 25, 10, 30);
const projects = [
  { id: "p1", title: "Client", color: "#6366F1", areaId: null },
];

test("parses a task with token stripping", () => {
  const parsed = parseQuickCapture(
    "Call Marko tomorrow 15:00 #work @Client !1",
    projects,
    now,
  );

  assert.equal(parsed.title, "Call Marko");
  assert.equal(parsed.priority, 1);
  assert.deepEqual(parsed.tagNames, ["work"]);
  assert.equal(parsed.project?.id, "p1");
  assert.equal(parsed.explicitDate, true);
  assert.equal(parsed.explicitTime, true);
  assert.equal(formatDateKey(parsed.date), "2026-12-26");
  assert.equal(formatTimeKey(parsed.date), "15:00");
});

test("keeps unsupported task tokens for events and reminders", () => {
  const parsed = parseQuickCapture(
    "Dentist next friday 9am #work !1 @Client",
    projects,
    now,
    { priority: false, tags: false },
  );

  assert.equal(parsed.title, "Dentist #work !1");
  assert.equal(parsed.project?.id, "p1");
  assert.equal(parsed.priority, 2);
  assert.deepEqual(parsed.tagNames, []);
  assert.equal(formatDateKey(parsed.date), "2027-01-01");
  assert.equal(formatTimeKey(parsed.date), "09:00");
});

test("keeps all text for habits and notes", () => {
  const parsed = parseQuickCapture(
    "Read tomorrow 15:00 #work @Client !1",
    projects,
    now,
    { priority: false, tags: false, project: false, date: false, time: false },
  );

  assert.equal(parsed.title, "Read tomorrow 15:00 #work @Client !1");
  assert.equal(parsed.date, null);
});

test("formats capture labels", () => {
  const today = new Date(2026, 11, 25, 15, 0);
  const tomorrow = new Date(2026, 11, 26, 15, 0);

  assert.equal(formatCaptureDateChip(today, now), "Today 15:00");
  assert.equal(formatCaptureDateChip(tomorrow, now), "Sat 15:00");
  assert.equal(formatCaptureLanding(today, "task", now), "Lands today, 15:00");
  assert.equal(
    formatCaptureLanding(tomorrow, "task", now),
    "Lands tomorrow, Saturday 26",
  );
  assert.equal(formatCaptureLanding(today, "habit", now), "Repeats every day");
  assert.equal(formatCaptureLanding(today, "note", now), "Saved to notes");
});
