const fs = require('fs');

// ─── Browser Environment Mocks ──────────────────────────────────────

let storageData = {};
let storageDisabled = false;

const mockLocalStorage = {
  getItem(key) {
    if (storageDisabled) throw new Error('LocalStorage unavailable');
    return storageData[key] !== undefined ? storageData[key] : null;
  },
  setItem(key, value) {
    if (storageDisabled) throw new Error('LocalStorage unavailable');
    storageData[key] = String(value);
  },
  removeItem(key) {
    if (storageDisabled) throw new Error('LocalStorage unavailable');
    delete storageData[key];
  },
  clear() {
    if (storageDisabled) throw new Error('LocalStorage unavailable');
    storageData = {};
  }
};

globalThis.window = globalThis;
globalThis.localStorage = mockLocalStorage;

const mockElements = {};
function resetMockElements() {
  for (const k in mockElements) {
    delete mockElements[k];
  }
}

function getMockElement(id) {
  if (!mockElements[id]) {
    mockElements[id] = {
      id: id,
      hidden: true,
      textContent: '',
      innerHTML: '',
      value: '',
      style: {},
      listeners: {},
      children: [],
      addEventListener(event, callback) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(callback);
      },
      dispatchEvent(event, eventObj = {}) {
        if (!eventObj.preventDefault) eventObj.preventDefault = () => {};
        if (this.listeners[event]) {
          this.listeners[event].forEach(cb => cb(eventObj));
        }
      },
      setAttribute(name, val) {
        this[name] = val;
      },
      getAttribute(name) {
        return this[name] || null;
      },
      closest(selector) {
        return this;
      },
      matches(selector) {
        if (selector.startsWith('.')) {
          return this.classList.contains(selector.slice(1));
        }
        return false;
      },
      appendChild(el) {
        this.children.push(el);
      },
      classList: {
        classes: new Set(),
        add(cls) { this.classes.add(cls); },
        remove(cls) { this.classes.delete(cls); },
        contains(cls) { return this.classes.has(cls); }
      }
    };
  }
  return mockElements[id];
}

const mockDocumentElement = {
  attributes: {},
  setAttribute(name, val) {
    this.attributes[name] = val;
  },
  getAttribute(name) {
    return this.attributes[name] || null;
  }
};

globalThis.document = {
  documentElement: mockDocumentElement,
  getElementById: getMockElement,
  createElement(tagName) {
    const el = getMockElement('mock-created-' + tagName + '-' + Math.random());
    el.tagName = tagName.toUpperCase();
    return el;
  },
  listeners: {},
  addEventListener(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  },
  dispatchEvent(event) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb());
    }
  }
};

globalThis.Notification = {
  permission: 'default',
  requestPermission(callback) {
    globalThis.Notification.permission = 'granted';
    if (callback) callback('granted');
    return Promise.resolve('granted');
  }
};
globalThis.alert = function(msg) {
  globalThis.alert.lastMessage = msg;
};
globalThis.alert.lastMessage = null;

// Mock setInterval to avoid real timing delays in tests
globalThis.setInterval = function(callback, ms) {
  return 123;
};

// ─── Evaluate app.js ────────────────────────────────────────────────

function loadAppCode() {
  let code = fs.readFileSync('./js/app.js', 'utf8');
  // Replace top-level const and let with var so they bind to globalThis
  code = code.replace(/^(const|let)\s+/gm, 'var ');
  const vm = require('vm');
  vm.runInThisContext(code);
}

// ─── Test Suite ─────────────────────────────────────────────────────

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

// Helper to assert conditions
function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

// ─── Define Property Tests ──────────────────────────────────────────

test('Property 1: Time display format', () => {
  const date = new Date(2026, 5, 2, 8, 5, 9); // 08:05:09
  const timeStr = formatTime(date);
  assert(timeStr === '08:05:09', `Expected "08:05:09", got "${timeStr}"`);
});

test('Property 2: Date display contains required fields', () => {
  const date = new Date(2026, 5, 2); // June 2, 2026 (Tuesday)
  const dateStr = formatDate(date);
  assert(dateStr.toLowerCase().includes('june'), 'Expected date string to contain month name');
  assert(dateStr.includes('2026'), 'Expected date string to contain year');
  assert(dateStr.toLowerCase().includes('tuesday') || dateStr.toLowerCase().includes('tue'), 'Expected date string to contain weekday');
});

test('Property 3: Greeting prefix covers all hours', () => {
  // Morning [5, 11]
  for (let h = 5; h <= 11; h++) {
    assert(getGreetingPrefix(h) === 'Good morning', `Expected Morning prefix for hour ${h}`);
  }
  // Afternoon [12, 17]
  for (let h = 12; h <= 17; h++) {
    assert(getGreetingPrefix(h) === 'Good afternoon', `Expected Afternoon prefix for hour ${h}`);
  }
  // Evening [18, 23] and [0, 4]
  for (let h = 18; h <= 23; h++) {
    assert(getGreetingPrefix(h) === 'Good evening', `Expected Evening prefix for hour ${h}`);
  }
  for (let h = 0; h <= 4; h++) {
    assert(getGreetingPrefix(h) === 'Good evening', `Expected Evening prefix for hour ${h}`);
  }
});

test('Property 4: User name persistence round-trip', () => {
  storageData = {};
  storageDisabled = false;
  StorageService.set(KEYS.userName, 'Alice');
  const name = StorageService.get(KEYS.userName, DEFAULTS.userName);
  assert(name === 'Alice', `Expected "Alice", got "${name}"`);
});

test('Property 5: Timer display format', () => {
  assert(formatTimer(0) === '00:00', `Expected "00:00", got "${formatTimer(0)}"`);
  assert(formatTimer(59) === '00:59', `Expected "00:59", got "${formatTimer(59)}"`);
  assert(formatTimer(60) === '01:00', `Expected "01:00", got "${formatTimer(60)}"`);
  assert(formatTimer(65) === '01:05', `Expected "01:05", got "${formatTimer(65)}"`);
  assert(formatTimer(3599) === '59:59', `Expected "59:59", got "${formatTimer(3599)}"`);
});

test('Property 6: Timer reset restores configured duration', () => {
  storageData = {};
  StorageService.set(KEYS.pomoDuration, 15);
  TimerWidget.init();
  TimerWidget.reset();
  const display = document.getElementById('timer-display').textContent;
  assert(display === '15:00', `Expected timer display to be "15:00", got "${display}"`);
});

test('Property 7: Invalid duration is rejected', () => {
  storageData = {};
  StorageService.set(KEYS.pomoDuration, 25);
  assert(isValidDuration(10) === true, '10 should be valid');
  assert(isValidDuration('15') === true, '"15" should be valid');
  assert(isValidDuration(0) === false, '0 should be invalid');
  assert(isValidDuration(-5) === false, '-5 should be invalid');
  assert(isValidDuration(3.5) === false, '3.5 should be invalid');
  assert(isValidDuration('abc') === false, '"abc" should be invalid');
});

test('Property 8: Task addition round-trip', () => {
  storageData = {};
  StorageService.set(KEYS.tasks, []);
  // Mock TodoWidget controller tasks if loaded
  TodoWidget.init();
  addTask('Task 1');
  const tasks = StorageService.get(KEYS.tasks, []);
  assert(tasks.length === 1, 'Expected 1 task in storage');
  assert(tasks[0].label === 'Task 1', 'Expected task label to be "Task 1"');
  assert(tasks[0].completed === false, 'Expected task completion to be false');
});

test('Property 9: Task edit round-trip', () => {
  storageData = {};
  const mockTasks = [{ id: 'task-1', label: 'Old Label', completed: false }];
  StorageService.set(KEYS.tasks, mockTasks);
  TodoWidget.init();
  editTask('task-1', 'New Label');
  const tasks = StorageService.get(KEYS.tasks, []);
  assert(tasks[0].label === 'New Label', `Expected "New Label", got "${tasks[0].label}"`);
});

test('Property 10: Task completion toggle is idempotent over two applications', () => {
  storageData = {};
  const mockTasks = [{ id: 'task-1', label: 'Task', completed: false }];
  StorageService.set(KEYS.tasks, mockTasks);
  TodoWidget.init();
  
  toggleTask('task-1');
  assert(StorageService.get(KEYS.tasks, [])[0].completed === true, 'First toggle should flip completion to true');
  
  toggleTask('task-1');
  assert(StorageService.get(KEYS.tasks, [])[0].completed === false, 'Second toggle should flip completion back to false');
});

test('Property 11: Deleted task is absent from storage', () => {
  storageData = {};
  const mockTasks = [
    { id: 'task-1', label: 'T1', completed: false },
    { id: 'task-2', label: 'T2', completed: false }
  ];
  StorageService.set(KEYS.tasks, mockTasks);
  TodoWidget.init();
  deleteTask('task-1');
  const tasks = StorageService.get(KEYS.tasks, []);
  assert(tasks.length === 1, 'Expected 1 task after deletion');
  assert(tasks[0].id === 'task-2', 'Expected task-1 to be deleted');
});

test('Property 12: Quick link addition round-trip', () => {
  storageData = {};
  StorageService.set(KEYS.quickLinks, []);
  QuickLinksWidget.init();
  addLink('My Link', 'https://example.com');
  const links = StorageService.get(KEYS.quickLinks, []);
  assert(links.length === 1, 'Expected 1 link');
  assert(links[0].label === 'My Link', 'Expected label to match');
  assert(links[0].url === 'https://example.com', 'Expected url to match');
});

test('Property 13: Deleted link is absent from storage', () => {
  storageData = {};
  const mockLinks = [
    { label: 'Google', url: 'https://google.com' },
    { label: 'GitHub', url: 'https://github.com' }
  ];
  StorageService.set(KEYS.quickLinks, mockLinks);
  QuickLinksWidget.init();
  deleteLink(0);
  const links = StorageService.get(KEYS.quickLinks, []);
  assert(links.length === 1, 'Expected 1 link after delete');
  assert(links[0].label === 'GitHub', 'Expected Google to be deleted');
});

test('Property 14: Theme toggle round-trip', () => {
  storageData = {};
  ThemeController.init();
  const initialTheme = document.documentElement.getAttribute('data-theme') || 'light';
  
  ThemeController.toggle();
  const midTheme = document.documentElement.getAttribute('data-theme');
  assert(midTheme !== initialTheme, 'Theme toggle should flip theme');
  
  ThemeController.toggle();
  const endTheme = document.documentElement.getAttribute('data-theme');
  assert(endTheme === initialTheme, 'Second theme toggle should restore original theme');
});

test('Property 15: Theme persistence round-trip', () => {
  storageData = {};
  ThemeController.init();
  ThemeController.apply('dark');
  StorageService.set(KEYS.theme, 'dark');
  const persistedTheme = StorageService.get(KEYS.theme, DEFAULTS.theme);
  assert(persistedTheme === 'dark', 'Expected theme to be dark in storage');
});

test('Property 16: StorageService graceful degradation', () => {
  storageData = {};
  storageDisabled = true; // Make mockLocalStorage throw on access
  
  // Re-eval app.js under disabled storage condition to test IIFE boot warning
  const warningElement = document.getElementById('storage-warning');
  warningElement.hidden = true;
  
  // Reset the StorageService mock logic behavior:
  // Re-evaluating the app.js will construct a new IIFE under disabled conditions
  loadAppCode();
  
  assert(warningElement.hidden === false, 'Storage warning should be visible when storage fails');
  
  // Test fallback Map persistence
  StorageService.set('tempKey', 'tempVal');
  const val = StorageService.get('tempKey', null);
  assert(val === 'tempVal', `Expected Map fallback to return "tempVal", got "${val}"`);
  
  storageDisabled = false; // reset
});

// ─── Run Tests ──────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

console.log('Running Personal Dashboard Property Tests...\n');

// Load code first
try {
  loadAppCode();
} catch (e) {
  console.error('Failed to load/evaluate js/app.js:', e);
  process.exit(1);
}

for (const t of tests) {
  try {
    resetMockElements();
    storageData = {};
    storageDisabled = false;
    
    t.fn();
    console.log(`\x1b[32m✓\x1b[0m ${t.name}`);
    passed++;
  } catch (e) {
    console.log(`\x1b[31m✗\x1b[0m ${t.name}`);
    console.error(e.message);
    failed++;
  }
}

console.log(`\nResults: ${passed} passed, ${failed} failed.`);

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
