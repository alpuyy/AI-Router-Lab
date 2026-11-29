/* ============================================================
   TaskFlow — Application logic (vanilla JavaScript)
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Constants ---------- */
  var STORAGE_TASKS = "taskflow.tasks.v1";
  var STORAGE_THEME = "taskflow.theme.v1";
  var PRIORITIES = ["low", "medium", "high"];
  var STATUSES = ["todo", "inprogress", "done"];

  var PRIORITY_LABELS = { low: "Low", medium: "Medium", high: "High" };
  var STATUS_LABELS = { todo: "To Do", inprogress: "In Progress", done: "Done" };

  var TOAST_ICONS = {
    success: '<path d="M20 6L9 17l-5-5" />',
    error: '<circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 17h.01" />',
    info: '<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />'
  };

  /* ---------- DOM references ---------- */
  var root = document.documentElement;
  var themeToggle = document.getElementById("themeToggle");
  var addTaskBtn = document.getElementById("addTaskBtn");
  var todayLabel = document.getElementById("todayLabel");

  var statTotal = document.getElementById("statTotal");
  var statTodo = document.getElementById("statTodo");
  var statProgress = document.getElementById("statProgress");
  var statDone = document.getElementById("statDone");

  var searchInput = document.getElementById("searchInput");
  var clearSearch = document.getElementById("clearSearch");
  var statusFilter = document.getElementById("statusFilter");
  var priorityFilter = document.getElementById("priorityFilter");
  var clearFilters = document.getElementById("clearFilters");

  var taskList = document.getElementById("taskList");
  var visibleCount = document.getElementById("visibleCount");
  var filterSummary = document.getElementById("filterSummary");
  var emptyState = document.getElementById("emptyState");
  var emptyTitle = document.getElementById("emptyTitle");
  var emptyMessage = document.getElementById("emptyMessage");
  var emptyActionBtn = document.getElementById("emptyActionBtn");

  var taskModal = document.getElementById("taskModal");
  var taskForm = document.getElementById("taskForm");
  var taskModalTitle = document.getElementById("taskModalTitle");
  var taskModalSubtitle = document.getElementById("taskModalSubtitle");
  var saveTaskLabel = document.getElementById("saveTaskLabel");
  var titleInput = document.getElementById("taskTitle");
  var descriptionInput = document.getElementById("taskDescription");
  var priorityInput = document.getElementById("taskPriority");
  var statusInput = document.getElementById("taskStatus");
  var dueDateInput = document.getElementById("taskDueDate");
  var titleError = document.getElementById("titleError");
  var priorityError = document.getElementById("priorityError");
  var statusError = document.getElementById("statusError");

  var confirmModal = document.getElementById("confirmModal");
  var confirmMessage = document.getElementById("confirmMessage");
  var confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

  var toastContainer = document.getElementById("toastContainer");

  /* ---------- State ---------- */
  var tasks = [];
  var editingId = null;
  var pendingDeleteId = null;
  var lastFocusedElement = null;
  var storageWarningShown = false;

  /* ---------- Utilities ---------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function uid() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "task-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function isDateString(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-").map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.getFullYear() === parts[0] &&
      date.getMonth() === parts[1] - 1 &&
      date.getDate() === parts[2];
  }

  function normalizeTask(raw) {
    if (!raw || typeof raw !== "object") return null;
    var title = typeof raw.title === "string" ? raw.title.trim().slice(0, 120) : "";
    if (!title) return null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : uid(),
      title: title,
      description: typeof raw.description === "string" ? raw.description.slice(0, 600) : "",
      priority: PRIORITIES.indexOf(raw.priority) !== -1 ? raw.priority : "medium",
      status: STATUSES.indexOf(raw.status) !== -1 ? raw.status : "todo",
      dueDate: isDateString(raw.dueDate) ? raw.dueDate : "",
      createdAt: typeof raw.createdAt === "string" && !isNaN(Date.parse(raw.createdAt))
        ? raw.createdAt
        : new Date().toISOString()
    };
  }

  function readStoredTasks() {
    var raw;
    try {
      raw = window.localStorage.getItem(STORAGE_TASKS);
    } catch (err) {
      return [];
    }
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeTask).filter(Boolean);
    } catch (err) {
      return [];
    }
  }

  function persistTasks() {
    try {
      window.localStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks));
    } catch (err) {
      if (!storageWarningShown) {
        storageWarningShown = true;
        showToast("Tasks can't be saved in this browser. Changes will last until you close the page.", "error");
      }
    }
  }

  function getTheme() {
    try {
      return window.localStorage.getItem(STORAGE_THEME);
    } catch (err) {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_THEME, theme);
    } catch (err) {
      /* Theme still applies for this session. */
    }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    themeToggle.setAttribute("title", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function formatDate(isoString) {
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
    } catch (err) {
      return date.toLocaleDateString();
    }
  }

  function todayISO() {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  function formatDueDate(value) {
    var parts = value.split("-");
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    try {
      return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
    } catch (err) {
      return value;
    }
  }

  function toSearchText(text) {
    return String(text).toLowerCase();
  }

  /* ---------- Toast notifications ---------- */
  function showToast(message, type) {
    var kind = TOAST_ICONS[type] ? type : "info";
    var toast = el("div", "toast toast-" + kind);

    var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "2");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = TOAST_ICONS[kind];

    var messageEl = el("span", "toast-message", message);
    var closeBtn = el("button", "toast-close", "\u00d7");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Dismiss notification");

    toast.append(icon, messageEl, closeBtn);
    toastContainer.appendChild(toast);

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      toast.classList.add("is-leaving");
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }

    closeBtn.addEventListener("click", dismiss);
    window.setTimeout(dismiss, 3800);
  }

  /* ---------- Modal handling ---------- */
  function openModal(modal) {
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closeModal(modal) {
    modal.hidden = true;
    var anyOpen = !taskModal.hidden || !confirmModal.hidden;
    if (!anyOpen) document.body.classList.remove("modal-open");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function" && !anyOpen) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function clearValidation() {
    [
      { input: titleInput, error: titleError },
      { input: priorityInput, error: priorityError },
      { input: statusInput, error: statusError }
    ].forEach(function (field) {
      field.input.classList.remove("invalid");
      field.input.removeAttribute("aria-invalid");
      field.error.textContent = "";
    });
  }

  function openTaskModal(task) {
    clearValidation();
    taskForm.reset();
    editingId = task ? task.id : null;

    if (task) {
      taskModalTitle.textContent = "Edit Task";
      taskModalSubtitle.textContent = "Update the details and save your changes.";
      saveTaskLabel.textContent = "Save Changes";
      titleInput.value = task.title;
      descriptionInput.value = task.description;
      priorityInput.value = task.priority;
      statusInput.value = task.status;
      dueDateInput.value = task.dueDate;
    } else {
      taskModalTitle.textContent = "Create New Task";
      taskModalSubtitle.textContent = "Fill in the details below.";
      saveTaskLabel.textContent = "Save Task";
      priorityInput.value = "medium";
      statusInput.value = "todo";
    }

    openModal(taskModal);
    window.setTimeout(function () { titleInput.focus(); }, 30);
  }

  function validateForm() {
    clearValidation();
    var invalid = null;

    titleInput.value = titleInput.value.trim();
    if (!titleInput.value) {
      titleError.textContent = "A task title is required.";
      titleInput.classList.add("invalid");
      titleInput.setAttribute("aria-invalid", "true");
      invalid = invalid || titleInput;
    }
    if (PRIORITIES.indexOf(priorityInput.value) === -1) {
      priorityError.textContent = "Please choose a priority.";
      priorityInput.classList.add("invalid");
      priorityInput.setAttribute("aria-invalid", "true");
      invalid = invalid || priorityInput;
    }
    if (STATUSES.indexOf(statusInput.value) === -1) {
      statusError.textContent = "Please choose a status.";
      statusInput.classList.add("invalid");
      statusInput.setAttribute("aria-invalid", "true");
      invalid = invalid || statusInput;
    }
    if (dueDateInput.value && !isDateString(dueDateInput.value)) {
      dueDateInput.classList.add("invalid");
      invalid = invalid || dueDateInput;
    }

    if (invalid) {
      invalid.focus();
      showToast("Please fix the highlighted fields before saving.", "error");
      return false;
    }
    return true;
  }

  /* ---------- Rendering ---------- */
  function getVisibleTasks() {
    var query = toSearchText(searchInput.value.trim());
    var status = statusFilter.value;
    var priority = priorityFilter.value;

    return tasks
      .filter(function (task) {
        var matchesQuery = !query ||
          toSearchText(task.title).indexOf(query) !== -1 ||
          toSearchText(task.description).indexOf(query) !== -1;
        var matchesStatus = status === "all" || task.status === status;
        var matchesPriority = priority === "all" || task.priority === priority;
        return matchesQuery && matchesStatus && matchesPriority;
      })
      .sort(function (a, b) {
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
  }

  function renderStats() {
    var counts = { total: tasks.length, todo: 0, inprogress: 0, done: 0 };
    tasks.forEach(function (task) {
      if (counts[task.status] !== undefined) counts[task.status] += 1;
    });
    statTotal.textContent = counts.total;
    statTodo.textContent = counts.todo;
    statProgress.textContent = counts.inprogress;
    statDone.textContent = counts.done;
  }

  function makeBadge(kind, value) {
    var label = kind === "priority" ? PRIORITY_LABELS[value] : STATUS_LABELS[value];
    var badge = el("span", "badge " + kind + "-" + value);
    badge.appendChild(el("span", "badge-dot"));
    badge.appendChild(document.createTextNode(label));
    return badge;
  }

  function makeAction(action, label, svgPath) {
    var button = el("button", "task-action" + (action === "delete" ? " delete" : ""));
    button.type = "button";
    button.dataset.action = action;
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);

    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = svgPath;
    button.appendChild(svg);
    return button;
  }

  function makeDueElement(task) {
    if (!task.dueDate) return null;
    var item = el("span", "task-meta-item");
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />';
    item.appendChild(svg);

    var today = todayISO();
    var label = "Due " + formatDueDate(task.dueDate);
    if (task.status !== "done") {
      if (task.dueDate < today) {
        item.classList.add("due-warning");
        label = "Overdue · " + formatDueDate(task.dueDate);
      } else if (task.dueDate === today) {
        item.classList.add("due-today");
        label = "Due today";
      }
    }
    item.appendChild(document.createTextNode(label));
    return item;
  }

  function makeStatusSelect(task) {
    var select = el("select", "status-select");
    select.setAttribute("aria-label", "Change status of " + task.title);
    STATUSES.forEach(function (status) {
      var option = el("option", null, STATUS_LABELS[status]);
      option.value = status;
      if (status === task.status) option.selected = true;
      select.appendChild(option);
    });
    select.dataset.action = "status";
    return select;
  }

  function createTaskCard(task) {
    var card = el("article", "task-card");
    card.dataset.id = task.id;
    card.dataset.priority = task.priority;
    if (task.status === "done") card.classList.add("is-done");

    var top = el("div", "task-card-top");
    var badges = el("div", "task-badges");
    badges.appendChild(makeBadge("priority", task.priority));
    badges.appendChild(makeBadge("status", task.status));

    var actions = el("div", "task-actions");
    actions.appendChild(makeAction(
      "edit",
      "Edit task",
      '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z" />'
    ));
    actions.appendChild(makeAction(
      "delete",
      "Delete task",
      '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />'
    ));
    top.append(badges, actions);

    var title = el("h3", "task-title", task.title);
    var description = task.description
      ? el("p", "task-description", task.description)
      : null;

    var meta = el("div", "task-meta");
    var left = el("div", "task-badges");
    left.appendChild(el("span", "task-meta-item", "Added " + formatDate(task.createdAt)));
    var due = makeDueElement(task);
    if (due) left.appendChild(due);
    meta.append(left, makeStatusSelect(task));

    card.append(top, title);
    if (description) card.appendChild(description);
    card.appendChild(meta);
    return card;
  }

  function updateEmptyState(visibleTasks) {
    if (visibleTasks.length > 0) {
      emptyState.hidden = true;
      return;
    }

    emptyState.hidden = false;
    if (tasks.length === 0) {
      emptyTitle.textContent = "No tasks yet";
      emptyMessage.textContent = "Create your first task and start getting things done.";
      emptyActionBtn.textContent = "Create a task";
      emptyActionBtn.dataset.mode = "create";
    } else {
      emptyTitle.textContent = "No matching tasks";
      emptyMessage.textContent = "Nothing matches your current search or filters. Try adjusting them.";
      emptyActionBtn.textContent = "Clear filters";
      emptyActionBtn.dataset.mode = "reset";
    }
  }

  function updateFilterSummary(visibleTasks) {
    var hasFilters = Boolean(searchInput.value.trim()) || statusFilter.value !== "all" || priorityFilter.value !== "all";
    if (!hasFilters) {
      filterSummary.textContent = "Showing all tasks";
      return;
    }
    var total = tasks.length;
    filterSummary.textContent = "Showing " + visibleTasks.length + " of " + total + " task" + (total === 1 ? "" : "s");
  }

  function render() {
    var visibleTasks = getVisibleTasks();
    renderStats();

    taskList.textContent = "";
    visibleTasks.forEach(function (task) {
      taskList.appendChild(createTaskCard(task));
    });

    visibleCount.textContent = visibleTasks.length;
    clearSearch.hidden = searchInput.value.length === 0;
    updateFilterSummary(visibleTasks);
    updateEmptyState(visibleTasks);
  }

  /* ---------- CRUD operations ---------- */
  function saveTaskFromForm(event) {
    event.preventDefault();
    if (!validateForm()) return;

    var data = {
      title: titleInput.value.trim(),
      description: descriptionInput.value.trim(),
      priority: priorityInput.value,
      status: statusInput.value,
      dueDate: dueDateInput.value
    };

    if (editingId) {
      var index = tasks.findIndex(function (task) { return task.id === editingId; });
      if (index === -1) {
        showToast("That task no longer exists.", "error");
        closeModal(taskModal);
        render();
        return;
      }
      tasks[index] = Object.assign({}, tasks[index], data);
      persistTasks();
      render();
      closeModal(taskModal);
      showToast("Task updated successfully.", "success");
    } else {
      var task = Object.assign({ id: uid(), createdAt: new Date().toISOString() }, data);
      tasks.push(task);
      persistTasks();
      render();
      closeModal(taskModal);
      showToast("Task created successfully.", "success");
    }
    editingId = null;
  }

  function findTask(id) {
    return tasks.find(function (task) { return task.id === id; });
  }

  function requestDelete(id) {
    var task = findTask(id);
    if (!task) return;
    pendingDeleteId = id;
    confirmMessage.textContent = '"' + task.title + '" will be permanently removed. This action cannot be undone.';
    openModal(confirmModal);
    window.setTimeout(function () { confirmDeleteBtn.focus(); }, 30);
  }

  function confirmDelete() {
    if (!pendingDeleteId) return;
    var index = tasks.findIndex(function (task) { return task.id === pendingDeleteId; });
    if (index === -1) {
      showToast("That task no longer exists.", "error");
    } else {
      tasks.splice(index, 1);
      persistTasks();
      render();
      showToast("Task deleted successfully.", "success");
    }
    pendingDeleteId = null;
    closeModal(confirmModal);
  }

  function changeStatus(id, status) {
    if (STATUSES.indexOf(status) === -1) return;
    var task = findTask(id);
    if (!task || task.status === status) return;
    task.status = status;
    persistTasks();
    render();
    showToast("Status changed to " + STATUS_LABELS[status] + ".", "success");
  }

  function resetFilters() {
    searchInput.value = "";
    statusFilter.value = "all";
    priorityFilter.value = "all";
    render();
  }

  /* ---------- Event listeners ---------- */
  addTaskBtn.addEventListener("click", function () { openTaskModal(null); });

  emptyActionBtn.addEventListener("click", function () {
    if (emptyActionBtn.dataset.mode === "reset") {
      resetFilters();
    } else {
      openTaskModal(null);
    }
  });

  themeToggle.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    storeTheme(next);
  });

  searchInput.addEventListener("input", render);
  statusFilter.addEventListener("change", render);
  priorityFilter.addEventListener("change", render);
  clearFilters.addEventListener("click", function () {
    resetFilters();
    showToast("Filters reset.", "info");
  });
  clearSearch.addEventListener("click", function () {
    searchInput.value = "";
    render();
    searchInput.focus();
  });

  taskForm.addEventListener("submit", saveTaskFromForm);

  taskList.addEventListener("click", function (event) {
    var button = event.target.closest("[data-action]");
    if (!button || button.dataset.action === "status") return;
    var card = button.closest(".task-card");
    if (!card) return;
    var id = card.dataset.id;
    if (button.dataset.action === "edit") {
      var task = findTask(id);
      if (task) openTaskModal(task);
    } else if (button.dataset.action === "delete") {
      requestDelete(id);
    }
  });

  taskList.addEventListener("change", function (event) {
    var select = event.target;
    if (!select.matches("select[data-action='status']")) return;
    var card = select.closest(".task-card");
    if (card) changeStatus(card.dataset.id, select.value);
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (element) {
    element.addEventListener("click", function () { closeModal(taskModal); });
  });
  document.querySelectorAll("[data-close-confirm]").forEach(function (element) {
    element.addEventListener("click", function () {
      pendingDeleteId = null;
      closeModal(confirmModal);
    });
  });

  confirmDeleteBtn.addEventListener("click", confirmDelete);

  document.addEventListener("keydown", function (event) {
    var activeModal = !confirmModal.hidden ? confirmModal : (!taskModal.hidden ? taskModal : null);

    if (event.key === "Tab" && activeModal) {
      var focusable = activeModal.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      );
      var list = Array.prototype.filter.call(focusable, function (node) {
        return node.offsetParent !== null || node === document.activeElement;
      });
      if (list.length) {
        var first = list[0];
        var last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        } else if (!activeModal.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (event.key !== "Escape") return;
    if (!confirmModal.hidden) {
      pendingDeleteId = null;
      closeModal(confirmModal);
    } else if (!taskModal.hidden) {
      closeModal(taskModal);
    }
  });

  /* Re-open the create form if the user presses Enter in the search box. */
  searchInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      openTaskModal(null);
    }
  });

  /* ---------- Initialization ---------- */
  function init() {
    var storedTheme = getTheme();
    if (storedTheme === "dark" || storedTheme === "light") {
      applyTheme(storedTheme);
    } else {
      var prefersDark = false;
      try {
        prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      } catch (err) {
        prefersDark = false;
      }
      applyTheme(prefersDark ? "dark" : "light");
    }

    try {
      todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
      }).format(new Date());
    } catch (err) {
      todayLabel.textContent = "Stay organized and keep moving forward.";
    }

    tasks = readStoredTasks();
    render();
  }

  init();
})();
