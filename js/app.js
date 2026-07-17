/* app.js — Todo List Dashboard
 * Plain ES5-compatible JavaScript. No build tool required.
 * Organised as a module-pattern: each widget is an IIFE-produced object
 * with an init() function. App.init() wires everything together on
 * DOMContentLoaded.
 */

/* ==========================================================================
   LocalStorage key constants
   ========================================================================== */

var KEY_USER_NAME = 'user_name';
var KEY_THEME     = 'theme';
var KEY_TASKS     = 'tasks';
var KEY_LINKS     = 'links';

/* ==========================================================================
   StorageService — thin wrapper around localStorage (Requirements 7.1–7.4, 7.7)
   ========================================================================== */

var StorageService = {
  /**
   * Serialize `value` to JSON and write it under `key`.
   * Catches and logs any exception (e.g. storage quota exceeded).
   */
  save: function (key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('[StorageService] save failed for key:', key, e);
    }
  },

  /**
   * Read the value stored under `key`, parse it from JSON, and return it.
   * Returns null if the key does not exist or if parsing fails.
   */
  load: function (key) {
    try {
      var raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('[StorageService] load failed for key:', key, e);
      return null;
    }
  },

  /**
   * Remove the value stored under `key` from localStorage.
   */
  remove: function (key) {
    localStorage.removeItem(key);
  }
};

/* ==========================================================================
   ThemeModule — light/dark mode toggle (Requirements 6.1–6.5, 7.4)
   ========================================================================== */

var ThemeModule = (function () {

  /**
   * Returns "light" for any value that is not exactly "light" or "dark".
   * Pure function — no side effects.
   * @param {*} value
   * @returns {"light"|"dark"}
   */
  function _sanitise(value) {
    if (value === 'dark') return 'dark';
    return 'light';
  }

  /**
   * Applies the given theme to the <html> element by setting or removing
   * the data-theme="dark" attribute. CSS targets html[data-theme="dark"].
   * @param {"light"|"dark"} theme
   */
  function _applyTheme(theme) {
    var html = document.documentElement;
    if (theme === 'dark') {
      html.setAttribute('data-theme', 'dark');
    } else {
      html.removeAttribute('data-theme');
    }
  }

  /**
   * Reads the currently stored theme, flips it, persists the new value,
   * and applies it to the DOM.
   */
  function _toggleTheme() {
    var current = StorageService.load(KEY_THEME);
    var sanitised = _sanitise(current);
    var next = sanitised === 'dark' ? 'light' : 'dark';
    StorageService.save(KEY_THEME, next);
    _applyTheme(next);
  }

  /**
   * Reads the saved theme from localStorage, sanitises it (falling back to
   * "light" for any invalid value), applies it to the DOM, overwrites the
   * stored value when it was invalid, and attaches the click handler on
   * #theme-toggle.
   */
  function init() {
    var raw      = StorageService.load(KEY_THEME);
    var sanitised = _sanitise(raw);

    // Overwrite in storage if the value was missing or invalid (Req 6.5)
    if (raw !== sanitised) {
      StorageService.save(KEY_THEME, sanitised);
    }

    _applyTheme(sanitised);

    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', _toggleTheme);
    }
  }

  // Expose internal helpers for testing
  return {
    init        : init,
    _sanitise   : _sanitise,
    _applyTheme : _applyTheme,
    _toggleTheme: _toggleTheme
  };
}());

/* ==========================================================================
   GreetingModule — greeting widget (Requirements 1.1–1.10, 2.1–2.6)
   ========================================================================== */

var GreetingModule = (function () {

  var WEEKDAYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday'
  ];

  var MONTHS = [
    'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'
  ];

  /**
   * Maps an hour value (0–23) to a greeting string.
   * 05–11 → "Good Morning"
   * 12–17 → "Good Afternoon"
   * 18–21 → "Good Evening"
   * 22–23 and 00–04 → "Good Night"
   * Pure function — no side effects.
   * @param {number} hour  Integer in [0, 23]
   * @returns {string}
   */
  function _getGreeting(hour) {
    if (hour >= 5 && hour <= 11) {
      return 'Good Morning';
    }
    if (hour >= 12 && hour <= 17) {
      return 'Good Afternoon';
    }
    if (hour >= 18 && hour <= 21) {
      return 'Good Evening';
    }
    return 'Good Night'; // 22–23 and 00–04
  }

  /**
   * Returns the current time as "HH:MM" (zero-padded) from a Date object.
   * Pure function — no side effects.
   * @param {Date} date
   * @returns {string}
   */
  function _formatTime(date) {
    var h = date.getHours();
    var m = date.getMinutes();
    var hh = h < 10 ? '0' + h : '' + h;
    var mm = m < 10 ? '0' + m : '' + m;
    return hh + ':' + mm;
  }

  /**
   * Returns the date as "Weekday, Month D, YYYY" from a Date object.
   * Example: "Monday, July 14, 2025"
   * Pure function — no side effects.
   * @param {Date} date
   * @returns {string}
   */
  function _formatDate(date) {
    var weekday = WEEKDAYS[date.getDay()];
    var month   = MONTHS[date.getMonth()];
    var day     = date.getDate();
    var year    = date.getFullYear();
    return weekday + ', ' + month + ' ' + day + ', ' + year;
  }

  /**
   * Returns the first 50 characters of name if it exceeds 50 characters;
   * otherwise returns name unchanged.
   * Pure function — no side effects.
   * @param {string} name
   * @returns {string}
   */
  function _truncateName(name) {
    if (name.length > 50) {
      return name.substring(0, 50);
    }
    return name;
  }

  // Internal state — the currently displayed/saved user name (null means none)
  var _name = null;

  /**
   * Writes the greeting, clock, and date to their DOM elements.
   * Pre-populates #name-input with the saved name if one exists.
   * (Requirements 1.7, 1.8, 1.9, 2.3, 2.5, 2.6)
   */
  function _render() {
    var now  = new Date();
    var hour = now.getHours();

    // Build greeting string — append name only when one is saved (Req 1.7, 1.8)
    var greeting = _getGreeting(hour);
    if (_name) {
      greeting = greeting + ', ' + _truncateName(_name);
    }

    // Write to DOM elements (guard against missing elements for testability)
    var greetingEl = document.getElementById('greeting-text');
    var clockEl    = document.getElementById('clock');
    var dateEl     = document.getElementById('date');
    var nameInput  = document.getElementById('name-input');

    if (greetingEl) { greetingEl.textContent = greeting; }
    if (clockEl)    { clockEl.textContent    = _formatTime(now); }
    if (dateEl)     { dateEl.textContent     = _formatDate(now); }

    // Pre-populate the name input with the saved value (Req 2.5)
    if (nameInput && _name) {
      nameInput.value = _name;
    }
  }

  /**
   * Called by setInterval every 60 seconds to keep the clock current.
   * (Requirement 1.1)
   */
  function _tick() {
    _render();
  }

  /**
   * Handles the name-submit button click (or form submit).
   * - Prevents default browser behaviour.
   * - Ignores empty / whitespace-only input (Req 2.4).
   * - Saves a valid name to LocalStorage and re-renders (Req 2.2, 2.3).
   * @param {Event} event
   */
  function _handleNameSubmit(event) {
    event.preventDefault();

    var nameInput = document.getElementById('name-input');
    if (!nameInput) { return; }

    var trimmed = nameInput.value.trim();

    // Empty / whitespace — silently ignore; retain previous name (Req 2.4)
    if (trimmed.length === 0) { return; }

    // Save the new name and update the in-memory copy (Req 2.2)
    _name = trimmed;
    StorageService.save(KEY_USER_NAME, _name);

    // Re-render immediately — well within 100 ms requirement (Req 2.3)
    _render();
  }

  /**
   * Initialises the Greeting widget:
   *   1. Reads the saved name from localStorage (Req 2.5).
   *   2. Renders the initial greeting, clock, and date (Req 1.9).
   *   3. Attaches the name-submit handler (Req 2.1–2.4).
   *   4. Starts the 60-second clock tick (Req 1.1).
   */
  function init() {
    // Load persisted name (Req 2.5, 2.6)
    var stored = StorageService.load(KEY_USER_NAME);
    _name = (stored && typeof stored === 'string') ? stored : null;

    // Initial render — must complete within 1 second of interactivity (Req 1.9)
    _render();

    // Attach name-submit handler to the button (Req 2.1–2.4)
    var submitBtn = document.getElementById('name-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', _handleNameSubmit);
    }

    // Also handle Enter key inside the input by listening on the form, if any
    var nameInput = document.getElementById('name-input');
    if (nameInput) {
      nameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          _handleNameSubmit(e);
        }
      });
    }

    // Tick every 60 seconds to keep the clock current (Req 1.1)
    setInterval(_tick, 60000);
  }

  // Expose public API and internal helpers for testing
  return {
    init               : init,
    _getGreeting       : _getGreeting,
    _formatTime        : _formatTime,
    _formatDate        : _formatDate,
    _truncateName      : _truncateName,
    _render            : _render,
    _tick              : _tick,
    _handleNameSubmit  : _handleNameSubmit
  };
}());

/* ==========================================================================
   TimerModule — Focus Timer (Requirements 3.1–3.9)
   ========================================================================== */

var TimerModule = (function () {

  // Internal state (Requirements 3.1)
  var _remaining  = 1500;   // seconds — 25 minutes
  var _intervalId = null;   // setInterval handle; null when stopped

  /**
   * Converts a total number of seconds into a zero-padded "MM:SS" string.
   * Pure function — no side effects.
   * Example: _formatTime(65) → "01:05"
   * @param {number} seconds  Integer in [0, 1500]
   * @returns {string}
   */
  function _formatTime(seconds) {
    var mm = Math.floor(seconds / 60);
    var ss = seconds % 60;
    var mmStr = mm < 10 ? '0' + mm : '' + mm;
    var ssStr = ss < 10 ? '0' + ss : '' + ss;
    return mmStr + ':' + ssStr;
  }

  /**
   * Writes the current remaining time to #timer-display and updates
   * the disabled state of the Start/Stop/Reset buttons.
   * Guards all DOM access with null checks. (Requirements 3.3, 3.7, 3.8)
   */
  function _render() {
    var display = document.getElementById('timer-display');
    if (display) {
      display.textContent = _formatTime(_remaining);
    }

    var startBtn = document.getElementById('timer-start');
    var stopBtn  = document.getElementById('timer-stop');
    var resetBtn = document.getElementById('timer-reset');

    if (_intervalId !== null) {
      // Timer is running — disable Start, enable Stop (Req 3.7)
      if (startBtn) { startBtn.disabled = true; }
      if (stopBtn)  { stopBtn.disabled  = false; }
    } else {
      // Timer is stopped/paused — enable Start, disable Stop (Req 3.8)
      if (startBtn) { startBtn.disabled = false; }
      if (stopBtn)  { stopBtn.disabled  = true; }
    }

    // Reset is always enabled
    if (resetBtn) { resetBtn.disabled = false; }
  }

  /**
   * Starts the countdown. Guards against double-start by checking _intervalId.
   * (Requirements 3.2, 3.9)
   */
  function _start() {
    if (_intervalId !== null) { return; }   // already running — ignore (Req 3.9)
    _intervalId = setInterval(_tick, 1000);
    _render();
  }

  /**
   * Pauses the countdown, retaining the current remaining time.
   * (Requirement 3.4)
   */
  function _stop() {
    clearInterval(_intervalId);
    _intervalId = null;
    _render();
  }

  /**
   * Stops the countdown and restores the timer to 25:00.
   * (Requirement 3.5)
   */
  function _reset() {
    clearInterval(_intervalId);
    _intervalId = null;
    _remaining  = 1500;
    _render();
  }

  /**
   * Called by setInterval every second. Decrements _remaining, re-renders,
   * and fires _onComplete() when the countdown reaches zero.
   * (Requirements 3.2, 3.6)
   */
  function _tick() {
    _remaining -= 1;
    _render();
    if (_remaining === 0) {
      _onComplete();
    }
  }

  /**
   * Fires when the countdown reaches 00:00. Stops the timer and plays an
   * 880 Hz audible alert via the Web Audio API. Audio failure is non-fatal.
   * (Requirements 3.6)
   */
  function _onComplete() {
    _stop();

    try {
      var ctx = new AudioContext();
      var osc = ctx.createOscillator();
      osc.type            = 'sine';
      osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1);
    } catch (e) {
      console.warn('[TimerModule] AudioContext beep failed:', e);
    }

    // Ensure display shows 00:00 after stop
    _render();
  }

  /**
   * Renders the initial 25:00 and wires up the Start / Stop / Reset buttons.
   * (Requirements 3.1, 3.2, 3.4, 3.5)
   */
  function init() {
    _render();

    var startBtn = document.getElementById('timer-start');
    var stopBtn  = document.getElementById('timer-stop');
    var resetBtn = document.getElementById('timer-reset');

    if (startBtn) { startBtn.addEventListener('click', _start); }
    if (stopBtn)  { stopBtn.addEventListener('click',  _stop);  }
    if (resetBtn) { resetBtn.addEventListener('click', _reset); }
  }

  // Expose public API and internal helpers for testing
  return {
    init        : init,
    _formatTime : _formatTime,
    _render     : _render,
    _start      : _start,
    _stop       : _stop,
    _reset      : _reset,
    _tick       : _tick,
    _onComplete : _onComplete
  };
}());

/* ==========================================================================
   generateId — shared UUID utility (Requirements 4.1, 5.2)
   Used by both TodoModule and LinksModule to create unique task/link IDs.
   Falls back to a Math.random-based v4-like UUID for older Safari.
   ========================================================================== */

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

/* ==========================================================================
   TodoModule — To-Do List (Requirements 4.1–4.12, 7.1–7.2)
   ========================================================================== */

var TodoModule = (function () {

  // In-memory task array — authoritative source of truth (Requirement 4.1)
  var _tasks = [];

  /**
   * Returns true if `str`, after trimming, has a length between 1 and 500
   * characters inclusive. Returns false for empty strings, whitespace-only
   * strings, or strings longer than 500 characters.
   * Pure function — no side effects.
   * (Requirements 4.1, 4.3)
   * @param {string} str
   * @returns {boolean}
   */
  function _validateDescription(str) {
    var trimmed = (str || '').trim();
    return trimmed.length >= 1 && trimmed.length <= 500;
  }

  /**
   * Returns a new array of tasks sorted so that all incomplete tasks
   * (completed === false) appear before all completed tasks
   * (completed === true). The relative order within each group is
   * preserved (stable sort). The original _tasks array is not mutated.
   * (Requirement 4.10)
   * @returns {Array}
   */
  function _sortTasks() {
    var incomplete = [];
    var complete   = [];
    var i;
    for (i = 0; i < _tasks.length; i++) {
      if (_tasks[i].completed) {
        complete.push(_tasks[i]);
      } else {
        incomplete.push(_tasks[i]);
      }
    }
    return incomplete.concat(complete);
  }

  /**
   * Persists the current _tasks array to localStorage under KEY_TASKS.
   * If StorageService.save throws (quota exceeded, private-browsing block,
   * etc.) the error is caught inside StorageService.save and we additionally
   * surface an inline notice via #todo-error so the user is informed.
   * (Requirements 4.12, 7.1)
   */
  function _save() {
    var errorEl = document.getElementById('todo-error');
    try {
      StorageService.save(KEY_TASKS, _tasks);
    } catch (e) {
      // StorageService.save already logs; surface a visible notice here.
      console.error('[TodoModule] _save failed:', e);
      if (errorEl) {
        errorEl.textContent = 'Could not save tasks. Storage may be full or unavailable.';
        errorEl.style.display = '';
      }
      return;
    }
  }

  /**
   * Clears and rebuilds the #todo-list <ul> from the current _tasks array.
   * Each <li> has a data-id attribute and contains:
   *   - a <span> with the task description text
   *   - a <button class="task-complete"> to toggle completion
   *   - a <button class="task-edit"> to enter edit mode
   *   - a <button class="task-delete"> to delete the task
   * Completed tasks receive the "task-completed" class on their <li>,
   * which applies a strikethrough style (Requirements 4.4, 4.8).
   */
  function _render() {
    var listEl = document.getElementById('todo-list');
    if (!listEl) { return; }

    // Clear existing content
    listEl.innerHTML = '';

    var i;
    for (i = 0; i < _tasks.length; i++) {
      var task = _tasks[i];

      // Create the <li> container
      var li = document.createElement('li');
      li.setAttribute('data-id', task.id);
      if (task.completed) {
        li.className = 'task-completed';
      }

      // Description span
      var span = document.createElement('span');
      span.className = 'task-description';
      span.textContent = task.description;
      li.appendChild(span);

      // Complete/Undo button
      var completeBtn = document.createElement('button');
      completeBtn.type = 'button';
      completeBtn.className = 'task-complete';
      completeBtn.textContent = task.completed ? 'Undo' : '✓';
      completeBtn.setAttribute('data-id', task.id);
      completeBtn.addEventListener('click', function (e) {
        _toggleTask(e.currentTarget.getAttribute('data-id'));
      });
      li.appendChild(completeBtn);

      // Edit button
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'task-edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('data-id', task.id);
      editBtn.addEventListener('click', function (e) {
        _renderEditMode(e.currentTarget.getAttribute('data-id'));
      });
      li.appendChild(editBtn);

      // Delete button
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'task-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('data-id', task.id);
      deleteBtn.addEventListener('click', function (e) {
        _deleteTask(e.currentTarget.getAttribute('data-id'));
      });
      li.appendChild(deleteBtn);

      listEl.appendChild(li);
    }
  }

  /**
   * Replaces the task <li>'s description span with an editable <input>
   * pre-populated with the current description. Hides the .task-edit and
   * .task-delete buttons for that item while in edit mode.
   * The input field is confirmed with Enter or the Save button, and
   * cancelled with Escape or the Cancel button. (Requirement 4.4)
   * @param {string} id
   */
  function _renderEditMode(id) {
    var listEl = document.getElementById('todo-list');
    if (!listEl) { return; }

    // Find the <li> with matching data-id
    var li = listEl.querySelector('li[data-id="' + id + '"]');
    if (!li) { return; }

    // Find the current task to get its description
    var task = null;
    var i;
    for (i = 0; i < _tasks.length; i++) {
      if (_tasks[i].id === id) {
        task = _tasks[i];
        break;
      }
    }
    if (!task) { return; }

    // Replace description span with an editable input
    var span = li.querySelector('.task-description');
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-edit-input';
    input.maxLength = 500;
    input.value = task.description;
    if (span) {
      li.replaceChild(input, span);
    } else {
      li.insertBefore(input, li.firstChild);
    }

    // Hide the edit and delete buttons for this item (Requirement 4.4)
    var editBtn   = li.querySelector('.task-edit');
    var deleteBtn = li.querySelector('.task-delete');
    if (editBtn)   { editBtn.style.display   = 'none'; }
    if (deleteBtn) { deleteBtn.style.display = 'none'; }

    // Save button — confirms the edit
    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'task-edit-save';
    saveBtn.textContent = 'Save';
    li.appendChild(saveBtn);

    // Cancel button — discards the edit and re-renders
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'task-edit-cancel';
    cancelBtn.textContent = 'Cancel';
    li.appendChild(cancelBtn);

    // Confirm helper — applies the edit (or retains original on empty input)
    function confirmEdit() {
      var newDesc = input.value;
      // _editTask already handles empty→retain-original behaviour (Req 4.6)
      if (_validateDescription(newDesc)) {
        _editTask(id, newDesc);
      } else {
        // Empty / invalid — discard changes, re-render without modification
        _render();
      }
    }

    saveBtn.addEventListener('click', confirmEdit);

    cancelBtn.addEventListener('click', function () {
      _render();
    });

    // Keyboard shortcuts: Enter to save, Escape to cancel
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        confirmEdit();
      } else if (e.key === 'Escape') {
        _render();
      }
    });

    // Focus the input immediately for usability
    input.focus();
  }

  /**
   * Validates `description`, creates a new Task object, appends it to
   * _tasks, persists the change, and re-renders the list.
   * Silently ignores invalid descriptions (the UI layer is responsible for
   * showing validation messages before calling this function).
   * (Requirements 4.2, 7.1)
   * @param {string} description
   */
  function _addTask(description) {
    if (!_validateDescription(description)) {
      return;
    }
    var task = {
      id          : generateId(),
      description : description.trim(),
      completed   : false,
      createdAt   : Date.now()
    };
    _tasks.push(task);
    _save();
    _render();
  }

  /**
   * Updates the description of the task identified by `id`.
   * If `newDescription` is empty or whitespace-only the original description
   * is retained without modification (Req 4.6).
   * Valid descriptions are trimmed before storage.
   * (Requirements 4.5, 4.6, 7.1)
   * @param {string} id
   * @param {string} newDescription
   */
  function _editTask(id, newDescription) {
    // Empty / whitespace — keep original description, do nothing (Req 4.6)
    if (!_validateDescription(newDescription)) {
      return;
    }
    var trimmed = newDescription.trim();
    var i;
    for (i = 0; i < _tasks.length; i++) {
      if (_tasks[i].id === id) {
        _tasks[i].description = trimmed;
        break;
      }
    }
    _save();
    _render();
  }

  /**
   * Flips the `.completed` flag of the task identified by `id`.
   * (Requirements 4.7, 7.1)
   * @param {string} id
   */
  function _toggleTask(id) {
    var i;
    for (i = 0; i < _tasks.length; i++) {
      if (_tasks[i].id === id) {
        _tasks[i].completed = !_tasks[i].completed;
        break;
      }
    }
    _save();
    _render();
  }

  /**
   * Removes the task identified by `id` from _tasks.
   * All other tasks remain in the array, in their original order.
   * (Requirements 4.9, 7.1)
   * @param {string} id
   */
  function _deleteTask(id) {
    _tasks = _tasks.filter(function (t) { return t.id !== id; });
    _save();
    _render();
  }

  /**
   * Initialises the Todo List widget:
   *   1. Loads tasks from localStorage, falling back to [] if not an array
   *      (Requirements 4.11, 7.5, 7.6).
   *   2. Attaches a click handler on #todo-add that reads #todo-input,
   *      calls _addTask(), and clears the input on success.
   *   3. Attaches a click handler on #todo-sort that re-sorts and re-renders.
   *   4. Attaches a delegated click handler on #todo-list for task actions.
   *   5. Calls _render() to paint the initial list.
   */
  function init() {
    // 1. Load persisted tasks; fall back to empty array for any non-array value
    //    (Requirements 4.11, 7.5, 7.6)
    var loaded = StorageService.load(KEY_TASKS);
    _tasks = Array.isArray(loaded) ? loaded : [];

    // 2. Add-task handler on #todo-add
    var addBtn   = document.getElementById('todo-add');
    var inputEl  = document.getElementById('todo-input');
    var errorEl  = document.getElementById('todo-error');

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var value = inputEl ? inputEl.value : '';

        // Clear any previous validation message
        if (errorEl) {
          errorEl.textContent = '';
          errorEl.style.display = 'none';
        }

        if (!_validateDescription(value)) {
          // Show inline validation message (Requirement 4.3)
          if (errorEl) {
            errorEl.textContent = 'Task description must be between 1 and 500 characters.';
            errorEl.style.display = '';
          }
          return;
        }

        _addTask(value);

        // Clear the input on success
        if (inputEl) {
          inputEl.value = '';
        }
      });
    }

    // Allow submitting by pressing Enter in the input field
    if (inputEl) {
      inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          if (addBtn) { addBtn.click(); }
        }
      });
    }

    // 3. Sort-tasks handler on #todo-sort
    var sortBtn = document.getElementById('todo-sort');
    if (sortBtn) {
      sortBtn.addEventListener('click', function () {
        _tasks = _sortTasks();
        _render();
      });
    }

    // 4. Delegated click handler on #todo-list
    //    Handles .task-complete, .task-edit, .task-delete on any descendant.
    var listEl = document.getElementById('todo-list');
    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var target = e.target;

        // Walk up to find the closest element with data-id
        var idEl = target.closest ? target.closest('[data-id]') : null;
        if (!idEl) {
          // Fallback for environments without Element.closest
          idEl = target;
          while (idEl && !idEl.getAttribute('data-id')) {
            idEl = idEl.parentNode;
          }
        }
        if (!idEl) { return; }
        var id = idEl.getAttribute('data-id');
        if (!id) { return; }

        if (target.classList.contains('task-complete')) {
          _toggleTask(id);
        } else if (target.classList.contains('task-edit')) {
          // 5. Enter edit mode; confirm/cancel are handled inside _renderEditMode
          _renderEditMode(id);
        } else if (target.classList.contains('task-delete')) {
          _deleteTask(id);
        }
      });
    }

    // 5. Initial render
    _render();
  }

  // Public API
  return {
    init                 : init,
    _validateDescription : _validateDescription,
    _sortTasks           : _sortTasks,
    _addTask             : _addTask,
    _editTask            : _editTask,
    _toggleTask          : _toggleTask,
    _deleteTask          : _deleteTask,
    _save                : _save,
    _render              : _render,
    _renderEditMode      : _renderEditMode,
    // Expose _tasks accessor for testing purposes
    _getTasks            : function () { return _tasks; },
    _setTasks            : function (arr) { _tasks = arr; }
  };
}());

/* ==========================================================================
   LinksModule — Quick Links panel (Requirements 5.1–5.7, 7.2)
   ========================================================================== */

var LinksModule = (function () {

  // In-memory link array — authoritative source of truth (Requirement 5.1)
  var _links = [];

  /**
   * Returns true if `str`, after trimming, has a length between 1 and 50
   * characters inclusive. Returns false for empty/whitespace-only strings
   * or strings longer than 50 characters.
   * Pure function — no side effects.
   * (Requirements 5.1, 5.3)
   * @param {string} str
   * @returns {boolean}
   */
  function _validateLabel(str) {
    var trimmed = (str || '').trim();
    return trimmed.length >= 1 && trimmed.length <= 50;
  }

  /**
   * Returns true if `str`, after trimming, is non-empty and begins with
   * "http://" or "https://".
   * Uses a simple prefix check (not a regex) to avoid potential ReDoS issues.
   * Pure function — no side effects.
   * (Requirements 5.2, 5.4)
   * @param {string} str
   * @returns {boolean}
   */
  function _validateUrl(str) {
    var trimmed = (str || '').trim();
    if (trimmed.length === 0) { return false; }
    return trimmed.indexOf('http://') === 0 || trimmed.indexOf('https://') === 0;
  }

  /**
   * Persists the current _links array to localStorage under KEY_LINKS.
   * If StorageService.save throws, shows an inline notice via #link-error.
   * (Requirements 5.2, 5.6, 7.2)
   */
  function _save() {
    var errorEl = document.getElementById('link-error');
    try {
      StorageService.save(KEY_LINKS, _links);
    } catch (e) {
      console.error('[LinksModule] _save failed:', e);
      if (errorEl) {
        errorEl.textContent = 'Could not save links. Storage may be full or unavailable.';
        errorEl.style.display = '';
      }
    }
  }

  /**
   * Opens `url` in a new browser tab with noopener,noreferrer security
   * attributes to prevent the opened page from accessing the opener's window.
   * (Requirement 5.5)
   * @param {string} url
   */
  function _openLink(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /**
   * Removes the link identified by `id` from _links, persists the change,
   * and re-renders the panel.
   * All other links remain in the array, in their original order.
   * (Requirements 5.6, 7.2)
   * @param {string} id
   */
  function _deleteLink(id) {
    _links = _links.filter(function (link) { return link.id !== id; });
    _save();
    _render();
  }

  /**
   * Reads label and url from the input fields, validates both, and on
   * success creates a new Link object, appends it to _links, persists,
   * and re-renders. Shows field-specific error messages via #link-error
   * when validation fails.
   * (Requirements 5.1–5.4, 7.2)
   */
  function _addLink() {
    var labelInput = document.getElementById('link-label-input');
    var urlInput   = document.getElementById('link-url-input');
    var errorEl    = document.getElementById('link-error');

    var label = labelInput ? labelInput.value : '';
    var url   = urlInput   ? urlInput.value   : '';

    // Clear any previous error message
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.style.display = 'none';
    }

    // Validate label first (Req 5.3)
    if (!_validateLabel(label)) {
      if (errorEl) {
        errorEl.textContent = 'Label is required and must be between 1 and 50 characters.';
        errorEl.style.display = '';
      }
      return;
    }

    // Validate URL (Req 5.2, 5.4)
    if (!_validateUrl(url)) {
      if (errorEl) {
        var trimmedUrl = (url || '').trim();
        if (trimmedUrl.length === 0) {
          errorEl.textContent = 'URL is required.';
        } else {
          errorEl.textContent = 'URL must begin with "http://" or "https://".';
        }
        errorEl.style.display = '';
      }
      return;
    }

    // Both fields valid — create the Link object and append it
    var link = {
      id    : generateId(),
      label : label.trim(),
      url   : url.trim()
    };
    _links.push(link);

    // Clear inputs on success
    if (labelInput) { labelInput.value = ''; }
    if (urlInput)   { urlInput.value   = ''; }

    _save();
    _render();
  }

  /**
   * Clears and rebuilds #links-container from the current _links array.
   * For each link, creates a wrapper element containing:
   *   - A button that opens the link URL in a new tab (shows the label)
   *   - A delete button that removes the link
   * (Requirements 5.1, 5.5, 5.7)
   */
  function _render() {
    var container = document.getElementById('links-container');
    if (!container) { return; }

    // Clear existing content
    container.innerHTML = '';

    var i;
    for (i = 0; i < _links.length; i++) {
      var link = _links[i];

      // Wrapper element for the link row
      var wrapper = document.createElement('div');
      wrapper.className = 'link-item';

      // Link button — opens the URL in a new tab (Req 5.5)
      var linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'link-open';
      linkBtn.textContent = link.label;
      linkBtn.setAttribute('data-url', link.url);
      linkBtn.setAttribute('title', link.url);
      linkBtn.addEventListener('click', (function (url) {
        return function () { _openLink(url); };
      }(link.url)));
      wrapper.appendChild(linkBtn);

      // Delete button (Req 5.6)
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'link-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('data-id', link.id);
      deleteBtn.addEventListener('click', (function (id) {
        return function () { _deleteLink(id); };
      }(link.id)));
      wrapper.appendChild(deleteBtn);

      container.appendChild(wrapper);
    }
  }

  /**
   * Initialises the Quick Links widget:
   *   1. Loads links from localStorage, falling back to [] if not an array
   *      (Requirements 5.7, 7.5, 7.6).
   *   2. Attaches a click handler on #link-add that calls _addLink().
   *   3. Calls _render() to paint the initial link buttons.
   * (Requirements 5.1, 5.7, 7.2, 7.5, 7.6)
   */
  function init() {
    // 1. Load persisted links; fall back to empty array for any non-array value
    var loaded = StorageService.load(KEY_LINKS);
    _links = Array.isArray(loaded) ? loaded : [];

    // 2. Add-link handler on #link-add
    var addBtn = document.getElementById('link-add');
    if (addBtn) {
      addBtn.addEventListener('click', _addLink);
    }

    // 3. Initial render
    _render();
  }

  // Public API — expose internals for testing
  return {
    init           : init,
    _validateLabel : _validateLabel,
    _validateUrl   : _validateUrl,
    _addLink       : _addLink,
    _deleteLink    : _deleteLink,
    _openLink      : _openLink,
    _save          : _save,
    _render        : _render,
    // Expose _links accessor for testing purposes
    _getLinks      : function () { return _links; },
    _setLinks      : function (arr) { _links = arr; }
  };
}());

/* ==========================================================================
   App — orchestrator, initialises all modules on DOMContentLoaded
   ========================================================================== */

var App = {
  init: function () {
    // Apply theme first to avoid a flash of the wrong colour scheme
    ThemeModule.init();
    GreetingModule.init();
    TimerModule.init();
    TodoModule.init();
    LinksModule.init();
  }
};

document.addEventListener('DOMContentLoaded', App.init);
