# Implementation Plan: Personal Dashboard

## Overview

Implement a single-page personal dashboard using only vanilla HTML, CSS, and JavaScript across three static files: `index.html`, `css/style.css`, and `js/app.js`. All widgets (Greeting, Focus Timer, To-Do List, Quick Links) are wired together through a shared `StorageService` backed by `localStorage` with an in-memory fallback.

## Tasks

- [x] 1. Create the HTML skeleton (`index.html`)
  - Write the full HTML document matching the design's skeleton: `<html data-theme="light">`, `<header>` with theme toggle, `<main class="dashboard-grid">` with four `<section class="widget">` elements (Greeting, Timer, To-Do, Quick Links), and the `#storage-warning` element
  - Include `<link>` to `css/style.css` and `<script>` to `js/app.js`
  - Add all IDs and `aria-label` attributes specified in the design
  - _Requirements: 1.1, 1.3_

- [x] 2. Create the CSS stylesheet (`css/style.css`)
  - [x] 2.1 Define CSS custom properties and theme variables
    - Write `:root` block with spacing, radius, padding, and light-theme color tokens
    - Write `[data-theme="dark"]` block overriding the same tokens for the dark theme
    - _Requirements: 6.1, 6.2_

  - [x] 2.2 Implement responsive grid layout and widget base styles
    - Write `.dashboard-grid` with `display: grid`, `auto-fit minmax(300px, 1fr)` columns, and gap
    - Write `.widget` base card styles (background, border, border-radius, padding, box-shadow) using CSS variables
    - Write `.app-header` layout styles
    - _Requirements: 1.2_

  - [x] 2.3 Implement widget-specific and utility styles
    - Write completed-task style: `.todo-item.completed .todo-label { text-decoration: line-through; color: var(--color-muted); }`
    - Write timer display, form, and button styles
    - Write any remaining widget-specific typography and spacing rules
    - _Requirements: 4.7_

- [x] 3. Scaffold `js/app.js` with constants and `StorageService`
  - [x] 3.1 Write the `KEYS` and `DEFAULTS` constants (Section 0)
    - Define `KEYS` object with all five localStorage key strings
    - Define `DEFAULTS` object with `userName`, `pomoDuration`, `tasks`, `quickLinks`, `theme`
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 3.2 Implement `StorageService` (Section 1)
    - Write IIFE with `_available` flag, `_mem` Map, `_check()` availability probe
    - Implement `get(key, fallback)` with try/catch and JSON.parse
    - Implement `set(key, value)` with try/catch and JSON.stringify
    - Show `#storage-warning` when localStorage is unavailable
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [x] 3.3 Write property test for StorageService graceful degradation
    - **Property 16: StorageService graceful degradation**
    - **Validates: Requirements 8.4**

  - [x] 3.4 Write property test for StorageService round-trip persistence
    - **Property 4: User name persistence round-trip**
    - **Validates: Requirements 2.8**

- [x] 4. Implement `ThemeController` (Section 2)
  - [x] 4.1 Write `ThemeController` object with `apply()`, `toggle()`, and `init()`
    - `apply(theme)` sets `data-theme` attribute and updates button icon/aria-label
    - `toggle()` reads current theme, flips it, calls `apply()`, persists to storage
    - `init()` reads stored theme (default `"light"`), calls `apply()`, attaches click listener
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 4.2 Write property test for theme toggle round-trip
    - **Property 14: Theme toggle round-trip**
    - **Validates: Requirements 6.2**

  - [x] 4.3 Write property test for theme persistence round-trip
    - **Property 15: Theme persistence round-trip**
    - **Validates: Requirements 6.3, 6.5**

- [x] 5. Implement `GreetingWidget` (Section 3)
  - [x] 5.1 Write the pure helper functions
    - `formatTime(date)` → zero-padded `HH:MM:SS`
    - `formatDate(date)` → locale string with weekday, day, month, year
    - `getGreetingPrefix(hour)` → one of three greeting strings based on hour range
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 5.2 Write property test for `formatTime`
    - **Property 1: Time display format**
    - **Validates: Requirements 2.1**

  - [x] 5.3 Write property test for `formatDate`
    - **Property 2: Date display contains required fields**
    - **Validates: Requirements 2.2**

  - [x] 5.4 Write property test for `getGreetingPrefix`
    - **Property 3: Greeting prefix covers all hours**
    - **Validates: Requirements 2.3, 2.4, 2.5**

  - [x] 5.5 Implement the `GreetingWidget` controller
    - `tick()` reads current time, updates `#greeting-clock`, `#greeting-date`, `#greeting-text`
    - `init()` loads stored name (default `"Friend"`), sets `#greeting-name-display`, wires edit button, form submit, and cancel button events
    - Name-edit flow: show/hide `#greeting-name-form`; on submit save non-empty value to storage
    - _Requirements: 2.6, 2.7, 2.8, 2.9_

- [x] 6. Implement `TimerWidget` (Section 4)
  - [x] 6.1 Write the `formatTimer` pure helper and `isValidDuration` validator
    - `formatTimer(totalSeconds)` → zero-padded `MM:SS`
    - `isValidDuration(v)` → returns `true` only for positive integers
    - _Requirements: 3.1, 3.8_

  - [x] 6.2 Write property test for `formatTimer`
    - **Property 5: Timer display format**
    - **Validates: Requirements 3.1**

  - [x] 6.3 Write property test for invalid duration rejection
    - **Property 7: Invalid duration is rejected**
    - **Validates: Requirements 3.8**

  - [x] 6.4 Implement the `TimerWidget` controller
    - Internal state: `_remaining`, `_running`, `_intervalId`, `_duration`
    - `_tick()` decrements `_remaining`, updates display, calls `_notify()` at 0
    - `_notify()` attempts browser Notification; falls back to `alert()`; requests permission if default
    - `setDuration(d)` validates input, updates `_duration`, persists to storage
    - `reset()` stops interval, restores `_remaining` to `_duration * 60`, updates display
    - `init()` loads stored duration (default 25), calls `reset()`, wires Start/Stop/Reset buttons and duration form
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 6.5 Write property test for timer reset restoring configured duration
    - **Property 6: Timer reset restores configured duration**
    - **Validates: Requirements 3.5, 3.7**

- [x] 7. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement `TodoWidget` (Section 5)
  - [x] 8.1 Implement task data operations
    - `addTask(label)` validates non-empty, creates task object `{id, label, completed: false}`, pushes to array, saves, re-renders
    - `editTask(id, newLabel)` validates non-empty, updates matching task, saves, re-renders
    - `toggleTask(id)` flips `completed` on matching task, saves, re-renders
    - `deleteTask(id)` filters task array, saves, re-renders
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 4.8_

  - [x] 8.2 Write property test for task addition round-trip
    - **Property 8: Task addition round-trip**
    - **Validates: Requirements 4.2, 4.9**

  - [x] 8.3 Write property test for task edit round-trip
    - **Property 9: Task edit round-trip**
    - **Validates: Requirements 4.4**

  - [x] 8.4 Write property test for task completion toggle
    - **Property 10: Task completion toggle is idempotent over two applications**
    - **Validates: Requirements 4.6**

  - [x] 8.5 Write property test for deleted task absence
    - **Property 11: Deleted task is absent from storage**
    - **Validates: Requirements 4.8**

  - [x] 8.6 Implement `renderTasks()` and the `TodoWidget` controller
    - `renderTasks()` clears `#todo-list`, appends one `<li data-id="…">` per task with checkbox, label span, edit button, and delete button; toggles `#todo-placeholder` visibility
    - Inline edit flow: replace span with `<input>` on edit button click; commit on blur/enter
    - Use event delegation on `#todo-list` for all dynamic interactions
    - `init()` loads tasks from storage (default `[]`), calls `renderTasks()`, wires `#todo-add-form` submit
    - _Requirements: 4.1, 4.7, 4.9_

- [x] 9. Implement `QuickLinksWidget` (Section 6)
  - [x] 9.1 Implement link data operations
    - `addLink(label, url)` validates both fields non-empty, creates link object, pushes to array, saves, re-renders
    - `deleteLink(index)` splices link array at index, saves, re-renders
    - _Requirements: 5.3, 5.4, 5.5_

  - [x] 9.2 Write property test for quick link addition round-trip
    - **Property 12: Quick link addition round-trip**
    - **Validates: Requirements 5.3, 5.6**

  - [x] 9.3 Write property test for deleted link absence
    - **Property 13: Deleted link is absent from storage**
    - **Validates: Requirements 5.5**

  - [x] 9.4 Implement `renderLinks()` and the `QuickLinksWidget` controller
    - `renderLinks()` clears `#links-container`, appends one `<button>` per link that opens URL in new tab, each with a delete `×` icon; uses event delegation for delete
    - `init()` loads links from storage (default `[Google, GitHub]`), calls `renderLinks()`, wires `#links-add-form` submit
    - _Requirements: 5.1, 5.2, 5.6_

- [x] 10. Wire everything together with `init()` (Section 7)
  - Write `init()` that calls `ThemeController.init()`, `GreetingWidget.init()`, `TimerWidget.init()`, `TodoWidget.init()`, `QuickLinksWidget.init()`
  - Start the 1-second clock interval: `setInterval(() => GreetingWidget.tick(), 1000)`
  - Register `document.addEventListener('DOMContentLoaded', init)`
  - Verify the full page loads in a browser with all four widgets rendering, state persisting across reloads, and theme toggle functioning
  - _Requirements: 1.1, 1.2, 1.3, 7.1, 7.2, 7.3, 7.4_

- [x] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- All state is managed through `StorageService`; no widget reads `localStorage` directly
- Property tests validate universal correctness properties across arbitrary inputs
- Unit tests validate specific examples and edge cases
- The project uses no build tools or npm — any test runner must work as a plain `<script>` in the browser or as a standalone Node script

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["3.1"] },
    { "id": 1, "tasks": ["2.1", "3.2"] },
    { "id": 2, "tasks": ["2.2", "3.3", "3.4", "4.1", "5.1", "6.1"] },
    { "id": 3, "tasks": ["2.3", "4.2", "4.3", "5.2", "5.3", "5.4", "6.2", "6.3", "6.4"] },
    { "id": 4, "tasks": ["5.5", "6.5", "8.1", "9.1"] },
    { "id": 5, "tasks": ["8.2", "8.3", "8.4", "8.5", "8.6", "9.2", "9.3", "9.4"] },
    { "id": 6, "tasks": ["10"] }
  ]
}
```
