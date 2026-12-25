# Remaining Work

## Implemented but not yet verified end-to-end

- **Quick capture** — Implemented in `(modals)/quick-capture` with task/event/reminder/habit/note parsing, project/tag/date chips, event timeline, create + undo toasts, and type-aware token stripping. Visual/token QA and parser tests are done; still verify save/undo, tag creation, and invalid inputs on device.
- **Delete account** — Implemented in Settings and `(modals)/delete-account`, backed by password-checked `deleteAccount` mutation with token/data deletion and best-effort S3 cleanup. Needs end-to-end testing once Neon/S3 is configured.
- **Password reset web page** — Added the missing `POST /api/reset-password` endpoint used by the reset email page. Test with real mail delivery.
- **Settings cleanup** — Timezone, calendar sync, and export-my-data rows were intentionally removed.
- **Error handling audit** — Client query failures now show retry/error states or fatal error UI, mutation failures show toasts/inline errors, and remaining `console.error` calls were removed. Needs device QA for network-failure paths.

## Verification and integration

- **S3 profile photo upload** — Implemented in `UpdateProfile` and the edit-profile screen, but not yet tested end-to-end. Switch from the local database to Neon/S3 configuration and verify upload, URL rendering, replacement, and failure handling.
- **New feature QA** — Run emulator/device QA for quick capture, delete account, global search and filters, notification generation/read/delete flows, tag CRUD, task edit/rescheduling, project edit, habit/event/reminder/goal edit, finance CRUD, and profile name/email/photo updates.
- **Backend runtime testing** — Lighthouse schema validation passes and the notifications table migration was applied locally, but GraphQL queries/mutations for the new features have not been exercised against a running API.
- **Automated coverage** — Client has parser tests; server has health and reset-password validation tests. Add tests for notification generation/scoping, profile update/S3 upload, account deletion, tag/project/task mutations, and global search/filter behavior.
- **Release build** — EAS identifiers/build profiles are configured, but no signed production build has been run yet. Provide a production HTTPS `EXPO_PUBLIC_API_URL` and deploy the server with real PostgreSQL/S3/mail settings.

## Notifications

- Server-side persistent notifications currently power the in-app inbox only. Push delivery for server notifications is not implemented; task reminders remain local device notifications.
- Verify notification hooks for all desired entity actions and add any additional triggers if product requirements expand beyond current task, event, reminder, habit, and goal hooks.

## Cleanup

- Local `client/node_modules`, `client/.env`, `.expo`, `db/data`, and `db/dumps` were untracked in the git index and ignored going forward; commit the index cleanup when ready.
