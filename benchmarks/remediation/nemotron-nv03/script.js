// Task Management Dashboard - Vanilla JS Implementation

// ===== Initial State & LocalStorage =====
const STORAGE_KEY = 'task-dashboard-v1';

const defaultState = {
  tasks: [],
  theme: 'light',
};

// Load from LocalStorage or use defaults
function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        tasks: parsed.tasks || [],
        theme: parsed.theme || 'light',
      };
    }
  } catch (e) {
    console.warn('Failed to load state from LocalStorage', e);
  }
  return { ...defaultState };
}

// Save to LocalStorage
function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state to LocalStorage', e);
  }
}

// ===== DOM Elements =====
const state = loadState();

const themeToggle = document.getElementById('themeToggle');
const taskForm = document.getElementById('taskForm');
const taskTitle = document.getElementById('taskTitle');
const taskPriority = document.getElementById('taskPriority');
const taskStatus = document.getElementById('taskStatus');
const taskId = document.getElementById('taskId');
const tasksList = document.getElementById('tasksList');
const emptyState = document.getElementById('emptyState');
const filterBtns = document.querySelectorAll('.filter-btn');
const totalTasksEl = document.getElementById('totalTasks');
const todoCountEl = document.getElementById('todoCount');
const inProgressCountEl = document.getElementById('inProgressCount');
const doneCountEl = document.getElementById('doneCount');

// ===== Filter State =====
let currentStatusFilter = 'all';
let currentPriorityFilter = 'all';

// ===== Initialize =====
function init() {
  applyTheme(state.theme);
  renderTasks(state.tasks);
  updateStats(state.tasks);
  setupEventListeners();
  updateFilters('all', 'all');
}

// ===== Theme Management =====
function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  state.theme = theme;

  const isDark = theme === 'dark';
  themeToggle.querySelector('.sun').style.display = isDark ? 'none' : 'block';
  themeToggle.querySelector('.moon').style.display = isDark ? 'block' : 'none';
}

// ===== Filter Management =====
function updateFilters(filter, priority) {
  // Update button states
  filterBtns.forEach(btn => {
    const isStatusBtn = btn.hasAttribute('data-filter');
    const isPriorityBtn = btn.hasAttribute('data-priority');

    if (isStatusBtn) {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    }
    if (isPriorityBtn) {
      btn.classList.toggle('active', btn.dataset.priority === priority);
    }
  });

  // Update filter state
  if (filter !== undefined) currentStatusFilter = filter;
  if (priority !== undefined) currentPriorityFilter = priority;

  // Filter tasks using current filter state
  const filteredTasks = state.tasks.filter(createTaskFilter());
  renderTasks(filteredTasks);
  // Always use all tasks for statistics (independent of filters)
  updateStats(state.tasks);
}

// Create task filter function using current filter state
function createTaskFilter() {
  return task => {
    const matchesStatus = currentStatusFilter === 'all' || task.status === currentStatusFilter;
    const matchesPriority = currentPriorityFilter === 'all' || task.priority === currentPriorityFilter;
    return matchesStatus && matchesPriority;
  };
}

// ===== Event Listeners =====
function setupEventListeners() {
  // Theme toggle
  themeToggle.addEventListener('click', toggleTheme);

  // Form submit
  taskForm.addEventListener('submit', handleTaskSubmit);

  // Filter buttons - handle status and priority separately
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.hasAttribute('data-filter')) {
        updateFilters(btn.dataset.filter, currentPriorityFilter);
      } else if (btn.hasAttribute('data-priority')) {
        updateFilters(currentStatusFilter, btn.dataset.priority);
      }
    });
  });

  // Form input click - hide validation error
  taskTitle.addEventListener('click', (e) => {
    e.stopPropagation();
  });
}

// ===== CRUD Operations =====
function handleTaskSubmit(e) {
  e.preventDefault();

  const title = taskTitle.value.trim();
  const priority = taskPriority.value;
  const status = taskStatus.value;
  const id = taskId.value;

  // Validation
  if (!title) {
    showValidationError(taskTitle, 'Task title is required');
    return;
  }

  // Hide error if it was shown
  hideValidationError(taskTitle);

  if (id) {
    // Update existing task
    updateTask(id, { title, priority, status });
    showFeedback('Task updated successfully', 'success');
  } else {
    // Create new task
    createTask({ title, priority, status });
    showFeedback('Task added successfully', 'success');
  }

  // Reset form
  taskForm.reset();
  taskId.value = '';
  taskTitle.focus();

  renderTasks(state.tasks);
  updateStats(state.tasks);
}

// Create new task
function createTask({ title, priority, status }) {
  const newTask = {
    id: Date.now().toString(),
    title,
    priority,
    status,
    createdAt: new Date().toISOString(),
  };

  state.tasks.push(newTask);
  saveState(state);
  renderTasks(state.tasks);
  updateStats(state.tasks);
}

// Update existing task
function updateTask(id, updatedData) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  Object.assign(task, updatedData);
  saveState(state);
  renderTasks(state.tasks);
  updateStats(state.tasks);
}

// Delete task with confirmation
function deleteTask(id) {
  if (confirm('Are you sure you want to delete this task?')) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveState(state);
    renderTasks(state.tasks);
    updateStats(state.tasks);
  }
}

// Toggle task status
function toggleTaskStatus(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    const statusOrder = { todo: 'in-progress', 'in-progress': 'done', done: 'todo' };
    task.status = statusOrder[task.status] || 'todo';
    saveState(state);
    renderTasks(state.tasks);
    updateStats(state.tasks);
  }
}

// Edit task
function editTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  taskTitle.value = task.title;
  taskPriority.value = task.priority;
  taskStatus.value = task.status;
  taskId.value = task.id;

  // Scroll to form
  taskForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== Statistics =====
function updateStats(tasks) {
  const total = tasks.length;
  const todo = tasks.filter(t => t.status === 'todo').length;
  const inProgress = tasks.filter(t => t.status === 'in-progress').length;
  const done = tasks.filter(t => t.status === 'done').length;

  totalTasksEl.textContent = total;
  todoCountEl.textContent = todo;
  inProgressCountEl.textContent = inProgress;
  doneCountEl.textContent = done;
}

// ===== Render Tasks =====
function renderTasks(tasks) {
  // Clear existing tasks
  tasksList.innerHTML = '';

  if (tasks.length === 0) {
    emptyState.style.display = 'block';
    tasksList.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';
  tasksList.style.display = 'grid';

  tasks.forEach(task => {
    const taskEl = document.createElement('div');
    taskEl.className = 'task-card';
    taskEl.setAttribute('data-status', task.status);
    taskEl.setAttribute('data-priority', task.priority);
    taskEl.setAttribute('data-id', task.id);

    const priorityClass = `priority-${task.priority}`;
    const statusClass = `status-${task.status}`;

    taskEl.innerHTML = `
      <span class="priority-badge ${priorityClass}" aria-hidden="true">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
      <h3 class="task-title" style="text-decoration: ${task.status === 'done' ? 'line-through' : 'none'};">
        ${escapeHtml(task.title)}
      </h3>
      <span class="status-badge ${statusClass}" aria-hidden="true">${task.status.charAt(0).toUpperCase() + task.status.slice(1)}</span>
      <div class="task-actions">
        <button class="task-action-btn task-edit-btn" data-id="${task.id}" aria-label="Edit task">
          ✎
        </button>
        <button class="task-action-btn task-delete-btn" data-id="${task.id}" aria-label="Delete task">
          ✕
        </button>
      </div>
    `;

    // Edit button
    taskEl.querySelector('.task-edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      editTask(task.id);
    });

    // Delete button
    taskEl.querySelector('.task-delete-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(task.id);
    });

    // Click on task to toggle status (but not on actions/badges)
    taskEl.addEventListener('click', (e) => {
      if (e.target.closest('.task-actions') || e.target.closest('.priority-badge') || e.target.closest('.status-badge')) {
        return;
      }
      toggleTaskStatus(task.id);
    });

    tasksList.appendChild(taskEl);
  });
}

// ===== Helper =====
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== Theme Toggle =====
function toggleTheme() {
  const newTheme = state.theme === 'light' ? 'dark' : 'light';
  applyTheme(newTheme);
  saveState({ ...state, theme: newTheme });
}

// ===== Validation Feedback =====
function showValidationError(input, message) {
  const group = input.parentElement;
  let error = group.querySelector('.validation-error');
  if (!error) {
    error = document.createElement('small');
    error.className = 'validation-error';
    error.style.color = '#e74c3c';
    error.style.fontSize = '0.75rem';
    error.style.marginTop = '4px';
    group.appendChild(error);
  }
  error.textContent = message;
}

function hideValidationError(input) {
  const group = input.parentElement;
  const error = group.querySelector('.validation-error');
  if (error) {
    error.remove();
  }
}

// Show feedback message
function showFeedback(message, type) {
  // Remove any existing feedback
  const existing = document.querySelector('.feedback-message');
  if (existing) existing.remove();

  const feedback = document.createElement('div');
  feedback.className = `feedback-message ${type}`;
  feedback.textContent = message;
  feedback.style.position = 'fixed';
  feedback.style.bottom = '20px';
  feedback.style.left = '50%';
  feedback.style.transform = 'translateX(-50%)';
  feedback.style.padding = '10px 20px';
  feedback.style.background = type === 'success' ? '#27ae60' : '#e74c3c';
  feedback.style.color = 'white';
  feedback.style.borderRadius = '8px';
  feedback.style.zIndex = '1000';
  feedback.style.boxShadow = '0 2px 10px rgba(0,0,0,0.15)';

  document.body.appendChild(feedback);

  setTimeout(() => {
    feedback.style.transition = 'opacity 0.3s ease';
    feedback.style.opacity = '0';
    setTimeout(() => feedback.remove(), 300);
  }, 3000);
}
