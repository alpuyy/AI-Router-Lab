// State Management
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let searchQuery = '';
let editingTaskId = null;

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.filter-btn');
const statTotal = document.getElementById('stat-total');
const statActive = document.getElementById('stat-active');
const statCompleted = document.getElementById('stat-completed');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const clearAllBtn = document.getElementById('clear-all-btn');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editInput = document.getElementById('edit-input');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

// Initialize App
function init() {
    setupEventListeners();
    render();
}

// Event Listeners Setup
function setupEventListeners() {
    taskForm.addEventListener('submit', handleAddTask);
    searchInput.addEventListener('input', handleSearch);
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.getAttribute('data-filter');
            render();
        });
    });

    clearCompletedBtn.addEventListener('click', handleClearCompleted);
    clearAllBtn.addEventListener('click', handleClearAll);

    // Modal listeners
    editForm.addEventListener('submit', handleSaveEdit);
    cancelEditBtn.addEventListener('click', closeModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeModal();
    });
}

// Save to LocalStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Add Task
function handleAddTask(e) {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    const newTask = {
        id: Date.now().toString(),
        text: text,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    saveTasks();
    taskInput.value = '';
    render();
}

// Toggle Task Completion
function toggleTask(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    saveTasks();
    render();
}

// Delete Task
function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    render();
}

// Open Edit Modal
function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;
    editInput.value = task.text;
    editModal.classList.remove('hidden');
    editInput.focus();
}

// Close Modal
function closeModal() {
    editModal.classList.add('hidden');
    editingTaskId = null;
    editInput.value = '';
}

// Save Edited Task
function handleSaveEdit(e) {
    e.preventDefault();
    const newText = editInput.value.trim();
    if (!newText || !editingTaskId) return;

    tasks = tasks.map(task => {
        if (task.id === editingTaskId) {
            return { ...task, text: newText };
        }
        return task;
    });

    saveTasks();
    closeModal();
    render();
}

// Search Handler
function handleSearch(e) {
    searchQuery = e.target.value.toLowerCase().trim();
    render();
}

// Clear Completed Tasks
function handleClearCompleted() {
    if (!tasks.some(t => t.completed)) return;
    if (confirm('Apakah Anda yakin ingin menghapus semua tugas yang selesai?')) {
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        render();
    }
}

// Clear All Tasks
function handleClearAll() {
    if (tasks.length === 0) return;
    if (confirm('Apakah Anda yakin ingin menghapus seluruh tugas?')) {
        tasks = [];
        saveTasks();
        render();
    }
}

// Get Filtered & Searched Tasks
function getFilteredTasks() {
    return tasks.filter(task => {
        // Filter condition
        let matchesFilter = true;
        if (currentFilter === 'active') {
            matchesFilter = !task.completed;
        } else if (currentFilter === 'completed') {
            matchesFilter = task.completed;
        }

        // Search condition
        let matchesSearch = task.text.toLowerCase().includes(searchQuery);

        return matchesFilter && matchesSearch;
    });
}

// Update Statistics
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = total - completed;

    statTotal.textContent = total;
    statActive.textContent = active;
    statCompleted.textContent = completed;
}

// Render UI
function render() {
    updateStats();
    const filteredTasks = getFilteredTasks();

    taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        
        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            
            li.innerHTML = `
                <div class="task-content" onclick="toggleTask('${task.id}')">
                    <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} onclick="event.stopPropagation(); toggleTask('${task.id}')">
                    <span class="task-text">${escapeHtml(task.text)}</span>
                </div>
                <div class="task-actions">
                    <button class="action-btn edit-btn" title="Edit Tugas" onclick="openEditModal('${task.id}')">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-btn delete-btn" title="Hapus Tugas" onclick="deleteTask('${task.id}')">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><image></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                    </button>
                </div>
            `;
            
            taskList.appendChild(li);
        });
    }
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// Run Init on DOM Load
document.addEventListener('DOMContentLoaded', init);
