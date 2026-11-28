document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoList = document.getElementById('todo-list');
    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const clearCompletedBtn = document.getElementById('clear-completed');
    const emptyState = document.getElementById('empty-state');
    const dateDisplay = document.getElementById('date-display');
    
    const statTotal = document.getElementById('stat-total');
    const statActive = document.getElementById('stat-active');
    const statCompleted = document.getElementById('stat-completed');

    // State Management
    let todos = JSON.parse(localStorage.getItem('todos')) || [];
    let currentFilter = 'all';
    let searchQuery = '';

    // Display Current Date in Indonesian
    function updateDateDisplay() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const today = new Date();
        dateDisplay.textContent = today.toLocaleDateString('id-ID', options);
    }

    // Save to LocalStorage
    function saveTodos() {
        localStorage.setItem('todos', JSON.stringify(todos));
    }

    // Render Stats
    function renderStats() {
        const total = todos.length;
        const completed = todos.filter(t => t.completed).length;
        const active = total - completed;

        statTotal.textContent = total;
        statActive.textContent = active;
        statCompleted.textContent = completed;
    }

    // Render Todos
    function renderTodos() {
        todoList.innerHTML = '';

        // Filter and Search logic
        let filteredTodos = todos.filter(todo => {
            const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase());
            if (currentFilter === 'active') return !todo.completed && matchesSearch;
            if (currentFilter === 'completed') return todo.completed && matchesSearch;
            return matchesSearch;
        });

        if (filteredTodos.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
        }

        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
            li.dataset.id = todo.id;

            li.innerHTML = `
                <div class="todo-left">
                    <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
                    <span class="todo-text">${escapeHtml(todo.text)}</span>
                </div>
                <div class="todo-actions">
                    <button class="action-icon-btn edit-btn" title="Edit Tugas">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-icon-btn delete-btn" title="Hapus Tugas">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </div>
            `;

            // Event Listeners for individual todo items
            const checkbox = li.querySelector('.todo-checkbox');
            checkbox.addEventListener('change', () => toggleTodo(todo.id));

            const deleteBtn = li.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

            const editBtn = li.querySelector('.edit-btn');
            editBtn.addEventListener('click', () => startEditing(li, todo));

            todoList.appendChild(li);
        });

        renderStats();
    }

    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Add Todo
    todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = todoInput.value.trim();
        if (!text) return;

        const newTodo = {
            id: Date.now().toString(),
            text: text,
            completed: false
        };

        todos.unshift(newTodo);
        saveTodos();
        renderTodos();
        todoInput.value = '';
        todoInput.focus();
    });

    // Toggle Todo Completed Status
    function toggleTodo(id) {
        todos = todos.map(todo => {
            if (todo.id === id) {
                return { ...todo, completed: !todo.completed };
            }
            return todo;
        });
        saveTodos();
        renderTodos();
    }

    // Delete Todo
    function deleteTodo(id) {
        todos = todos.filter(todo => todo.id !== id);
        saveTodos();
        renderTodos();
    }

    // Start Editing Todo Inline
    function startEditing(li, todo) {
        const todoLeft = li.querySelector('.todo-left');
        const textSpan = li.querySelector('.todo-text');
        const actionsDiv = li.querySelector('.todo-actions');

        const realEditInput = document.createElement('input');
        realEditInput.type = 'text';
        realEditInput.className = 'todo-edit-input';
        realEditInput.value = todo.text;

        todoLeft.replaceChild(realEditInput, textSpan);
        realEditInput.focus();
        realEditInput.setSelectionRange(realEditInput.value.length, realEditInput.value.length);

        // Hide action buttons during edit
        actionsDiv.style.display = 'none';

        const saveEdit = () => {
            const updatedText = realEditInput.value.trim();
            if (updatedText) {
                todos = todos.map(t => t.id === todo.id ? { ...t, text: updatedText } : t);
                saveTodos();
            }
            renderTodos();
        };

        realEditInput.addEventListener('blur', saveEdit);
        realEditInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                saveEdit();
            } else if (e.key === 'Escape') {
                renderTodos();
            }
        });
    }

    // Filter Buttons
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTodos();
        });
    });

    // Search Input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderTodos();
    });

    // Clear Completed
    clearCompletedBtn.addEventListener('click', () => {
        todos = todos.filter(todo => !todo.completed);
        saveTodos();
        renderTodos();
    });

    // Initial Load
    updateDateDisplay();
    renderTodos();
});
