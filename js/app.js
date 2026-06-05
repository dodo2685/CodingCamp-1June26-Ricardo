// ─── 0. Constants & Keys ────────────────────────────────────────────

const KEYS = {
  userName:    'userName',
  pomoDuration:'pomoDuration',
  tasks:       'tasks',
  quickLinks:  'quickLinks',
  theme:       'theme',
};

const DEFAULTS = {
  userName:    'Friend',
  pomoDuration: 25,
  tasks:       [],
  quickLinks: [
    { label: 'Google', url: 'https://www.google.com' },
    { label: 'GitHub', url: 'https://github.com' },
  ],
  theme:      'light',
};

// ─── 1. StorageService ──────────────────────────────────────────────

const StorageService = (() => {
  let _available = true;
  const _mem = new Map();

  function _check() {
    try { window.localStorage.setItem('__test__', '1');
          window.localStorage.removeItem('__test__');
          return true; }
    catch { return false; }
  }

  _available = _check();
  if (!_available) document.getElementById('storage-warning').hidden = false;

  return {
    get(key, fallback) {
      try {
        if (!_available) return _mem.has(key) ? JSON.parse(_mem.get(key)) : fallback;
        const v = localStorage.getItem(key);
        return v !== null ? JSON.parse(v) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try {
        if (!_available) { _mem.set(key, JSON.stringify(value)); return; }
        localStorage.setItem(key, JSON.stringify(value));
      } catch { /* silent */ }
    },
  };
})();

// ─── 2. ThemeController ─────────────────────────────────────────────

const ThemeController = {
  get _btn() {
    return document.getElementById('theme-toggle');
  },

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = this._btn;
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    this.apply(next);
    StorageService.set(KEYS.theme, next);
  },

  init() {
    const stored = StorageService.get(KEYS.theme, DEFAULTS.theme);
    this.apply(stored);
    const btn = this._btn;
    if (btn) {
      btn.onclick = () => this.toggle();
    }
  },
};

// ─── 3. GreetingWidget ──────────────────────────────────────────────

function formatTime(date) {
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map(n => String(n).padStart(2, '0'))
    .join(':');
}

function formatDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
}

function getGreetingPrefix(hour) {
  if (hour >= 5 && hour <= 11) return 'Good morning';
  if (hour >= 12 && hour <= 17) return 'Good afternoon';
  return 'Good evening';
}

const GreetingWidget = {
  tick() {
    const now = new Date();
    const clockEl = document.getElementById('greeting-clock');
    const dateEl = document.getElementById('greeting-date');
    const textEl = document.getElementById('greeting-text');
    if (clockEl) clockEl.textContent = formatTime(now);
    if (dateEl) dateEl.textContent = formatDate(now);
    
    const userName = StorageService.get(KEYS.userName, DEFAULTS.userName);
    if (textEl) textEl.textContent = `${getGreetingPrefix(now.getHours())}, ${userName}`;
  },

  init() {
    const nameDisplay = document.getElementById('greeting-name-display');
    const editBtn = document.getElementById('greeting-edit-btn');
    const nameForm = document.getElementById('greeting-name-form');
    const nameInput = document.getElementById('greeting-name-input');
    const nameCancel = document.getElementById('greeting-name-cancel');
    const nameRow = document.querySelector('.greeting-name-row');

    const userName = StorageService.get(KEYS.userName, DEFAULTS.userName);
    if (nameDisplay) nameDisplay.textContent = userName;

    this.tick();

    if (editBtn && nameForm && nameRow && nameInput) {
      editBtn.onclick = () => {
        nameRow.style.display = 'none';
        nameForm.hidden = false;
        nameInput.value = StorageService.get(KEYS.userName, DEFAULTS.userName);
        nameInput.focus();
      };
    }

    if (nameCancel && nameForm && nameRow) {
      nameCancel.onclick = () => {
        nameForm.hidden = true;
        nameRow.style.display = 'flex';
      };
    }

    if (nameForm && nameInput && nameDisplay && nameRow) {
      nameForm.onsubmit = (e) => {
        e.preventDefault();
        const newName = nameInput.value.trim();
        if (newName !== '') {
          StorageService.set(KEYS.userName, newName);
          nameDisplay.textContent = newName;
          this.tick();
        }
        nameForm.hidden = true;
        nameRow.style.display = 'flex';
      };
    }
  }
};

// ─── 4. TimerWidget ─────────────────────────────────────────────────

function formatTimer(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function isValidDuration(v) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1;
}

const TimerWidget = {
  _remaining: 0,
  _running: false,
  _intervalId: null,
  _duration: 25,

  _tick() {
    if (this._remaining > 0) {
      this._remaining--;
      this._updateDisplay();
      if (this._remaining === 0) {
        this.stop();
        this._notify();
      }
    }
  },

  _updateDisplay() {
    const displayEl = document.getElementById('timer-display');
    if (displayEl) {
      displayEl.textContent = formatTimer(this._remaining);
    }
  },

  _notify() {
    if (globalThis.Notification && Notification.permission === 'granted') {
      new Notification('Focus session complete!');
    } else if (globalThis.Notification && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification('Focus session complete!');
        } else {
          alert('Focus session complete!');
        }
      });
    } else {
      alert('Focus session complete!');
    }
  },

  setDuration(d) {
    if (isValidDuration(d)) {
      this._duration = Number(d);
      StorageService.set(KEYS.pomoDuration, this._duration);
      this.reset();
    }
  },

  start() {
    if (this._running) return;
    this._running = true;
    this._intervalId = setInterval(() => this._tick(), 1000);
  },

  stop() {
    this._running = false;
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
  },

  reset() {
    this.stop();
    this._remaining = this._duration * 60;
    this._updateDisplay();
  },

  init() {
    this._duration = StorageService.get(KEYS.pomoDuration, DEFAULTS.pomoDuration);
    this.reset();

    const startBtn = document.getElementById('timer-start');
    const stopBtn = document.getElementById('timer-stop');
    const resetBtn = document.getElementById('timer-reset');
    const durationForm = document.getElementById('timer-duration-form');
    const durationInput = document.getElementById('timer-duration-input');

    if (startBtn) startBtn.onclick = () => this.start();
    if (stopBtn) stopBtn.onclick = () => this.stop();
    if (resetBtn) resetBtn.onclick = () => this.reset();

    if (durationForm && durationInput) {
      durationForm.onsubmit = (e) => {
        e.preventDefault();
        const val = durationInput.value.trim();
        if (isValidDuration(val)) {
          this.setDuration(val);
        }
        durationInput.value = '';
      };
    }
  }
};

// ─── 5. TodoWidget ──────────────────────────────────────────────────

let _todoListState = [];

function addTask(label) {
  const cleanLabel = label.trim();
  if (cleanLabel === '') return;
  const task = {
    id: String(Date.now() + Math.random()),
    label: cleanLabel,
    completed: false
  };
  _todoListState.push(task);
  StorageService.set(KEYS.tasks, _todoListState);
  TodoWidget.renderTasks();
}

function editTask(id, newLabel) {
  const cleanLabel = newLabel.trim();
  if (cleanLabel === '') return;
  _todoListState = _todoListState.map(t => t.id === id ? { ...t, label: cleanLabel } : t);
  StorageService.set(KEYS.tasks, _todoListState);
  TodoWidget.renderTasks();
}

function toggleTask(id) {
  _todoListState = _todoListState.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  StorageService.set(KEYS.tasks, _todoListState);
  TodoWidget.renderTasks();
}

function deleteTask(id) {
  _todoListState = _todoListState.filter(t => t.id !== id);
  StorageService.set(KEYS.tasks, _todoListState);
  TodoWidget.renderTasks();
}

const TodoWidget = {
  renderTasks() {
    const listEl = document.getElementById('todo-list');
    const placeholderEl = document.getElementById('todo-placeholder');
    if (!listEl) return;

    listEl.innerHTML = '';
    const tasks = _todoListState;

    if (placeholderEl) {
      placeholderEl.hidden = tasks.length > 0;
    }

    tasks.forEach(t => {
      const li = document.createElement('li');
      li.className = 'todo-item' + (t.completed ? ' completed' : '');
      li.setAttribute('data-id', t.id);

      li.innerHTML = `
        <input type="checkbox" class="todo-toggle" ${t.completed ? 'checked' : ''} />
        <span class="todo-label">${t.label}</span>
        <button class="todo-edit-btn" aria-label="Edit task">✏️</button>
        <button class="todo-delete" aria-label="Delete task">×</button>
      `;
      listEl.appendChild(li);
    });
  },

  init() {
    _todoListState = StorageService.get(KEYS.tasks, DEFAULTS.tasks);
    this.renderTasks();

    const addForm = document.getElementById('todo-add-form');
    const inputEl = document.getElementById('todo-input');
    const listEl = document.getElementById('todo-list');

    if (addForm && inputEl) {
      addForm.onsubmit = (e) => {
        e.preventDefault();
        const val = inputEl.value.trim();
        if (val !== '') {
          addTask(val);
        }
        inputEl.value = '';
      };
    }

    if (listEl) {
      listEl.onclick = (e) => {
        const li = e.target.closest('li[data-id]');
        if (!li) return;
        const id = li.getAttribute('data-id');

        if (e.target.matches('.todo-toggle')) {
          toggleTask(id);
        } else if (e.target.matches('.todo-delete')) {
          deleteTask(id);
        } else if (e.target.matches('.todo-edit-btn')) {
          const labelSpan = li.querySelector('.todo-label');
          if (labelSpan) {
            const currentText = labelSpan.textContent;
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'todo-edit-input';
            input.value = currentText;

            let committed = false;
            const commit = () => {
              if (committed) return;
              committed = true;
              const val = input.value.trim();
              if (val !== '') {
                editTask(id, val);
              } else {
                this.renderTasks();
              }
            };

            input.onblur = commit;
            input.onkeydown = (ev) => {
              if (ev.key === 'Enter') {
                commit();
              } else if (ev.key === 'Escape') {
                committed = true;
                this.renderTasks();
              }
            };

            labelSpan.replaceWith(input);
            input.focus();
          }
        }
      };
    }
  }
};

// ─── 6. QuickLinksWidget ────────────────────────────────────────────

let _linksState = [];

function addLink(label, url) {
  const cleanLabel = label.trim();
  const cleanUrl = url.trim();
  if (cleanLabel === '' || cleanUrl === '') return;
  
  _linksState.push({ label: cleanLabel, url: cleanUrl });
  StorageService.set(KEYS.quickLinks, _linksState);
  QuickLinksWidget.renderLinks();
}

function deleteLink(index) {
  _linksState.splice(index, 1);
  StorageService.set(KEYS.quickLinks, _linksState);
  QuickLinksWidget.renderLinks();
}

const QuickLinksWidget = {
  renderLinks() {
    const container = document.getElementById('links-container');
    if (!container) return;

    container.innerHTML = '';
    _linksState.forEach((link, idx) => {
      const div = document.createElement('div');
      div.className = 'link-btn-wrapper';
      div.style.position = 'relative';
      div.style.display = 'inline-flex';
      div.style.alignItems = 'center';

      div.innerHTML = `
        <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="link-btn">
          ${link.label}
        </a>
        <span class="link-delete" data-index="${idx}" title="Delete link">×</span>
      `;
      container.appendChild(div);
    });
  },

  init() {
    _linksState = StorageService.get(KEYS.quickLinks, DEFAULTS.quickLinks);
    this.renderLinks();

    const addForm = document.getElementById('links-add-form');
    const labelInput = document.getElementById('links-label-input');
    const urlInput = document.getElementById('links-url-input');
    const container = document.getElementById('links-container');

    if (addForm && labelInput && urlInput) {
      addForm.onsubmit = (e) => {
        e.preventDefault();
        const labelVal = labelInput.value.trim();
        const urlVal = urlInput.value.trim();
        if (labelVal !== '' && urlVal !== '') {
          addLink(labelVal, urlVal);
        }
        labelInput.value = '';
        urlInput.value = '';
      };
    }

    if (container) {
      container.onclick = (e) => {
        if (e.target.matches('.link-delete')) {
          const idx = parseInt(e.target.getAttribute('data-index'), 10);
          deleteLink(idx);
        }
      };
    }
  }
};

// ─── 7. Bootstrap ───────────────────────────────────────────────────

function init() {
  ThemeController.init();
  GreetingWidget.init();
  TimerWidget.init();
  TodoWidget.init();
  QuickLinksWidget.init();
  
  setInterval(() => GreetingWidget.tick(), 1000);
}

document.addEventListener('DOMContentLoaded', init);


