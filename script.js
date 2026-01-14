document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const taskTitleInput = document.getElementById('taskTitle');
    const taskDescriptionInput = document.getElementById('taskDescription');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const pendingTasksList = document.getElementById('pendingTasks');
    const completedTasksList = document.getElementById('completedTasks');
    const titleError = document.getElementById('titleError');
    const editTitleError = document.getElementById('editTitleError');
    
    // Modal elements
    const editModal = document.getElementById('editModal');
    const editTaskTitleInput = document.getElementById('editTaskTitle');
    const editTaskDescriptionInput = document.getElementById('editTaskDescription');
    const editTaskIdInput = document.getElementById('editTaskId');
    const saveEditBtn = document.getElementById('saveEditBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const closeModalBtn = document.querySelector('.close-modal');
    
    // Stats elements
    const pendingCountElement = document.getElementById('pendingCount');
    const completedCountElement = document.getElementById('completedCount');
    const totalCountElement = document.getElementById('totalCount');
    
    // Task storage
    let tasks = JSON.parse(localStorage.getItem('todoTasks')) || [];
    let currentEditId = null;
    
    // Initialize the app
    function init() {
        renderTasks();
        updateStats();
        
        // Event listeners
        addTaskBtn.addEventListener('click', addTask);
        taskTitleInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addTask();
        });
        
        // Modal event listeners
        saveEditBtn.addEventListener('click', saveEditedTask);
        cancelEditBtn.addEventListener('click', closeEditModal);
        closeModalBtn.addEventListener('click', closeEditModal);
        
        // Close modal when clicking outside
        window.addEventListener('click', function(e) {
            if (e.target === editModal) {
                closeEditModal();
            }
        });
    }
    
    // Generate unique ID for tasks
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    // Format date for display
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    // Add a new task
    function addTask() {
        const title = taskTitleInput.value.trim();
        const description = taskDescriptionInput.value.trim();
        
        // Validate input
        if (!title) {
            titleError.style.display = 'block';
            taskTitleInput.focus();
            return;
        }
        
        // Hide error if shown
        titleError.style.display = 'none';
        
        // Create new task object
        const newTask = {
            id: generateId(),
            title: title,
            description: description,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };
        
        // Add to tasks array
        tasks.push(newTask);
        
        // Save to localStorage
        saveTasks();
        
        // Clear inputs
        taskTitleInput.value = '';
        taskDescriptionInput.value = '';
        
        // Re-render tasks and update stats
        renderTasks();
        updateStats();
        
        // Focus back on title input
        taskTitleInput.focus();
    }
    
    // Save tasks to localStorage
    function saveTasks() {
        localStorage.setItem('todoTasks', JSON.stringify(tasks));
    }
    
    // Render all tasks
    function renderTasks() {
        // Clear task lists
        pendingTasksList.innerHTML = '';
        completedTasksList.innerHTML = '';
        
        // Separate pending and completed tasks
        const pendingTasks = tasks.filter(task => !task.completed);
        const completedTasks = tasks.filter(task => task.completed);
        
        // Show empty state if no tasks
        if (pendingTasks.length === 0) {
            pendingTasksList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>No pending tasks. Add a new task to get started!</p>
                </div>
            `;
        } else {
            pendingTasks.forEach(task => renderTask(task, pendingTasksList));
        }
        
        if (completedTasks.length === 0) {
            completedTasksList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check"></i>
                    <p>No completed tasks yet. Complete some tasks to see them here!</p>
                </div>
            `;
        } else {
            // Sort completed tasks by completion date (most recent first)
            completedTasks.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
            completedTasks.forEach(task => renderTask(task, completedTasksList));
        }
    }
    
    // Render a single task
    function renderTask(task, container) {
        const taskElement = document.createElement('div');
        taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskElement.dataset.id = task.id;
        
        const completedText = task.completed ? 
            `Completed: ${formatDate(task.completedAt)}` : 
            `Created: ${formatDate(task.createdAt)}`;
        
        taskElement.innerHTML = `
            <div class="task-header">
                <div class="task-title">${escapeHtml(task.title)}</div>
                <div class="task-actions">
                    ${!task.completed ? 
                        `<button class="task-btn complete-btn" data-action="complete">
                            <i class="fas fa-check"></i> Complete
                        </button>` : 
                        `<button class="task-btn complete-btn" data-action="undo">
                            <i class="fas fa-undo"></i> Undo
                        </button>`
                    }
                    <button class="task-btn edit-btn" data-action="edit">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="task-btn delete-btn" data-action="delete">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
            ${task.description ? 
                `<div class="task-description">${escapeHtml(task.description)}</div>` : 
                ''
            }
            <div class="task-meta">
                <span class="task-date">${completedText}</span>
                <span class="task-status">${task.completed ? 'Completed' : 'Pending'}</span>
            </div>
        `;
        
        // Add event listeners to buttons
        const buttons = taskElement.querySelectorAll('.task-btn');
        buttons.forEach(button => {
            button.addEventListener('click', function() {
                const action = this.dataset.action;
                const taskId = taskElement.dataset.id;
                
                switch(action) {
                    case 'complete':
                        markTaskComplete(taskId);
                        break;
                    case 'undo':
                        markTaskIncomplete(taskId);
                        break;
                    case 'edit':
                        openEditModal(taskId);
                        break;
                    case 'delete':
                        deleteTask(taskId);
                        break;
                }
            });
        });
        
        container.appendChild(taskElement);
    }
    
    // Mark a task as complete
    function markTaskComplete(taskId) {
        const taskIndex = tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex].completed = true;
            tasks[taskIndex].completedAt = new Date().toISOString();
            saveTasks();
            renderTasks();
            updateStats();
        }
    }
    
    // Mark a task as incomplete (undo completion)
    function markTaskIncomplete(taskId) {
        const taskIndex = tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex].completed = false;
            tasks[taskIndex].completedAt = null;
            saveTasks();
            renderTasks();
            updateStats();
        }
    }
    
    // Open edit modal with task data
    function openEditModal(taskId) {
        const task = tasks.find(task => task.id === taskId);
        if (!task) return;
        
        currentEditId = taskId;
        editTaskTitleInput.value = task.title;
        editTaskDescriptionInput.value = task.description || '';
        editTaskIdInput.value = taskId;
        
        // Hide any previous error
        editTitleError.style.display = 'none';
        
        // Show modal
        editModal.style.display = 'flex';
        editTaskTitleInput.focus();
    }
    
    // Save edited task
    function saveEditedTask() {
        const title = editTaskTitleInput.value.trim();
        
        // Validate input
        if (!title) {
            editTitleError.style.display = 'block';
            editTaskTitleInput.focus();
            return;
        }
        
        // Hide error if shown
        editTitleError.style.display = 'none';
        
        const taskIndex = tasks.findIndex(task => task.id === currentEditId);
        if (taskIndex !== -1) {
            tasks[taskIndex].title = title;
            tasks[taskIndex].description = editTaskDescriptionInput.value.trim();
            saveTasks();
            renderTasks();
            closeEditModal();
        }
    }
    
    // Close edit modal
    function closeEditModal() {
        editModal.style.display = 'none';
        currentEditId = null;
        editTaskTitleInput.value = '';
        editTaskDescriptionInput.value = '';
    }
    
    // Delete a task
    function deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            tasks = tasks.filter(task => task.id !== taskId);
            saveTasks();
            renderTasks();
            updateStats();
        }
    }
    
    // Update task statistics
    function updateStats() {
        const pendingTasks = tasks.filter(task => !task.completed);
        const completedTasks = tasks.filter(task => task.completed);
        
        pendingCountElement.textContent = pendingTasks.length;
        completedCountElement.textContent = completedTasks.length;
        totalCountElement.textContent = tasks.length;
    }
    
    // Helper function to escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Initialize the app
    init();
});