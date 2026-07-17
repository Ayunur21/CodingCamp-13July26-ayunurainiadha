# Design Document — Todo List Dashboard

## Overview

The Todo List Dashboard is a single-page, client-side productivity application built with plain HTML, CSS, and Vanilla JavaScript. It has no backend, no build pipeline, and no external dependencies. All state is stored in the browser's `localStorage`. The application is delivered as a single `index.html` that loads one stylesheet (`css/style.css`) and one script (`js/app.js`).

The dashboard presents five widgets on a single screen:

1. **Greeting Widget** — real-time clock/date and a personalised greeting.
2. **Focus Timer** — 25-minute Pomodoro countdown with Start / Stop / Reset controls and an audible alert.
3. **To-Do List** — full task CRUD with completion-status toggle, inline editing, and sort-by-status.
4. **Quick Links** — user-defined bookmarks that open in a new tab.
5. **Theme Toggle** — persistent light/dark mode switch.

### Design Goals

- Zero runtime dependencies — no CDN links, no imports, no polyfill libraries required.
- A single `app.js` orchestrates all behaviour; it is plain ES5-compatible JavaScript so every target browser (Chrome, Firefox, Edge, Safari — latest stable) runs it without transpilation.
- All DOM mutations happen synchronously inside event handlers or `setInterval` callbacks, keeping UI latency well under 100 ms.
- Responsive layout from 320 px to 2560 px is achieved purely with CSS (Flexbox/Grid + media queries).

---

## Architecture

The application follows a **module-pattern** architecture entirely within one script file. There is no class hierarchy and no virtual DOM — each widget owns a small, self-contained object (an IIFE-produced module) that exposes an `init()` function. A single `App` coordinator calls `init()` on each module after the DOM is ready.

```
index.html
├── css/style.css          ← all visual styling
└── js/app.js
    ├── StorageService     ← thin wrapper around localStorage
    ├── GreetingModule     ← Req 1 & 2
    ├── TimerModule        ← Req 3
    ├── TodoModule         ← Req 4 & 7 (tasks)
    ├── LinksModule        ← Req 5 & 7 (links)
    ├── ThemeModule        ← Req 6 & 7 (theme)
    └── App                ← orchestrator, calls each module.init()
```

### Execution Flow

```
DOMContentLoaded
  └─ App.init()
       ├─ ThemeModule.init()      ← apply theme before paint (avoids flash)
       ├─ GreetingModule.init()   ← render greeting + start clock tick
       ├─ TimerModule.init()      ← render initial 25:00
       ├─ TodoModule.init()       ← load & render tasks from localStorage
       └─ LinksModule.init()      ← load & render links from localStorage
```

`ThemeModule` is initialised first so that the correct colour scheme is applied before any other content is painted, preventing a flash of the wrong theme.

### Data Flow

All state changes follow the same pattern:

```
User interaction
  → event handler mutates in-memory state
  → StorageService.save(key, data)
  → re-render affected widget
```

There is no two-way data binding and no reactive framework — each module keeps its own in-memory copy of its data and re-renders its DOM subtree on every change.

---

## Components and Interfaces

### StorageService

A thin wrapper that centralises all `localStorage` access and provides uniform error handling.

```javascript
StorageService = {
  save(key, value)  // JSON.stringify + localStorage.setItem; catches & logs exceptions
  load(key)         // localStorage.getItem + JSON.parse; returns null on missing/error
  remove(key)       // localStorage.removeItem
}
```

**LocalStorage keys** (defined as constants):

| Constant          | Key string      | Value type         |
|-------------------|-----------------|--------------------|
| `KEY_USER_NAME`   | `"user_name"`   | string             |
| `KEY_THEME`       | `"theme"`       | `"light"` \| `"dark"` |
| `KEY_TASKS`       | `"tasks"`       | `Task[]` (JSON)    |
| `KEY_LINKS`       | `"links"`       | `Link[]` (JSON)    |

### GreetingModule

Manages the greeting widget DOM subtree.

**Public API:**
```
GreetingModule.init()  — reads localStorage, renders, starts setInterval(tick, 60 000)
```

**Internal functions:**
```
_getGreeting(hour)   → string   — pure function; maps hour 0–23 to greeting string
_formatTime(date)    → string   — pure function; returns "HH:MM"
_formatDate(date)    → string   — pure function; returns "Weekday, Month D, YYYY"
_truncateName(name)  → string   — pure function; truncates to 50 chars
_render()                       — writes to DOM
_tick()                         — called by setInterval; calls _render()
_handleNameSubmit(event)        — validates & saves name, calls _render()
```

**DOM elements managed** (selected by `id`):
- `#greeting-text` — greeting + name
- `#clock` — HH:MM
- `#date` — formatted date
- `#name-input` — text input
- `#name-submit` — button

### TimerModule

Manages the Focus Timer.

**Public API:**
```
TimerModule.init()  — renders 25:00, attaches button handlers
```

**Internal state:**
```
_remaining  : number   — seconds remaining (0–1500)
_intervalId : number   — id returned by setInterval, null when stopped
```

**Internal functions:**
```
_start()    — guards against double-start; starts setInterval(1 000)
_stop()     — clears interval; updates button states
_reset()    — clears interval; restores _remaining = 1500; re-renders
_tick()     — decrements _remaining; calls _render(); calls _onComplete() at 0
_onComplete() — stops timer; plays AudioContext beep; renders 00:00
_render()   — writes MM:SS to #timer-display; updates button disabled states
_formatTime(seconds) → string  — pure function; "MM:SS"
```

**Audible alert** — generated programmatically via the Web Audio API (`AudioContext`) to avoid needing an audio file asset:
```javascript
// 880 Hz sine wave, 1-second duration
const ctx = new AudioContext();
const osc = ctx.createOscillator();
osc.frequency.value = 880;
osc.connect(ctx.destination);
osc.start();
osc.stop(ctx.currentTime + 1);
```

**DOM elements managed:**
- `#timer-display` — MM:SS text
- `#timer-start` — Start button
- `#timer-stop` — Stop button
- `#timer-reset` — Reset button

### TodoModule

Manages the task list.

**Public API:**
```
TodoModule.init()  — loads tasks from localStorage, renders, attaches handlers
```

**Internal state:**
```
_tasks : Task[]   — in-memory task array, authoritative source
```

**Internal functions:**
```
_addTask(description)           — validates, appends, saves, re-renders
_editTask(id, newDescription)   — validates, updates, saves, re-renders
_toggleTask(id)                 — flips .completed, saves, re-renders
_deleteTask(id)                 — removes by id, saves, re-renders
_sortTasks()                    — returns new array: incomplete first, then completed
                                   (stable sort preserving insertion order within groups)
_render()                       — builds task list DOM from _tasks
_renderEditMode(id)             — replaces task item with an edit input
_save()                         — calls StorageService.save; shows error on failure
_validateDescription(str)       → boolean  — non-empty, max 500 chars
```

**DOM elements managed:**
- `#todo-input` — new task text input
- `#todo-add` — Add button
- `#todo-list` — `<ul>` container; child items built dynamically
- `#todo-sort` — Sort button
- `#todo-error` — inline validation/error message area

Each rendered task item (`<li>`) has data attributes:
- `data-id` — UUID v4 string uniquely identifying the task
- Buttons within: `.task-complete`, `.task-edit`, `.task-delete`

### LinksModule

Manages the Quick Links panel.

**Public API:**
```
LinksModule.init()  — loads links from localStorage, renders, attaches handlers
```

**Internal state:**
```
_links : Link[]   — in-memory link array
```

**Internal functions:**
```
_addLink(label, url)   — validates, appends, saves, re-renders
_deleteLink(id)        — removes by id, saves, re-renders
_openLink(url)         — window.open(url, '_blank', 'noopener,noreferrer')
_validateLabel(str)    → boolean   — non-empty, max 50 chars
_validateUrl(str)      → boolean   — non-empty, starts with http:// or https://
_render()              — builds button list DOM from _links
_save()                — calls StorageService.save; shows error on failure
```

**DOM elements managed:**
- `#link-label-input`
- `#link-url-input`
- `#link-add`
- `#links-container` — holds rendered link buttons
- `#link-error` — inline validation/error message

### ThemeModule

**Public API:**
```
ThemeModule.init()  — reads theme from localStorage, applies class, attaches toggle handler
```

**Internal functions:**
```
_applyTheme(theme)   — adds/removes `data-theme="dark"` attribute on `<html>`
_toggleTheme()       — flips current theme, saves, calls _applyTheme()
_sanitise(value)     → "light"|"dark"  — pure function; returns "light" for invalid values
```

**DOM elements:**
- `#theme-toggle` — button/checkbox

CSS targeting:
```css
html[data-theme="dark"] { /* dark-mode custom properties */ }
```

---

## Data Models

### Task

```javascript
{
  id          : string,   // UUID v4 — generated with crypto.randomUUID() or Math.random fallback
  description : string,   // 1–500 characters
  completed   : boolean,  // false = incomplete, true = complete
  createdAt   : number    // Date.now() timestamp; used to preserve insertion order
}
```

### Link

```javascript
{
  id    : string,   // UUID v4
  label : string,   // 1–50 characters (display text)
  url   : string    // URL starting with "http://" or "https://"
}
```

### StorageSchema

All four data types are stored independently. No single "root" object is used, so a failure in one key does not corrupt others.

```
localStorage["user_name"]  → string | null
localStorage["theme"]      → "light" | "dark" | null
localStorage["tasks"]      → JSON array of Task objects | null
localStorage["links"]      → JSON array of Link objects | null
```

### UUID Generation

```javascript
function generateId() {
  if (crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older Safari
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Clock format correctness

*For any* `Date` object, `_formatTime(date)` returns a string matching `"HH:MM"` where `HH` equals `date.getHours()` zero-padded to two digits and `MM` equals `date.getMinutes()` zero-padded to two digits.

**Validates: Requirements 1.1**

---

### Property 2: Date format completeness

*For any* `Date` object, `_formatDate(date)` returns a string that contains the correct full weekday name, full month name, numeric day, and four-digit year corresponding to that date.

**Validates: Requirements 1.2**

---

### Property 3: Greeting boundary coverage

*For any* integer hour in `[0, 23]`, `_getGreeting(hour)` returns exactly one of `"Good Morning"`, `"Good Afternoon"`, `"Good Evening"`, or `"Good Night"`, matching the specified hour ranges (05–11 → Morning, 12–17 → Afternoon, 18–21 → Evening, 22–04 → Night).

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Name truncation

*For any* string whose length exceeds 50 characters, `_truncateName(name)` returns a string of exactly 50 characters containing the first 50 characters of the input.

**Validates: Requirements 1.10**

---

### Property 5: User name persistence round-trip

*For any* valid name string (1–50 printable characters), saving the name via `StorageService.save(KEY_USER_NAME, name)` and immediately loading it via `StorageService.load(KEY_USER_NAME)` returns a value equal to the original name.

**Validates: Requirements 2.2, 7.3**

---

### Property 6: Empty name submission is idempotent

*For any* previously saved name (non-empty string), submitting an empty string as the new name leaves `StorageService.load(KEY_USER_NAME)` unchanged and equal to the previously saved name.

**Validates: Requirements 2.4**

---

### Property 7: Timer display format correctness

*For any* integer number of seconds `n` in `[0, 1500]`, `_formatTime(n)` returns a string of the form `"MM:SS"` where `MM = Math.floor(n / 60)` zero-padded to two digits and `SS = n % 60` zero-padded to two digits.

**Validates: Requirements 3.3**

---

### Property 8: Timer reset is universally restoring

*For any* timer state (any value of `_remaining` in `[0, 1499]`, whether running or paused), calling `_reset()` sets `_remaining` to `1500` and clears the active interval.

**Validates: Requirements 3.5**

---

### Property 9: Task addition grows the list

*For any* existing task array and any valid task description (non-empty string of 1–500 characters), after `_addTask(description)` the task array length increases by exactly 1 and the new task's `description` equals the provided string with `completed` set to `false`.

**Validates: Requirements 4.2**

---

### Property 10: Task completion toggle is an involution

*For any* task, toggling its completion status twice via `_toggleTask(id)` returns `completed` to its original value (i.e., `toggle ∘ toggle = identity`).

**Validates: Requirements 4.7**

---

### Property 11: Task sort preserves invariant

*For any* array of tasks, `_sortTasks()` returns an array of the same length (no tasks added or removed) where all tasks with `completed === false` appear before all tasks with `completed === true`, and the relative order of tasks within each group is preserved.

**Validates: Requirements 4.10**

---

### Property 12: Task edit with empty description is idempotent

*For any* task with a non-empty description, calling `_editTask(id, "")` leaves that task's `description` unchanged.

**Validates: Requirements 4.6**

---

### Property 13: Task deletion removes exactly the targeted task

*For any* task present in `_tasks`, after `_deleteTask(id)` no task with that `id` exists in `_tasks`, and all other tasks remain in the array unchanged.

**Validates: Requirements 4.9**

---

### Property 14: Link addition grows the link list

*For any* existing link array and any valid label (1–50 chars) and URL starting with `"http://"` or `"https://"`, after `_addLink(label, url)` the link array length increases by exactly 1 and the new link's `label` and `url` match the provided values.

**Validates: Requirements 5.2**

---

### Property 15: Link deletion removes exactly the targeted link

*For any* link present in `_links`, after `_deleteLink(id)` no link with that `id` exists in `_links`, and all other links remain unchanged.

**Validates: Requirements 5.6**

---

### Property 16: Theme toggle is an involution

*For any* initial theme value (`"light"` or `"dark"`), activating `_toggleTheme()` twice restores the `html` element's `data-theme` attribute and `StorageService.load(KEY_THEME)` to the original value.

**Validates: Requirements 6.2**

---

### Property 17: Theme sanitisation always yields a valid value

*For any* string that is not exactly `"light"` or `"dark"`, `_sanitise(value)` returns `"light"`.

**Validates: Requirements 6.5**

---

## Error Handling

### LocalStorage Failures

All `localStorage` access is funnelled through `StorageService`, which wraps every operation in `try/catch`:

```javascript
StorageService = {
  save: function(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('[StorageService] save failed for key:', key, e);
      _showStorageError();
    }
  },
  load: function(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('[StorageService] load failed for key:', key, e);
      return null;
    }
  }
};
```

When a save fails, a non-blocking inline notice is shown adjacent to the affected widget. The notice is a `<p>` element with `role="alert"` so screen readers announce it. It does not block user interaction.

### Invalid Stored Values

Each module validates the data it reads from `localStorage` before use:

| Module | Invalid case | Recovery |
|--------|-------------|----------|
| ThemeModule | value not `"light"` or `"dark"` | Apply `"light"`, overwrite in storage |
| TodoModule | parsed value is not an array | Treat as `[]` |
| LinksModule | parsed value is not an array | Treat as `[]` |
| GreetingModule | name length > 50 | Truncate to 50 chars |

### Timer State

The Focus Timer does not persist state to `localStorage` — timer progress is intentionally ephemeral. A page refresh always resets to 25:00. This avoids stale timer state issues across sessions.

### URL Validation

The Quick Links URL validator uses a prefix check (`startsWith("http://") || startsWith("https://")`) rather than a regex, avoiding potential ReDoS vulnerabilities. The maximum URL length of 2048 characters is enforced via `maxlength` on the input element.

### Empty/Whitespace Inputs

- Task descriptions composed entirely of whitespace are rejected (trimmed value length === 0).
- User name inputs that are empty strings (after trim) are silently ignored — the previous name is preserved.
- Link labels and URLs that are empty after trim are rejected with a field-specific validation message.

### Audio Context

The `AudioContext` beep uses a try/catch in case the browser blocks audio without user interaction. If audio fails, the visual timer still shows `00:00` and the timer stops correctly — the alert failure is non-fatal.

---

## Testing Strategy

### Approach

This project uses a **dual testing approach**: example-based unit tests for specific scenarios and edge cases, plus property-based tests for universal correctness guarantees. Both are run in the browser without a build tool, using a minimal inline test harness or a small CDN-loaded library.

Since the project has no build tool or package manager, property-based tests use **fast-check** loaded via CDN:

```html
<!-- In a test.html file (not shipped to production) -->
<script src="https://cdn.jsdelivr.net/npm/fast-check/lib/bundle/fast-check.min.js"></script>
<script src="js/app.js"></script>
<script src="tests/tests.js"></script>
```

Each property-based test runs a **minimum of 100 iterations**.

### Unit Tests (Example-Based)

Target specific behaviors with concrete inputs:

- `TimerModule`: initialises to 1500 seconds; Start disables Start button; Stop re-enables Start; Reset displays "25:00".
- `GreetingModule`: null name → no suffix; empty submit → name unchanged in DOM.
- `TodoModule`: empty description rejected; completed task has strikethrough class; edit mode pre-populates input.
- `LinksModule`: missing label shows correct error field; missing URL shows correct error field; invalid URL prefix rejected.
- `ThemeModule`: default (no localStorage) → light theme applied; `html[data-theme]` attribute set correctly.
- `StorageService`: failed write → error notice rendered; corrupt JSON read → returns null.

### Property-Based Tests

Each property test references its design document property via a comment tag:

```
// Feature: todo-list-dashboard, Property N: <property_text>
```

| Property | Test description | fast-check arbitraries used |
|----------|-----------------|----------------------------|
| 1 | `_formatTime(date)` correctness | `fc.date()` |
| 2 | `_formatDate(date)` completeness | `fc.date()` |
| 3 | `_getGreeting(hour)` boundary | `fc.integer({ min: 0, max: 23 })` |
| 4 | `_truncateName` truncates to 50 | `fc.string({ minLength: 51, maxLength: 200 })` |
| 5 | Name persistence round-trip | `fc.string({ minLength: 1, maxLength: 50 })` |
| 6 | Empty name submit is idempotent | `fc.string({ minLength: 1, maxLength: 50 })` |
| 7 | `_formatTime(seconds)` correctness | `fc.integer({ min: 0, max: 1500 })` |
| 8 | Timer reset universally restores | `fc.integer({ min: 0, max: 1499 })` × `fc.boolean()` |
| 9 | Task addition grows list | `fc.array(taskArb)` × `fc.string({ minLength: 1, maxLength: 500 })` |
| 10 | Toggle completion is involution | `fc.array(taskArb, { minLength: 1 })` |
| 11 | Sort invariant | `fc.array(taskArb)` |
| 12 | Empty edit is idempotent | `fc.array(taskArb, { minLength: 1 })` |
| 13 | Delete removes only target | `fc.array(taskArb, { minLength: 1 })` |
| 14 | Link addition grows list | `fc.array(linkArb)` × `fc.string` × `fc.string` |
| 15 | Link delete removes only target | `fc.array(linkArb, { minLength: 1 })` |
| 16 | Theme toggle is involution | `fc.constantFrom("light", "dark")` |
| 17 | Theme sanitise always valid | `fc.string()` filtered to exclude `"light"` and `"dark"` |

### Integration / Smoke Tests

Manual checks performed in each target browser (Chrome, Firefox, Edge, Safari latest stable):

- Page loads and all five widgets render correctly (no console errors).
- LocalStorage keys are written and restored across a tab close/reopen.
- Responsive layout: no horizontal scrollbar at 320 px, 768 px, 1280 px, 2560 px viewport widths.
- Timer completes and audible alert sounds.
- Theme persists after hard refresh.
- Quick Links open in a new tab with `rel="noopener noreferrer"`.

### File Structure for Tests

```
tests/
└── tests.js    ← all unit + property tests (not linked in index.html)
test.html        ← standalone test runner page (not production)
```

No test files are linked from `index.html` — tests are run separately via `test.html`.
