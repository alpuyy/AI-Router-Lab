const TASK_STORAGE_KEY = "taskflow.tasks";
const THEME_STORAGE_KEY = "taskflow.theme";

const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskStatus = document.getElementById("taskStatus");
const taskModal = document.getElementById("taskModal");
const modalTitle = document.getElementById("modalTitle");
const titleError = document.getElementById("titleError");
const taskFormOpenButton = document.getElementById("openTaskForm");
const taskFormCloseButton = document.getElementById("closeTaskForm");
const cancelTaskForm = document.getElementById("cancelTaskForm");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const taskFeedback = document.getElementById("taskFeedback");
const taskSearch = document.getElementById("taskSearch");
const statusFilter = document.getElementById("statusFilter");
const priorityFilter = document.getElementById("priorityFilter");
const statsGrid = document.getElementById("statsGrid");
const themeToggle = document.getElementById("themeToggle");
const deleteModal = document.getElementById("deleteModal");
const closeDeleteModal = document.getElementById("closeDeleteModal");
const cancelDelete = document.getElementById("cancelDelete");
const confirmDelete = document.getElementById("confirmDelete");
const deleteTaskTitle = document.getElementById("deleteTaskTitle");

const statuses = ["To Do", "In Progress", "Done"];
const priorities = ["Low", "Medium", "High"];
let tasks = loadTasks();
let editingTaskId = null;
let taskToDelete = null;

function loadTasks() {
  try {
    const storedTasks = JSON.parse(localStorage.getItem(TASK_STORAGE_KEY));
    return Array.isArray(storedTasks) ? storedTasks : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks));
}

function getTheme() {
  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  themeToggle.querySelector(".theme-label").textContent = theme === "dark" ? "Dark" : "Light";
}

function createTask(title, description, priority, status) {
  const timestamp = new Date().toISOString();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    title,
    description,
    priority,
    status,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function statusClass(status) {
  if (status === "To Do") {
    return "badge-status-ToDo";
  }
  if (status === "In Progress") {
    return "badge-status-InProgress";
  }
  return `badge-status-${status}`;
}

function renderStats() {
  const counts = Object.fromEntries(statuses.map((status) => [status, 0]));
  tasks.forEach((task) => {
    counts[task.status] = (counts[task.status] || 0) + 1;
  });

  statsGrid.innerHTML = statuses.map((status) => `
    <article class="stat-card">
      <p class="stat-label">${status}</p>
      <p class="stat-value">${counts[status]}</p>
    </article>
  `).join("");
}

function getFilteredTasks() {
  const searchTerm = taskSearch.value.trim().toLowerCase();
  const status = statusFilter.value;
  const priority = priorityFilter.value;

  return tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm) ||
      task.description.toLowerCase().includes(searchTerm);
    const matchesStatus = status === "all" || task.status === status;
    const matchesPriority = priority === "all" || task.priority === priority;
    return matchesSearch && matchesStatus && matchesPriority;
  });
}

function renderTasks() {
  const filteredTasks = getFilteredTasks();
  taskList.innerHTML = "";

  if (filteredTasks.length === 0) {
    taskList.innerHTML = `<p class="empty-state">${tasks.length === 0 ? "No tasks yet. Create your first task to get started." : "No tasks match your search or filters."}</p>`;
    emptyState.classList.add("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  filteredTasks.forEach((task) => {
    const card = document.createElement("article");
    card.className = `task-card${task.status === "Done" ? " is-done" : ""}`;
    card.dataset.taskId = task.id;
    card.dataset.priority = task.priority;

    const main = document.createElement("div");
    main.className = "task-main";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || "No description provided.";

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const statusBadge = document.createElement("span");
    statusBadge.className = `badge ${statusClass(task.status)}`;
    statusBadge.textContent = task.status;

    const priorityBadge = document.createElement("span");
    priorityBadge.className = `badge badge-priority-${task.priority}`;
    priorityBadge.textContent = `Priority: ${task.priority}`;

    meta.append(statusBadge, priorityBadge);
    main.append(title, description, meta);
    card.append(main);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.className = "btn";
    editButton.type = "button";
    editButton.dataset.id = task.id;
    editButton.textContent = "Edit";

    const deleteButton = document.createElement("button");
    deleteButton.className = "btn btn-danger";
    deleteButton.type = "button";
    deleteButton.dataset.id = task.id;
    deleteButton.textContent = "Delete";

    actions.append(editButton, deleteButton);
    card.append(actions);
    taskList.append(card);
  });
}

function openTaskFormForTask(task) {
  editingTaskId = task.id;
  taskFeedback.textContent = "";
  modalTitle.textContent = "Edit Task";
  taskTitle.value = task.title;
  taskDescription.value = task.description || "";
  taskPriority.value = task.priority;
  taskStatus.value = task.status;
  taskModal.classList.remove("hidden");
}

function openTaskModal() {
  editingTaskId = null;
  modalTitle.textContent = "Add Task";
  taskTitle.value = "";
  taskDescription.value = "";
  taskPriority.value = "Medium";
  taskStatus.value = "To Do";
  taskForm.reset();
  taskTitle.value = "";
  taskDescription.value = "";
  taskPriority.value = "Medium";
  taskStatus.value = "To Do";
  taskModal.classList.remove("hidden");
}

function closeTaskForm() {
  taskModal.classList.add("hidden");
  editingTaskId = null;
}

function validateTaskForm() {
  const isValid = taskTitle.value.trim().length > 0;
  taskTitle.classList.toggle("invalid", !isValid);
  titleError.textContent = isValid ? "" : "Task title is required.";
  taskTitle.setAttribute("aria-invalid", String(!isValid));
  return isValid;
}

function submitTask(event) {
  event.preventDefault();
  if (!validateTaskForm()) {
    taskFeedback.textContent = "Please enter a task title.";
    taskFeedback.classList.add("error");
    taskTitle.focus();
    return;
  }

  taskFeedback.textContent = editingTaskId ? "Task updated successfully." : "Task created successfully.";
  taskFeedback.classList.remove("error");

  const taskData = {
    title: taskTitle.value.trim(),
    description: taskDescription.value.trim(),
    priority: taskPriority.value,
    status: taskStatus.value,
  };

  if (editingTaskId) {
    const task = tasks.find((item) => item.id === editingTaskId);
    if (task) {
      Object.assign(task, taskData, { updatedAt: new Date().toISOString() });
    }
  } else {
    tasks.push(createTask(taskData.title, taskData.description, taskData.priority, taskData.status));
  }

  saveTasks();
  closeTaskForm();
  renderTasks();
  renderStats();
}

function confirmTaskDeletion() {
  if (!taskToDelete) {
    return;
  }
  tasks = tasks.filter((task) => task.id !== taskToDelete.id);
  taskToDelete = null;
  saveTasks();
  deleteModal.classList.add("hidden");
  renderTasks();
  renderStats();
}

taskFormOpenButton.addEventListener("click", openTaskModal);
taskFormCloseButton.addEventListener("click", closeTaskForm);
cancelTaskForm.addEventListener("click", closeTaskForm);
taskForm.addEventListener("submit", submitTask);
taskTitle.addEventListener("input", () => {
  if (taskTitle.value.trim().length > 0) {
    titleError.textContent = "";
    taskFeedback.textContent = "";
  }
});

taskList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (!button) {
    return;
  }
  const task = tasks.find((item) => item.id === button.dataset.id);
  if (button.classList.contains("btn-danger")) {
    taskToDelete = task;
    deleteTaskTitle.textContent = task?.title || "";
    deleteModal.classList.remove("hidden");
  } else if (task) {
    openTaskFormForTask(task);
  }
});

closeDeleteModal.addEventListener("click", () => deleteModal.classList.add("hidden"));
cancelDelete.addEventListener("click", () => deleteModal.classList.add("hidden"));
confirmDelete.addEventListener("click", confirmTaskDeletion);
deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) {
    deleteModal.classList.add("hidden");
  }
});

taskSearch.addEventListener("input", renderTasks);
statusFilter.addEventListener("change", renderTasks);
priorityFilter.addEventListener("change", renderTasks);

themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

taskForm.addEventListener("reset", () => {
  titleError.textContent = "";
  taskFeedback.textContent = "";
});

function init() {
  applyTheme(getTheme());
  renderStats();
  renderTasks();
}

init();
