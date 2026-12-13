# Dayflow Project Instructions

## Main Objective

Work efficiently. Prioritize correct, minimal, maintainable implementations over excessive exploration, planning, explanations, and unnecessary refactoring.

Your goal is to finish the requested task with the fewest reasonable tool calls and the smallest necessary context.

## 1. Before Starting

- Read this file once per session.
- Identify the exact feature, bug, or files involved.
- Inspect only the relevant files and their immediate dependencies.
- Check existing implementations before creating new ones.
- Reuse existing components, hooks, utilities, API patterns, and conventions.
- Do not scan the entire repository unless the task genuinely requires it.
- Do not repeatedly read files that have already been inspected.

## 2. Token and Tool Efficiency

- Keep responses and progress updates concise.
- Avoid lengthy explanations of obvious implementation details.
- Do not generate large plans for simple tasks.
- Do not use subagents unless explicitly requested or genuinely necessary.
- Avoid unnecessary web searches and documentation lookups.
- Prefer targeted searches such as grep over listing or reading entire directories.
- Do not repeatedly run commands that have already succeeded.
- Do not dump entire files into context when a relevant section is sufficient.
- Avoid unnecessary screenshots, summaries, and repeated inspections.
- Never repeatedly retry the same failed command without changing the approach.

## 3. Implementation Rules

- Make the smallest change that correctly solves the task.
- Preserve existing architecture and coding conventions.
- Avoid unrelated refactoring.
- Do not rewrite entire files when a small edit is sufficient.
- Do not introduce new dependencies unless necessary.
- Do not create abstractions for one-time operations without a good reason.
- Avoid unnecessary comments and documentation.
- Do not modify unrelated files.
- Do not change working functionality just to make the implementation look cleaner.

## 4. Debugging

- Read the actual error before making changes.
- Trace the error to its source instead of guessing.
- Inspect the relevant implementation and types.
- Make one focused fix at a time.
- Do not repeatedly try random fixes.
- If two reasonable attempts fail, stop and explain what is blocking progress.
- Never hide errors or suppress them just to make the application appear functional.
- Never claim a bug is fixed without verifying the relevant behavior.

## 5. Verification

- Run only tests relevant to the changes.
- Prefer targeted TypeScript checks, linting, and tests.
- Do not run the entire test suite for a tiny isolated change unless necessary.
- Do not install dependencies just to run an optional check.
- If verification cannot be performed, clearly state that.
- Never claim tests passed if they were not executed.

## 6. Project Architecture

Dayflow is a mobile application.

### Client

- Expo
- React Native
- TypeScript
- NativeWind
- React Query
- Simple fetch-based API requests
- Expo Router

### Server

- Laravel
- Laravel Sanctum authentication
- PostgreSQL through Neon
- REST API

### Existing Conventions

- Follow existing folder structure.
- Reuse existing API hooks and query-key conventions.
- Keep API communication consistent with existing fetch utilities.
- Follow existing authentication and authorization patterns.
- Avoid duplicating server-side state in unnecessary client caches.
- Use existing UI components and styling conventions.

Do not assume these technologies or conventions are unchanged. Inspect the relevant implementation when necessary.

## 7. Dependencies and Architecture

Before introducing a library or changing architecture:

1. Check whether the project already has a solution.
2. Consider whether the change is actually necessary.
3. Prefer existing dependencies.
4. Explain significant trade-offs before making major architectural changes.

Do not introduce new state-management, networking, or UI libraries for a small feature.

## 8. Security

- Never expose secrets, API keys, tokens, or credentials.
- Never hardcode production credentials.
- Never remove authentication or authorization checks to bypass errors.
- Never modify environment files unless explicitly necessary.
- Never execute destructive database or filesystem operations without approval.

## 9. Git

- Do not reset, force-push, or discard user changes.
- Do not overwrite unrelated modifications.
- Do not create commits unless explicitly requested.
- Inspect relevant diffs before modifying files when existing user changes may be affected.

## 10. Final Response

After completing a task, provide only:

1. What changed.
2. Which important files were modified.
3. What checks were performed.
4. Any remaining issues.

Keep the final response short and factual.

## Most Important Rule

Do not confuse being thorough with being wasteful.

Explore enough to understand the task, implement the correct solution, verify it, and stop. Never spend excessive tokens investigating unrelated parts of the project.
