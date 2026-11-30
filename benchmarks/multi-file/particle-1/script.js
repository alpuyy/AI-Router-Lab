(() => {
  "use strict";

  const TASKS_STORAGE_KEY = "taskflow.tasks.v1";
  const THEME_STORAGE_KEY = "taskflow.theme.v1";

  const STATUS_META = {
    todo: { label: "To Do" },
    progress: { label: "In Progress" },
    done: { label: "Done" }
  };

  const PRIORITY_META = {
    low: { label: "Low", weight: 1 },
    medium: { label: "Medium", weight: 2 },
    high: { label: "High", weight: 3 }
  };

  const state = {
    tasks: [],
    filters: {
      query: "",
      status: "all",
      priority: "all"
    },
    sort: "newest",
    editingId: null,
    pendingDeleteId: null
  };

  const elements = {
    root: document.documentElement,
    themeColorMeta: document.getElementById("themeColorMeta"),
    themeToggle: document.getElementById("themeToggle"),
    newTaskBtn: document.getElementById("newTaskBtn"),
    greeting: document.getElementById("greeting"),
    todayDate: document.getElementById("todayDate"),
    statTotal: document.getElementById("statTotal"),
    statTodo: document.getElementById("statTodo"),
    statProgress: document.getElementById("statProgress"),
    statDone: document.getElementById("statDone"),
    statDoneNote: document.getElementById("statDoneNote"),
    statTotalBar: document.getElementById("statTotalBar"),
    statTodoBar: document.getElementById("statTodoBar"),
    statProgressBar: document.getElementById("statProgressBar"),
    statDoneBar: document.getElementById("statDoneBar"),
    taskCountBadge: document.getElementById("taskCountBadge"),
    resultsSummary: document.getElementById("resultsSummary"),
    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    statusFilter: document.getElementById("statusFilter"),
    priorityFilter: document.getElementById("priorityFilter"),
    sortSelect: document.getElementById("sortSelect"),
    clearFiltersBtn: document.getElementById("clearFiltersBtn"),
    taskList: document.getElementById("taskList"),
    emptyState: document.getElementById("emptyState"),
    emptyIconUse: document.getElementById("emptyIconUse"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyText: document.getElementById("emptyText"),
    emptyActionBtn: document.getElementById("emptyActionBtn"),
    emptyActionIcon: document.getElementById("emptyActionIcon"),
    emptyActionLabel: document.getElementById("emptyActionLabel"),
    taskTemplate: document.getElementById("taskTemplate"),
    taskDialog: document.getElementById("taskDialog"),
    taskForm: document.getElementById("taskForm"),
    formTitle: document.getElementById("formTitle"),
    taskTitle: document.getElementById("taskTitle"),
    taskDescription: document.getElementById("taskDescription"),
    taskPriority: document.getElementById("taskPriority"),
    taskStatus: document.getElementById("taskStatus"),
    taskDueDate: document.getElementById("taskDueDate"),
    titleCount: document.getElementById("titleCount"),
    descriptionCount: document.getElementById("descriptionCount"),
    titleError: document.getElementById("titleError"),
    saveTaskBtn: document.getElementById("saveTaskBtn"),
    saveTaskLabel: document.getElementById("saveTaskLabel"),
    closeTaskDialogBtn: document.getElementById("closeTaskDialogBtn"),
    cancelTaskBtn: document.getElementById("cancelTaskBtn"),
    deleteDialog: document.getElementById("deleteDialog"),
    deleteTaskName: document.getElementById("deleteTaskName"),
    cancelDeleteBtn: document.getElementById("cancelDeleteBtn"),
    confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),
    toastRegion: document.getElementById("toastRegion")
  };

  const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

  init();

  function init() {
    state.tasks = loadTasks();
    initializeTheme();
    updateDateLabels();
    bindEvents();
    renderApp();
  }

  function bindEvents() {
    elements.themeToggle.addEventListener("click", toggleTheme);
    elements.newTaskBtn.addEventListener("click", () => openTaskForm());
    elements.emptyActionBtn.addEventListener("click", handleEmptyAction);

    elements.searchInput.addEventListener("input", () => {
      state.filters.query = elements.searchInput.value;
      renderApp();
    });

    elements.searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && elements.searchInput.value) {
        clearSearch();
      }
    });

    elements.clearSearchBtn.addEventListener("click", clearSearch);
    elements.statusFilter.addEventListener("change", () => {
      state.filters.status = elements.statusFilter.value;
      renderApp();
    });
    elements.priorityFilter.addEventListener("change", () => {
      state.filters.priority = elements.priorityFilter.value;
      renderApp();
    });
    elements.sortSelect.addEventListener("change", () => {
      state.sort = elements.sortSelect.value;
      renderApp();
    });
    elements.clearFiltersBtn.addEventListener("click", clearFilters);

    elements.taskList.addEventListener("click", handleTaskListClick);
    elements.taskList.addEventListener("change", handleTaskListChange);

    elements.taskForm.addEventListener("submit", handleTaskSubmit);
    elements.taskTitle.addEventListener("input", handleTitleInput);
    elements.taskDescription.addEventListener("input", updateCharacterCounts);
    elements.closeTaskDialogBtn.addEventListener("click", closeTaskForm);
    elements.cancelTaskBtn.addEventListener("click", closeTaskForm);
    elements.taskDialog.addEventListener("close", resetTaskForm);
    elements.taskDialog.addEventListener("click", handleDialogBackdropClick);

    elements.cancelDeleteBtn.addEventListener("click", closeDeleteDialog);
    elements.confirmDeleteBtn.addEventListener("click", deletePendingTask);
    elements.deleteDialog.addEventListener("close", () => {
      state.pendingDeleteId = null;
    });
    elements.deleteDialog.addEventListener("click", handleDialogBackdropClick);

    if (systemThemeQuery.addEventListener) {
      systemThemeQuery.addEventListener("change", (event) => {
        if (!getStoredTheme()) {
          applyTheme(event.matches ? "dark" : "light", false);
        }
      });
    }
  }

  function loadTasks() {
    const stored = readStorage(TASKS_STORAGE_KEY);
    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) {
        return [];
      }

      const seenIds = new Set();
      return parsed.reduce((tasks, rawTask) => {
        const task = normalizeTask(rawTask);
        if (!task) {
          return tasks;
        }
        if (seenIds.has(task.id)) {
          task.id = createId();
        }
        seenIds.add(task.id);
        tasks.push(task);
        return tasks;
      }, []);
    } catch {
      return [];
    }
  }

  function normalizeTask(rawTask) {
    if (!rawTask || typeof rawTask !== "object") {
      return null;
    }

    const title = typeof rawTask.title === "string" ? rawTask.title.trim().slice(0, 80) : "";
    if (!title) {
      return null;
    }

    const now = new Date().toISOString();
    return {
      id: typeof rawTask.id === "string" && rawTask.id ? rawTask.id : createId(),
      title,
      description: typeof rawTask.description === "string" ? rawTask.description.trim().slice(0, 280) : "",
      priority: isKnownKey(PRIORITY_META, rawTask.priority) ? rawTask.priority : "medium",
      status: isKnownKey(STATUS_META, rawTask.status) ? rawTask.status : "todo",
      dueDate: isDateOnlyString(rawTask.dueDate) ? rawTask.dueDate : null,
      createdAt: isIsoDate(rawTask.createdAt) ? rawTask.createdAt : now,
      updatedAt: isIsoDate(rawTask.updatedAt) ? rawTask.updatedAt : now
    };
  }

  function persistTasks() {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state.tasks));
      return true;
    } catch {
      showToast("Your changes could not be saved. Browser storage may be unavailable or full.", "error");
      return false;
    }
  }

  function initializeTheme() {
    const storedTheme = getStoredTheme();
    const initialTheme = storedTheme || (systemThemeQuery.matches ? "dark" : "light");
    applyTheme(initialTheme, false);
  }

  function getStoredTheme() {
    const storedTheme = readStorage(THEME_STORAGE_KEY);
    return storedTheme === "light" || storedTheme === "dark" ? storedTheme : null;
  }

  function applyTheme(theme, shouldPersist) {
    elements.root.dataset.theme = theme;
    elements.themeToggle.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} mode`);
    elements.themeToggle.title = `Switch to ${theme === "dark" ? "light" : "dark"} mode`;
    elements.themeColorMeta.setAttribute("content", theme === "dark" ? "#0c0f16" : "#f5f7fb");

    if (shouldPersist) {
      writeStorage(THEME_STORAGE_KEY, theme);
    }
  }

  function toggleTheme() {
    const nextTheme = elements.root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme, true);
  }

  function updateDateLabels() {
    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    elements.greeting.textContent = greeting;
    elements.todayDate.textContent = new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric"
    }).format(now);
  }

  function handleEmptyAction() {
    if (hasActiveFilters()) {
      clearFilters();
      return;
    }
    openTaskForm();
  }

  function clearSearch() {
    state.filters.query = "";
    elements.searchInput.value = "";
    renderApp();
    elements.searchInput.focus();
  }

  function clearFilters() {
    state.filters = { query: "", status: "all", priority: "all" };
    elements.searchInput.value = "";
    elements.statusFilter.value = "all";
    elements.priorityFilter.value = "all";
    renderApp();
    elements.searchInput.focus();
  }

  function hasActiveFilters() {
    return Boolean(
      state.filters.query.trim() ||
      state.filters.status !== "all" ||
      state.filters.priority !== "all"
    );
  }

  function getVisibleTasks() {
    const query = state.filters.query.trim().toLocaleLowerCase();
    const filtered = state.tasks.filter((task) => {
      const matchesQuery = !query ||
        task.title.toLocaleLowerCase().includes(query) ||
        task.description.toLocaleLowerCase().includes(query);
      const matchesStatus = state.filters.status === "all" || task.status === state.filters.status;
      const matchesPriority = state.filters.priority === "all" || task.priority === state.filters.priority;
      return matchesQuery && matchesStatus && matchesPriority;
    });

    return sortTasks(filtered);
  }

  function sortTasks(tasks) {
    const sorted = [...tasks];

    sorted.sort((a, b) => {
      if (state.sort === "oldest") {
        return dateValue(a.createdAt) - dateValue(b.createdAt);
      }
      if (state.sort === "priority") {
        return PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight ||
          dateValue(b.createdAt) - dateValue(a.createdAt);
      }
      if (state.sort === "due") {
        if (a.dueDate && b.dueDate) {
          return dateOnlyValue(a.dueDate) - dateOnlyValue(b.dueDate) ||
            dateValue(b.createdAt) - dateValue(a.createdAt);
        }
        if (a.dueDate) {
          return -1;
        }
        if (b.dueDate) {
          return 1;
        }
        return dateValue(b.createdAt) - dateValue(a.createdAt);
      }
      return dateValue(b.createdAt) - dateValue(a.createdAt);
    });

    return sorted;
  }

  function renderApp() {
    const visibleTasks = getVisibleTasks();
    updateStatistics();
    renderTaskList(visibleTasks);
    updateToolbarState(visibleTasks);
  }

  function updateStatistics() {
    const counts = { todo: 0, progress: 0, done: 0 };
    state.tasks.forEach((task) => {
      counts[task.status] += 1;
    });

    const total = state.tasks.length;
    const completion = total ? Math.round((counts.done / total) * 100) : 0;

    elements.statTotal.textContent = String(total);
    elements.statTodo.textContent = String(counts.todo);
    elements.statProgress.textContent = String(counts.progress);
    elements.statDone.textContent = String(counts.done);
    elements.statDoneNote.textContent = `${completion}% completion`;

    elements.statTotalBar.style.width = total ? "100%" : "0%";
    elements.statTodoBar.style.width = total ? `${(counts.todo / total) * 100}%` : "0%";
    elements.statProgressBar.style.width = total ? `${(counts.progress / total) * 100}%` : "0%";
    elements.statDoneBar.style.width = total ? `${(counts.done / total) * 100}%` : "0%";
  }

  function renderTaskList(visibleTasks) {
    elements.taskList.replaceChildren();

    if (visibleTasks.length === 0) {
      elements.taskList.hidden = true;
      renderEmptyState();
      return;
    }

    elements.emptyState.hidden = true;
    elements.taskList.hidden = false;
    const fragment = document.createDocumentFragment();

    visibleTasks.forEach((task) => {
      const card = elements.taskTemplate.content.firstElementChild.cloneNode(true);
      const title = card.querySelector(".task-title");
      const description = card.querySelector(".task-description");
      const priorityBadge = card.querySelector(".priority-badge");
      const statusControl = card.querySelector(".status-control");
      const statusSelect = card.querySelector(".quick-status");
      const completeToggle = card.querySelector(".complete-toggle");
      const dueBadge = card.querySelector(".due-badge");
      const dueText = card.querySelector(".due-text");
      const editButton = card.querySelector('[data-action="edit"]');
      const deleteButton = card.querySelector('[data-action="delete"]');
      const isComplete = task.status === "done";

      card.dataset.id = task.id;
      card.classList.toggle("is-complete", isComplete);
      title.textContent = task.title;

      if (task.description) {
        description.textContent = task.description;
      } else {
        description.hidden = true;
      }

      priorityBadge.textContent = PRIORITY_META[task.priority].label;
      priorityBadge.classList.add(`priority-${task.priority}`);
      priorityBadge.title = `${PRIORITY_META[task.priority].label} priority`;

      statusControl.classList.add(`status-${task.status}`);
      statusSelect.value = task.status;
      statusSelect.setAttribute("aria-label", `Status for ${task.title}`);

      if (task.dueDate) {
        const dueInfo = getDueInfo(task);
        dueBadge.hidden = false;
        dueText.textContent = dueInfo.label;
        dueBadge.classList.toggle("is-overdue", dueInfo.overdue);
        dueBadge.title = dueInfo.fullDate;
      }

      completeToggle.setAttribute("aria-pressed", String(isComplete));
      completeToggle.setAttribute(
        "aria-label",
        isComplete ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`
      );
      editButton.setAttribute("aria-label", `Edit task: ${task.title}`);
      deleteButton.setAttribute("aria-label", `Delete task: ${task.title}`);

      fragment.appendChild(card);
    });

    elements.taskList.appendChild(fragment);
  }

  function renderEmptyState() {
    const filtersActive = hasActiveFilters();
    elements.emptyState.hidden = false;

    if (state.tasks.length === 0 && !filtersActive) {
      elements.emptyIconUse.setAttribute("href", "#icon-inbox");
      elements.emptyTitle.textContent = "Your workspace is clear";
      elements.emptyText.textContent = "Create your first task to start organizing your day.";
      elements.emptyActionLabel.textContent = "Create a task";
      elements.emptyActionIcon.setAttribute("href", "#icon-plus");
    } else {
      elements.emptyIconUse.setAttribute("href", "#icon-search");
      elements.emptyTitle.textContent = "No matching tasks";
      elements.emptyText.textContent = "Try a different keyword or reset your filters to see everything again.";
      elements.emptyActionLabel.textContent = "Clear filters";
      elements.emptyActionIcon.setAttribute("href", "#icon-x");
    }
  }

  function updateToolbarState(visibleTasks) {
    const total = state.tasks.length;
    const filtersActive = hasActiveFilters();

    elements.taskCountBadge.textContent = String(visibleTasks.length);
    elements.clearFiltersBtn.disabled = !filtersActive;
    elements.clearSearchBtn.hidden = !state.filters.query;

    if (total === 0) {
      elements.resultsSummary.textContent = "No tasks yet";
    } else if (visibleTasks.length === 0) {
      elements.resultsSummary.textContent = "No tasks match the current filters";
    } else if (filtersActive) {
      elements.resultsSummary.textContent = `Showing ${visibleTasks.length} of ${total} task${total === 1 ? "" : "s"}`;
    } else {
      elements.resultsSummary.textContent = `${total} task${total === 1 ? "" : "s"} in your workspace`;
    }
  }

  function openTaskForm(task = null) {
    elements.taskForm.reset();
    clearTitleError();
    state.editingId = task ? task.id : null;

    elements.formTitle.textContent = task ? "Edit task" : "Create a task";
    elements.saveTaskLabel.textContent = task ? "Save changes" : "Create task";
    elements.taskTitle.value = task ? task.title : "";
    elements.taskDescription.value = task ? task.description : "";
    elements.taskPriority.value = task ? task.priority : "medium";
    elements.taskStatus.value = task ? task.status : "todo";
    elements.taskDueDate.value = task && task.dueDate ? task.dueDate : "";
    updateCharacterCounts();

    if (!elements.taskDialog.open) {
      elements.taskDialog.showModal();
    }

    requestAnimationFrame(() => {
      elements.taskTitle.focus();
      elements.taskDialog.querySelector(".modal-body").scrollTop = 0;
    });
  }

  function closeTaskForm() {
    if (elements.taskDialog.open) {
      elements.taskDialog.close();
    }
  }

  function resetTaskForm() {
    state.editingId = null;
    elements.taskForm.reset();
    clearTitleError();
    elements.taskPriority.value = "medium";
    elements.taskStatus.value = "todo";
    updateCharacterCounts();
  }

  function handleDialogBackdropClick(event) {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
    }
  }

  function handleTitleInput() {
    updateCharacterCounts();
    if (elements.taskTitle.value.trim()) {
      clearTitleError();
    }
  }

  function updateCharacterCounts() {
    elements.titleCount.textContent = `${elements.taskTitle.value.length}/80`;
    elements.descriptionCount.textContent = `${elements.taskDescription.value.length}/280`;
  }

  function showTitleError(message) {
    elements.titleError.textContent = message;
    elements.titleError.hidden = false;
    elements.taskTitle.classList.add("is-invalid");
    elements.taskTitle.setAttribute("aria-invalid", "true");
  }

  function clearTitleError() {
    elements.titleError.hidden = true;
    elements.titleError.textContent = "";
    elements.taskTitle.classList.remove("is-invalid");
    elements.taskTitle.removeAttribute("aria-invalid");
  }

  function validateTaskForm() {
    const title = elements.taskTitle.value.trim();
    if (!title) {
      showTitleError("Please enter a task title.");
      elements.taskTitle.focus();
      return false;
    }
    if (title.length > 80) {
      showTitleError("Task titles cannot exceed 80 characters.");
      elements.taskTitle.focus();
      return false;
    }
    clearTitleError();
    return true;
  }

  function handleTaskSubmit(event) {
    event.preventDefault();
    if (!validateTaskForm()) {
      return;
    }

    const now = new Date().toISOString();
    const isEditing = Boolean(state.editingId);
    const taskId = state.editingId || createId();
    const priority = isKnownKey(PRIORITY_META, elements.taskPriority.value)
      ? elements.taskPriority.value
      : "medium";
    const status = isKnownKey(STATUS_META, elements.taskStatus.value)
      ? elements.taskStatus.value
      : "todo";
    const dueDate = isDateOnlyString(elements.taskDueDate.value) ? elements.taskDueDate.value : null;
    const taskData = {
      title: elements.taskTitle.value.trim(),
      description: elements.taskDescription.value.trim(),
      priority,
      status,
      dueDate
    };

    if (isEditing) {
      const taskIndex = state.tasks.findIndex((task) => task.id === state.editingId);
      if (taskIndex === -1) {
        closeTaskForm();
        showToast("That task could not be found.", "error");
        return;
      }
      state.tasks[taskIndex] = {
        ...state.tasks[taskIndex],
        ...taskData,
        updatedAt: now
      };
    } else {
      state.tasks.push({
        id: taskId,
        ...taskData,
        createdAt: now,
        updatedAt: now
      });
    }

    const persisted = persistTasks();
    closeTaskForm();
    renderApp();
    if (persisted) {
      announceTaskChange(taskId, isEditing ? "updated" : "created");
    }
  }

  function announceTaskChange(taskId, action) {
    const visible = getVisibleTasks().some((task) => task.id === taskId);
    const baseMessage = action === "created" ? "Task created successfully." : "Task updated successfully.";
    if (visible) {
      showToast(baseMessage, "success");
    } else {
      showToast(`${baseMessage} It is hidden by your current filters.`, "info");
    }
  }

  function handleTaskListClick(event) {
    const actionButton = event.target.closest("button[data-action]");
    if (!actionButton) {
      return;
    }

    const card = actionButton.closest(".task-card");
    const task = card ? getTaskById(card.dataset.id) : null;
    if (!task) {
      return;
    }

    if (actionButton.dataset.action === "toggle") {
      const nextStatus = task.status === "done" ? "todo" : "done";
      updateTaskStatus(task.id, nextStatus, "toggle");
    } else if (actionButton.dataset.action === "edit") {
      openTaskForm(task);
    } else if (actionButton.dataset.action === "delete") {
      openDeleteDialog(task);
    }
  }

  function handleTaskListChange(event) {
    if (!event.target.matches(".quick-status")) {
      return;
    }

    const card = event.target.closest(".task-card");
    if (!card) {
      return;
    }

    updateTaskStatus(card.dataset.id, event.target.value, "status-select");
  }

  function updateTaskStatus(taskId, nextStatus, source) {
    const task = getTaskById(taskId);
    if (!task || !isKnownKey(STATUS_META, nextStatus) || task.status === nextStatus) {
      return;
    }

    task.status = nextStatus;
    task.updatedAt = new Date().toISOString();
    const persisted = persistTasks();
    renderApp();

    const selector = source === "status-select" ? ".quick-status" : ".complete-toggle";
    focusTaskControl(taskId, selector);

    if (!persisted) {
      return;
    }

    if (nextStatus === "done") {
      showToast("Task marked as done.", "success");
    } else {
      showToast(`Task moved to ${STATUS_META[nextStatus].label}.`, "info");
    }
  }

  function focusTaskControl(taskId, selector) {
    const card = Array.from(elements.taskList.querySelectorAll(".task-card"))
      .find((item) => item.dataset.id === taskId);
    if (card) {
      card.querySelector(selector)?.focus();
    }
  }

  function openDeleteDialog(task) {
    state.pendingDeleteId = task.id;
    elements.deleteTaskName.textContent = task.title;
    if (!elements.deleteDialog.open) {
      elements.deleteDialog.showModal();
    }
    requestAnimationFrame(() => elements.cancelDeleteBtn.focus());
  }

  function closeDeleteDialog() {
    if (elements.deleteDialog.open) {
      elements.deleteDialog.close();
    }
  }

  function deletePendingTask() {
    const taskId = state.pendingDeleteId;
    const task = taskId ? getTaskById(taskId) : null;
    if (!task) {
      closeDeleteDialog();
      return;
    }

    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    const persisted = persistTasks();
    closeDeleteDialog();
    renderApp();
    if (persisted) {
      showToast("Task deleted.", "success");
    }
  }

  function getTaskById(taskId) {
    return state.tasks.find((task) => task.id === taskId) || null;
  }

  function getDueInfo(task) {
    const due = dateFromDateOnly(task.dueDate);
    const today = startOfToday();
    const diffDays = Math.round((due - today) / 86400000);
    const formatter = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: due.getFullYear() === today.getFullYear() ? undefined : "numeric"
    });
    const formattedDate = formatter.format(due);
    const isOverdue = diffDays < 0 && task.status !== "done";

    if (diffDays === 0) {
      return { label: "Due today", fullDate: formattedDate, overdue: false };
    }
    if (diffDays === 1) {
      return { label: "Due tomorrow", fullDate: formattedDate, overdue: false };
    }
    if (diffDays === -1) {
      return {
        label: isOverdue ? "Overdue · yesterday" : "Due yesterday",
        fullDate: formattedDate,
        overdue: isOverdue
      };
    }
    if (isOverdue) {
      return { label: `Overdue · ${formattedDate}`, fullDate: formattedDate, overdue: true };
    }
    return { label: `Due ${formattedDate}`, fullDate: formattedDate, overdue: false };
  }

  function showToast(message, type = "success") {
    const validType = ["success", "info", "error"].includes(type) ? type : "success";
    const toast = document.createElement("div");
    const iconId = validType === "error" ? "#icon-alert-circle" : validType === "info" ? "#icon-info" : "#icon-check-circle";

    toast.className = `toast toast-${validType}`;
    toast.setAttribute("role", "status");
    toast.innerHTML = `
      <span class="toast-icon" aria-hidden="true"><svg class="icon"><use href="${iconId}"></use></svg></span>
      <span class="toast-message"></span>
    `;
    toast.querySelector(".toast-message").textContent = message;
    elements.toastRegion.appendChild(toast);

    while (elements.toastRegion.children.length > 3) {
      elements.toastRegion.firstElementChild.remove();
    }

    window.setTimeout(() => {
      toast.classList.add("is-leaving");
      window.setTimeout(() => toast.remove(), 190);
    }, 3400);
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function isKnownKey(collection, key) {
    return Object.prototype.hasOwnProperty.call(collection, key);
  }

  function isDateOnlyString(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return !Number.isNaN(date.getTime()) &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day;
  }

  function isIsoDate(value) {
    return typeof value === "string" && !Number.isNaN(Date.parse(value));
  }

  function dateValue(value) {
    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  function dateOnlyValue(value) {
    return dateFromDateOnly(value).getTime();
  }

  function dateFromDateOnly(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function startOfToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }
})();
