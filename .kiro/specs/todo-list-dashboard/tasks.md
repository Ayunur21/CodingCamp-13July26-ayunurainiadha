# Implementation Plan: Todo List Dashboard

## Overview

Implement a single-page productivity dashboard using HTML, CSS, and Vanilla JavaScript (ES5-compatible). All state is persisted in `localStorage`. The project is scaffolded as three files (`index.html`, `css/style.css`, `js/app.js`) with no build tools, no frameworks, and no external runtime dependencies. A separate `test.html` + `tests/tests.js` pair provides property-based and unit tests via fast-check loaded from CDN.

---

## Tasks

- [x] 1. Scaffold project structure and HTML skeleton
  - Create `index.html` with semantic landmarks for each widget (`#greeting-text`, `#clock`, `#date`, `#name-input`, `#name-submit`, `#timer-display`, `#timer-start`, `#timer-stop`, `#timer-reset`, `#todo-input`, `#todo-add`, `#todo-list`, `#todo-sort`, `#todo-error`, `#link-label-input`, `#link-url-input`, `#link-add`, `#links-container`, `#link-error`, `#theme-toggle`)
  - Add `<link rel="stylesheet" href="css/style.css">` and `<script src="js/app.js" defer></script>` — no other CSS or JS links
  - Create empty `css/style.css` and `js/app.js` placeholder files
  - Create `tests/` directory and empty `tests/tests.js`
  - Create `test.html` that loads fast-check from CDN, then `js/app.js`, then `tests/tests.js`
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 2. Implement `StorageService` and constants
  - [x] 2.1 Write `StorageService` and key constants in `js/app.js`
    - Define `KEY_USER_NAME`, `KEY_THEME`, `KEY_TASKS`, `KEY_LINKS` string constants
    - Implement `StorageService.save(key, value)` — `JSON.stringify` + `localStorage.setItem` wrapped in `try/catch`; log error on failure
    - Implement `StorageService.load(key)` — `localStorage.getItem` + `JSON.parse`; return `null` on missing or parse error
    - Implement `StorageService.remove(key)` — `localStorage.removeItem`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.7_


- [x] 3. Implement `ThemeModule`
  - [x] 3.1 Write `ThemeModule` in `js/app.js`
    - Implement `_sanitise(value)` — returns `"light"` for any value that is not exactly `"light"` or `"dark"`
    - Implement `_applyTheme(theme)` — adds/removes `data-theme="dark"` on `<html>`
    - Implement `_toggleTheme()` — flips stored theme, calls `_applyTheme()`
    - Implement `ThemeModule.init()` — reads from `localStorage`, sanitises, applies theme, overwrites if invalid, attaches toggle handler on `#theme-toggle`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.4_


- [x] 4. Implement `GreetingModule`
  - [x] 4.1 Write pure helper functions for `GreetingModule` in `js/app.js`
    - Implement `_getGreeting(hour)` — maps hour `0–23` to `"Good Morning"` (05–11), `"Good Afternoon"` (12–17), `"Good Evening"` (18–21), `"Good Night"` (22–04)
    - Implement `_formatTime(date)` — returns `"HH:MM"` zero-padded from a `Date` object
    - Implement `_formatDate(date)` — returns `"Weekday, Month D, YYYY"` from a `Date` object
    - Implement `_truncateName(name)` — returns first 50 characters if length exceeds 50
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.10_


  - [x] 4.6 Wire `GreetingModule.init()` — render, name submit handler, and clock tick
    - Implement `_render()` — writes greeting, clock, date to their DOM elements; pre-populates `#name-input` if name saved
    - Implement `_handleNameSubmit(event)` — rejects empty/whitespace name, saves valid name, re-renders
    - Implement `GreetingModule.init()` — reads stored name, calls `_render()`, starts `setInterval(_tick, 60000)`
    - _Requirements: 1.7, 1.8, 1.9, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 5. Implement `TimerModule`
  - [x] 5.1 Write `TimerModule` internal state and pure helpers in `js/app.js`
    - Declare `_remaining = 1500` and `_intervalId = null`
    - Implement `_formatTime(seconds)` — returns `"MM:SS"` with both parts zero-padded
    - _Requirements: 3.1, 3.3_

    - [x] 5.3 Write `TimerModule` control functions and `init()` in `js/app.js`
    - Implement `_render()` — writes `_formatTime(_remaining)` to `#timer-display`; toggles `disabled` on Start/Stop buttons
    - Implement `_start()` — guards against double-start; starts `setInterval(_tick, 1000)`
    - Implement `_stop()` — clears interval; updates button states via `_render()`
    - Implement `_reset()` — clears interval; sets `_remaining = 1500`; calls `_render()`
    - Implement `_tick()` — decrements `_remaining`; calls `_render()`; calls `_onComplete()` when `_remaining === 0`
    - Implement `_onComplete()` — stops timer; attempts `AudioContext` 880 Hz beep (wrapped in try/catch); renders `00:00`
    - Implement `TimerModule.init()` — calls `_render()`, attaches click handlers on `#timer-start`, `#timer-stop`, `#timer-reset`
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_



- [ ] 6. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement `TodoModule`
  - [x] 7.1 Write `TodoModule` data helpers and `_validateDescription` in `js/app.js`
    - Declare `_tasks = []`
    - Implement `_validateDescription(str)` — returns `true` only if trimmed length is between 1 and 500 inclusive
    - Implement `_sortTasks()` — stable sort: incomplete tasks first, then completed; preserves insertion order within each group
    - Implement `generateId()` utility — `crypto.randomUUID()` with Math.random fallback
    - _Requirements: 4.1, 4.3, 4.10_



  - [x] 7.3 Write `_addTask`, `_editTask`, `_toggleTask`, `_deleteTask` in `js/app.js`
    - Implement `_addTask(description)` — validates, creates `Task` object with `generateId()`, appends to `_tasks`, calls `_save()`, calls `_render()`
    - Implement `_editTask(id, newDescription)` — validates non-empty; updates matching task's description; calls `_save()`; calls `_render()`
    - Implement `_toggleTask(id)` — flips `.completed` on matching task; calls `_save()`; calls `_render()`
    - Implement `_deleteTask(id)` — filters out matching task; calls `_save()`; calls `_render()`
    - Implement `_save()` — `StorageService.save(KEY_TASKS, _tasks)`; shows `#todo-error` message on failure
    - _Requirements: 4.2, 4.5, 4.6, 4.7, 4.8, 4.9, 4.12, 7.1_





  - [x] 7.8 Write `_render()` and `_renderEditMode()` for `TodoModule` in `js/app.js`
    - Implement `_render()` — clears and rebuilds `#todo-list` `<ul>` from `_tasks`; each `<li>` has `data-id`, `.task-complete`, `.task-edit`, `.task-delete` buttons; completed items get strikethrough class
    - Implement `_renderEditMode(id)` — replaces task `<li>` with an editable input pre-populated with current description; hides edit/delete buttons for that item
    - _Requirements: 4.4, 4.8_

  - [x] 7.9 Wire `TodoModule.init()` in `js/app.js`
    - Loads `_tasks` from `StorageService.load(KEY_TASKS)`; falls back to `[]` if not an array
    - Attaches handlers for `#todo-add`, `#todo-sort`, and delegated events on `#todo-list`
    - Calls `_render()`
    - _Requirements: 4.11, 7.5, 7.6_

- [x] 8. Implement `LinksModule`
  - [x] 8.1 Write `LinksModule` validators and data functions in `js/app.js`
    - Declare `_links = []`
    - Implement `_validateLabel(str)` — non-empty after trim, max 50 chars
    - Implement `_validateUrl(str)` — non-empty after trim, starts with `"http://"` or `"https://"`
    - Implement `_addLink(label, url)` — validates both fields, creates `Link` object with `generateId()`, appends to `_links`, calls `_save()`, calls `_render()`
    - Implement `_deleteLink(id)` — filters out matching link, calls `_save()`, calls `_render()`
    - Implement `_openLink(url)` — `window.open(url, '_blank', 'noopener,noreferrer')`
    - Implement `_save()` — `StorageService.save(KEY_LINKS, _links)`; shows `#link-error` message on failure
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 7.2_

  
  - [x] 8.4 Write `_render()` and wire `LinksModule.init()` in `js/app.js`
    - Implement `_render()` — clears and rebuilds `#links-container` with one button per link; each button has a delete control
    - Implement `LinksModule.init()` — loads `_links` from `StorageService.load(KEY_LINKS)`; falls back to `[]` if not an array; attaches handler on `#link-add`; calls `_render()`
    - _Requirements: 5.1, 5.7, 7.2, 7.5, 7.6_

- [x] 9. Implement `App` orchestrator and wire everything in `js/app.js`
  - Write `App.init()` — called on `DOMContentLoaded`; calls `ThemeModule.init()` first (prevents theme flash), then `GreetingModule.init()`, `TimerModule.init()`, `TodoModule.init()`, `LinksModule.init()`
  - Register `document.addEventListener('DOMContentLoaded', App.init)`
  - _Requirements: 6.3, 7.5, 8.1, 8.2, 9.3_

- [ ] 10. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Write full CSS in `css/style.css`
  - [x] 11.1 Define CSS custom properties and base reset
    - Define `:root` custom properties for the light theme (colours, spacing, typography)
    - Define `html[data-theme="dark"]` custom properties for the dark theme overrides
    - Apply a minimal CSS reset (box-sizing, margin, padding)
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 11.2 Implement responsive dashboard layout
    - Use CSS Grid / Flexbox to lay out the five widget cards in a single screen
    - Add `@media` queries so the layout adapts at 320 px, 768 px, 1280 px, and 2560 px breakpoints — no horizontal scrollbar at any viewport width in that range
    - _Requirements: 8.5_

  - [x] 11.3 Style individual widgets
    - Style the Greeting widget (typography, name input, submit button)
    - Style the Focus Timer (large countdown display, Start/Stop/Reset buttons, disabled states)
    - Style the Todo List (task items, strikethrough for completed tasks, inline edit input, error message area)
    - Style the Quick Links panel (link buttons, delete controls, validation error area)
    - Style the Theme Toggle button (visual indicator of active theme)
    - _Requirements: 4.8, 6.1, 8.2_

- [x] 12. Complete `tests/tests.js` — unit tests
  - Write example-based unit tests using a minimal inline test harness (no CDN needed for unit tests)
  - Cover: `TimerModule` initialises to 1500 s; Start disables Start button; Stop re-enables Start; Reset shows "25:00"
  - Cover: `GreetingModule` — null name → no suffix; empty submit → name unchanged in DOM
  - Cover: `TodoModule` — empty description rejected; completed task has strikethrough class; edit mode pre-populates input
  - Cover: `LinksModule` — missing label shows error; missing URL shows error; invalid URL prefix rejected
  - Cover: `ThemeModule` — default (no localStorage) → light theme; `html[data-theme]` set correctly
  - Cover: `StorageService` — corrupt JSON read returns `null`
  - _Requirements: 4.3, 5.3, 5.4, 6.4, 7.7_

- [ ] 13. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints at tasks 6, 10, and 13 ensure incremental validation
- Property tests use fast-check loaded from CDN in `test.html` only — `index.html` never links test files
- Unit tests (task 12) use a lightweight inline harness with no CDN dependency
- `ThemeModule` must always be `init()`-ed first inside `App.init()` to prevent a flash of the wrong theme
- `generateId()` is a shared utility available to both `TodoModule` and `LinksModule`
- Timer state is intentionally ephemeral — no `localStorage` persistence — so a page refresh always resets to 25:00

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.2", "3.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "4.1"] },
    { "id": 3, "tasks": ["4.2", "4.3", "4.4", "4.5", "4.6"] },
    { "id": 4, "tasks": ["4.7", "5.1"] },
    { "id": 5, "tasks": ["5.2", "5.3", "7.1"] },
    { "id": 6, "tasks": ["5.4", "7.2", "7.3"] },
    { "id": 7, "tasks": ["7.4", "7.5", "7.6", "7.7", "7.8"] },
    { "id": 8, "tasks": ["7.9", "8.1"] },
    { "id": 9, "tasks": ["8.2", "8.3", "8.4"] },
    { "id": 10, "tasks": ["11.1"] },
    { "id": 11, "tasks": ["11.2", "11.3"] },
    { "id": 12, "tasks": ["12"] }
  ]
}
```
