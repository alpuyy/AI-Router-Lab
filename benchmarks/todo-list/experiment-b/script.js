// State Aplikasi
let tasks = JSON.parse(localStorage.getItem('todos')) || [];
let currentFilter = 'all';
let searchQuery = '';

// Selektor DOM
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const totalTasksEl = document.getElementById('total-tasks');
const activeTasksEl = document.getElementById('active-tasks');
const completedTasksEl = document.getElementById('completed-tasks');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.filter-btn');
const emptyState = document.getElementById('empty-state');
const clearCompletedBtn = document.getElementById('clear-completed');
const clearAllBtn = document.getElementById('clear-all');

// Simpan ke localStorage
function saveTasks() {
    localStorage.setItem('todos', JSON.stringify(tasks));
}

// Render Tampilan
function renderTasks() {
    // Filter tugas berdasarkan status dan pencarian
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.text.toLowerCase().includes(searchQuery.toLowerCase());
        if (currentFilter === 'active') return !task.completed && matchesSearch;
        if (currentFilter === 'completed') return task.completed && matchesSearch;
        return matchesSearch;
    });

    // Kosongkan list
    todoList.innerHTML = '';

    // Tampilkan empty state jika kosong
    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }

    // Buat elemen DOM untuk setiap tugas
    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `todo-item ${task.completed ? 'completed' : ''}`;
        li.setAttribute('data-id', task.id);

        li.innerHTML = `
            <div class="todo-left">
                <input type="checkbox" class="todo-checkbox" ${task.completed ? 'checked' : ''} onclick="toggleTask(${task.id})">
                <span class="todo-text">${escapeHtml(task.text)}</span>
            </div>
            <div class="todo-actions">
                <button class="action-icon-btn edit" onclick="editTaskPrompt(${task.id})" title="Edit Tugas">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="action-icon-btn delete" onclick="deleteTask(${task.id})" title="Hapus Tugas">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;

        todoList.appendChild(li);
    });

    updateStats();
}

// Update Statistik
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = total - completed;

    totalTasksEl.textContent = total;
    activeTasksEl.textContent = active;
    completedTasksEl.textContent = completed;
}

// Tambah Tugas
todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (!text) return;

    const newTask = {
        id: Date.now(),
        text: text,
        completed: false
    };

    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
    todoInput.value = '';
});

// Toggle Selesai/Belum
function toggleTask(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    saveTasks();
    renderTasks();
}

// Hapus Tugas Tunggal
function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
}

// Edit Tugas (Inline / Prompt Modern)
function editTaskPrompt(id) {
    const taskItem = document.querySelector(`li[data-id="${id}"]`);
    if (!taskItem) return;

    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const textSpan = taskItem.querySelector('.todo-text');
    const actionsDiv = taskItem.querySelector('.todo-actions');

    // Ubah text span menjadi input
    const inputEdit = document.createElement('input');
    inputEdit.type = 'text';
    inputEdit.className = 'todo-edit-input';
    inputEdit.value = task.text;

    textSpan.replaceWith(inputEdit);
    inputEdit.focus();

    // Sembunyikan aksi edit/hapus sementara
    actionsDiv.style.display = 'none';

    // Simpan saat tekan Enter atau blur
    const saveEdit = () => {
        const newText = inputEdit.value.trim();
        if (newText) {
            tasks = tasks.map(t => t.id === id ? { ...t, text: newText } : t);
            saveTasks();
        }
        renderTasks();
    };

    inputEdit.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') saveEdit();
        if (e.key === 'Escape') renderTasks();
    });

    inputEdit.addEventListener('blur', saveEdit);
}

// Filter Tugas
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.getAttribute('data-filter');
        renderTasks();
    });
});

// Pencarian Tugas
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTasks();
});

// Hapus Selesai
clearCompletedBtn.addEventListener('click', () => {
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    renderTasks();
});

// Hapus Semua
clearAllBtn.addEventListener('click', () => {
    if (tasks.length === 0) return;
    if (confirm('Apakah Anda yakin ingin menghapus semua tugas?')) {
        tasks = [];
        saveTasks();
        renderTasks();
    }
});

// Utility untuk keamanan XSS dasar
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Inisialisasi Pertama
renderTasks();
