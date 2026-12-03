// TASKFLOW - Advanced Productivity Dashboard
// Vanilla JavaScript: CRUD, localStorage, calendar, Kanban, analytics and themes.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const STORAGE_KEY = 'taskflowTasks';
const THEME_KEY = 'taskflowTheme';

const taskForm = $('#taskForm');
const taskInput = $('#taskInput');
const categoryInput = $('#categoryInput');
const priorityInput = $('#priorityInput');
const dueDateInput = $('#dueDateInput');
const statusInput = $('#statusInput');
const taskFormCard = $('#taskFormCard');
const taskContainer = $('#taskContainer');
const allTaskContainer = $('#allTaskContainer');
const searchInput = $('#searchInput');
const tasksSearchInput = $('#tasksSearchInput');
const sortInput = $('#sortInput');
const tasksSortInput = $('#tasksSortInput');
const toastRegion = $('#toastRegion');

let tasks = loadTasks();
let editingTaskId = null;
let currentFilter = 'all';
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCalendarDate = dateKey(new Date());

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.map(task => ({
      ...task,
      id: String(task.id ?? crypto.randomUUID?.() ?? Date.now() + Math.random()),
      title: String(task.title ?? 'Untitled task'),
      category: ['Work', 'Personal', 'Study'].includes(task.category) ? task.category : 'Personal',
      priority: ['High', 'Medium', 'Low'].includes(task.priority) ? task.priority : 'Medium',
      dueDate: task.dueDate || '',
      status: task.status || (task.completed ? 'completed' : 'todo'),
      completed: task.status ? task.status === 'completed' : Boolean(task.completed),
      createdAt: task.createdAt || new Date().toISOString(),
      completedAt: task.completedAt || (task.completed ? new Date().toISOString() : null)
    }));
  } catch (error) {
    console.error('Could not read TaskFlow data:', error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('Could not save TaskFlow data:', error);
    showToast('Could not save data. Check browser storage settings.', true);
  }
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const date = parseLocalDate(value);
  return date ? date.toLocaleDateString('en-IN', options) : 'No due date';
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  })[character]);
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  toastRegion.appendChild(toast);
  window.setTimeout(() => toast.remove(), 2800);
}

function openTaskForm(task = null) {
  editingTaskId = task ? task.id : null;
  taskForm.reset();
  $('#formHeading').textContent = task ? 'Edit Task' : 'Create New Task';
  $('#saveTask').textContent = task ? 'Save Changes' : 'Create Task';
  if (task) {
    taskInput.value = task.title;
    categoryInput.value = task.category;
    priorityInput.value = task.priority;
    dueDateInput.value = task.dueDate || '';
    statusInput.value = task.status || 'todo';
  } else {
    statusInput.value = 'todo';
  }
  taskFormCard.classList.add('show');
  taskFormCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  taskInput.focus();
}

function closeTaskForm() {
  taskForm.reset();
  editingTaskId = null;
  taskFormCard.classList.remove('show');
  $('#formHeading').textContent = 'Create New Task';
  $('#saveTask').textContent = 'Create Task';
}

$('#showTaskForm').addEventListener('click', () => openTaskForm());
$('#cancelTask').addEventListener('click', closeTaskForm);
$$('[data-add-task]').forEach(button => button.addEventListener('click', () => {
  navigateTo('dashboard');
  openTaskForm();
}));

taskForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return showToast('Please enter a task title.', true);
  if (!dueDateInput.value) return showToast('Please select a due date.', true);

  const status = statusInput.value;
  if (editingTaskId) {
    tasks = tasks.map(task => {
      if (task.id !== editingTaskId) return task;
      const becameCompleted = status === 'completed' && task.status !== 'completed';
      return { ...task, title, category: categoryInput.value, priority: priorityInput.value,
        dueDate: dueDateInput.value, status, completed: status === 'completed',
        completedAt: status === 'completed' ? (becameCompleted ? new Date().toISOString() : task.completedAt) : null };
    });
    showToast('Task updated successfully.');
  } else {
    tasks.push({ id: (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
      title, category: categoryInput.value, priority: priorityInput.value, dueDate: dueDateInput.value,
      status, completed: status === 'completed', createdAt: new Date().toISOString(),
      completedAt: status === 'completed' ? new Date().toISOString() : null });
    showToast('New task created.');
  }
  saveTasks();
  closeTaskForm();
  renderAll();
});

function filteredAndSortedTasks(search = '', sort = 'newest') {
  const query = search.trim().toLowerCase();
  let result = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(query) || task.category.toLowerCase().includes(query);
    const matchesFilter = currentFilter === 'all' ||
      (currentFilter === 'active' && task.status !== 'completed') ||
      (currentFilter === 'completed' && task.status === 'completed');
    return matchesSearch && matchesFilter;
  });
  const priorityRank = { High: 3, Medium: 2, Low: 1 };
  result.sort((a, b) => {
    if (sort === 'dueDate') return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
    if (sort === 'priority') return priorityRank[b.priority] - priorityRank[a.priority];
    if (sort === 'alphabetical') return a.title.localeCompare(b.title);
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  return result;
}

function taskMarkup(task) {
  const completed = task.status === 'completed';
  return `<article class="task-item${completed ? ' completed' : ''}">
    <input class="task-checkbox" type="checkbox" data-action="complete" data-id="${escapeHTML(task.id)}" aria-label="Mark ${escapeHTML(task.title)} completed" ${completed ? 'checked' : ''}>
    <div class="task-details"><h3 class="task-title">${escapeHTML(task.title)}</h3>
      <div class="task-meta"><span class="task-category">${escapeHTML(task.category)}</span>
      <span class="priority ${task.priority.toLowerCase()}">${escapeHTML(task.priority)}</span>
      <span>${escapeHTML(formatDate(task.dueDate))}</span><span class="status-pill">${task.status === 'todo' ? 'To Do' : task.status === 'inprogress' ? 'In Progress' : 'Completed'}</span></div>
    </div><div class="task-actions"><button class="edit-btn" data-action="edit" data-id="${escapeHTML(task.id)}">Edit</button><button class="delete-btn" data-action="delete" data-id="${escapeHTML(task.id)}">Delete</button></div>
  </article>`;
}

function renderTaskList(container, list) {
  if (!container) return;
  container.innerHTML = list.length ? list.map(taskMarkup).join('') : '<div class="empty-state"><h3>No tasks found</h3><p>Add a task or adjust your search and filters.</p></div>';
}

function updateDashboard() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.status === 'completed').length;
  const active = total - completed;
  const today = dateKey(new Date());
  const overdue = tasks.filter(task => task.status !== 'completed' && task.dueDate && task.dueDate < today).length;
  const percentage = total ? Math.round(completed / total * 100) : 0;
  $('#totalTasks').textContent = total;
  $('#completedTasks').textContent = completed;
  $('#activeTasks').textContent = active;
  $('#overdueTasks').textContent = overdue;
  $('#progressPercentage').textContent = `${percentage}%`;
  $('#progressText').textContent = `${completed} of ${total} tasks completed`;
  $('#progressBar').style.width = `${percentage}%`;

  const todays = tasks.filter(task => task.dueDate === today && task.status !== 'completed');
  $('#todayTasksList').innerHTML = todays.length ? todays.map(task => `<div class="compact-task"><div><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.category)} · ${escapeHTML(task.priority)} priority</small></div><span class="mini-date">Today</span></div>`).join('') : '<p class="empty-note">No tasks due today. Enjoy your day!</p>';
  const inSevenDays = new Date(); inSevenDays.setDate(inSevenDays.getDate() + 7);
  const upcoming = tasks.filter(task => task.status !== 'completed' && task.dueDate >= today && task.dueDate <= dateKey(inSevenDays)).sort((a,b) => a.dueDate.localeCompare(b.dueDate)).slice(0,5);
  $('#upcomingTasksList').innerHTML = upcoming.length ? upcoming.map(task => `<div class="compact-task"><div><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.category)}</small></div><span class="mini-date">${escapeHTML(formatDate(task.dueDate,{day:'numeric',month:'short'}))}</span></div>`).join('') : '<p class="empty-note">No upcoming deadlines in the next 7 days.</p>';
}

function renderBoard() {
  const columns = { todo: $('#todoColumn'), inprogress: $('#inprogressColumn'), completed: $('#completedColumn') };
  const counts = { todo: $('#todoCount'), inprogress: $('#inprogressCount'), completed: $('#boardCompletedCount') };
  Object.entries(columns).forEach(([status, container]) => {
    const group = tasks.filter(task => task.status === status);
    counts[status].textContent = group.length;
    container.innerHTML = group.length ? group.map(task => `<article class="kanban-card" draggable="true" data-drag-id="${escapeHTML(task.id)}"><div class="card-top"><span class="priority ${task.priority.toLowerCase()}">${escapeHTML(task.priority)}</span><button data-action="edit" data-id="${escapeHTML(task.id)}">Edit</button></div><h4>${escapeHTML(task.title)}</h4><p>${escapeHTML(task.category)} · ${escapeHTML(formatDate(task.dueDate,{day:'numeric',month:'short'}))}</p></article>`).join('') : '<p class="empty-note">Drop tasks here</p>';
  });
}

function renderCalendar() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  $('#calendarMonthLabel').textContent = calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const firstDay = new Date(year, month, 1).getDay();
  const startOffset = (firstDay + 6) % 7; // Monday-first calendar
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousMonthDays = new Date(year, month, 0).getDate();
  const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  let html = weekdays.map(day => `<div class="calendar-weekday">${day}</div>`).join('');
  for (let cell = 0; cell < 42; cell++) {
    let day, cellDate, muted = false;
    if (cell < startOffset) { day = previousMonthDays - startOffset + cell + 1; cellDate = new Date(year, month - 1, day); muted = true; }
    else if (cell >= startOffset + daysInMonth) { day = cell - startOffset - daysInMonth + 1; cellDate = new Date(year, month + 1, day); muted = true; }
    else { day = cell - startOffset + 1; cellDate = new Date(year, month, day); }
    const key = dateKey(cellDate);
    const due = tasks.filter(task => task.dueDate === key);
    const labels = due.slice(0,2).map(task => `<span class="calendar-task-dot">${escapeHTML(task.title)}</span>`).join('');
    const more = due.length > 2 ? `<span class="calendar-more">+${due.length - 2} more</span>` : '';
    html += `<button class="calendar-day${muted ? ' muted-day' : ''}${key === dateKey(new Date()) ? ' today' : ''}${key === selectedCalendarDate ? ' selected' : ''}${due.length ? ' has-tasks' : ''}" data-date="${key}" aria-label="${key}, ${due.length} tasks"><span class="day-number">${day}</span>${labels}${more}</button>`;
  }
  $('#calendarGrid').innerHTML = html;
  renderSelectedDate();
}

function renderSelectedDate() {
  const date = parseLocalDate(selectedCalendarDate);
  $('#selectedDateLabel').textContent = date.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  const due = tasks.filter(task => task.dueDate === selectedCalendarDate);
  $('#selectedDateTasks').innerHTML = due.length ? due.map(task => `<div class="compact-task"><div><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.category)} · ${escapeHTML(task.priority)} · ${task.status === 'completed' ? 'Completed' : task.status === 'inprogress' ? 'In Progress' : 'To Do'}</small></div><span class="mini-date">${escapeHTML(formatDate(task.dueDate,{day:'numeric',month:'short'}))}</span></div>`).join('') : '<p class="empty-note">No tasks scheduled for this date.</p>';
}

function renderAnalytics() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.status === 'completed').length;
  $('#analyticsRate').textContent = `${total ? Math.round(completed / total * 100) : 0}%`;
  $('#highPriorityCount').textContent = tasks.filter(task => task.priority === 'High' && task.status !== 'completed').length;
  const today = dateKey(new Date()); const end = new Date(); end.setDate(end.getDate()+7);
  $('#dueWeekCount').textContent = tasks.filter(task => task.status !== 'completed' && task.dueDate >= today && task.dueDate <= dateKey(end)).length;
  const categories = ['Work','Personal','Study'].filter(category => tasks.some(task => task.category === category));
  $('#categoryCount').textContent = categories.length;
  const maxCount = Math.max(1, ...categories.map(category => tasks.filter(task => task.category === category).length));
  $('#categoryChart').innerHTML = categories.length ? categories.map(category => {
    const count = tasks.filter(task => task.category === category).length;
    return `<div class="category-chart-row"><strong>${category}</strong><div class="bar-track"><div class="bar-fill" style="width:${count/maxCount*100}%"></div></div><span>${count}</span></div>`;
  }).join('') : '<p class="empty-note">Add tasks to see category analytics.</p>';
  const days = Array.from({length:7}, (_, index) => { const d = new Date(); d.setDate(d.getDate() - (6-index)); return d; });
  const counts = days.map(day => tasks.filter(task => task.status === 'completed' && task.completedAt && dateKey(new Date(task.completedAt)) === dateKey(day)).length);
  const max = Math.max(1, ...counts);
  $('#weeklyChart').innerHTML = days.map((day,index) => `<div class="week-bar-wrap"><strong>${counts[index]}</strong><div class="week-bar" style="height:${Math.max(3,counts[index]/max*115)}px"></div><small>${day.toLocaleDateString('en-IN',{weekday:'short'})}</small></div>`).join('');
}

function renderAll() {
  renderTaskList(taskContainer, filteredAndSortedTasks(searchInput.value, sortInput.value));
  renderTaskList(allTaskContainer, filteredAndSortedTasks(tasksSearchInput.value, tasksSortInput.value));
  updateDashboard(); renderBoard(); renderCalendar(); renderAnalytics();
}

function handleTaskAction(event) {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const task = tasks.find(item => item.id === control.dataset.id);
  if (!task) return;
  const action = control.dataset.action;
  if (action === 'edit') openTaskForm(task);
  if (action === 'delete') {
    if (confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      tasks = tasks.filter(item => item.id !== task.id);
      saveTasks(); renderAll(); showToast('Task deleted.');
    }
  }
  if (action === 'complete') {
    const completed = control.checked;
    task.status = completed ? 'completed' : 'todo';
    task.completed = completed;
    task.completedAt = completed ? new Date().toISOString() : null;
    saveTasks(); renderAll(); showToast(completed ? 'Task completed!' : 'Task moved to To Do.');
  }
}

taskContainer.addEventListener('click', handleTaskAction);
taskContainer.addEventListener('change', handleTaskAction);
allTaskContainer.addEventListener('click', handleTaskAction);
allTaskContainer.addEventListener('change', handleTaskAction);
$('#todoColumn').parentElement.parentElement.addEventListener('click', handleTaskAction);

[searchInput, tasksSearchInput].forEach(input => input.addEventListener('input', renderAll));
[sortInput, tasksSortInput].forEach(input => input.addEventListener('change', renderAll));
$$('.filter-btn').forEach(button => button.addEventListener('click', () => {
  currentFilter = button.dataset.filter;
  $$('.filter-btn').forEach(item => item.classList.toggle('active', item.dataset.filter === currentFilter));
  renderAll();
}));

function navigateTo(view) {
  const views = { dashboard: 'dashboardView', tasks: 'tasksView', board: 'boardView', calendar: 'calendarView', analytics: 'analyticsView' };
  Object.entries(views).forEach(([key,id]) => $(`#${id}`).classList.toggle('hidden', key !== view));
  $$('.nav-link').forEach(link => link.classList.toggle('active', link.dataset.view === view));
  const titles = { dashboard:'Dashboard', tasks:'My Tasks', board:'Kanban Board', calendar:'Calendar', analytics:'Analytics' };
  $('#pageTitle').textContent = titles[view];
  $('#breadcrumbCurrent').textContent = titles[view];
  if (view === 'calendar') renderCalendar();
  if (view === 'analytics') renderAnalytics();
}
$$('.nav-link').forEach(link => link.addEventListener('click', () => navigateTo(link.dataset.view)));
$$('[data-go]').forEach(button => button.addEventListener('click', () => navigateTo(button.dataset.go)));

// Kanban drag-and-drop: the task status is persisted when dropped into a column.
let draggedTaskId = null;
document.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-drag-id]');
  if (!card) return;
  draggedTaskId = card.dataset.dragId;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedTaskId);
});
document.addEventListener('dragover', event => {
  const column = event.target.closest('.kanban-column');
  if (column) { event.preventDefault(); column.classList.add('drag-over'); }
});
document.addEventListener('dragleave', event => {
  const column = event.target.closest('.kanban-column');
  if (column && !column.contains(event.relatedTarget)) column.classList.remove('drag-over');
});
document.addEventListener('drop', event => {
  const column = event.target.closest('.kanban-column');
  if (!column || !draggedTaskId) return;
  event.preventDefault();
  const task = tasks.find(item => item.id === draggedTaskId);
  if (task) {
    task.status = column.dataset.status;
    task.completed = task.status === 'completed';
    task.completedAt = task.completed ? new Date().toISOString() : null;
    saveTasks(); renderAll(); showToast(`Task moved to ${task.status === 'todo' ? 'To Do' : task.status === 'inprogress' ? 'In Progress' : 'Completed'}.`);
  }
  $$('.kanban-column').forEach(item => item.classList.remove('drag-over'));
  draggedTaskId = null;
});

$('#prevMonth').addEventListener('click', () => { calendarMonth.setMonth(calendarMonth.getMonth()-1); renderCalendar(); });
$('#nextMonth').addEventListener('click', () => { calendarMonth.setMonth(calendarMonth.getMonth()+1); renderCalendar(); });
$('#todayCalendar').addEventListener('click', () => { const now = new Date(); calendarMonth = new Date(now.getFullYear(),now.getMonth(),1); selectedCalendarDate = dateKey(now); renderCalendar(); });
$('#calendarGrid').addEventListener('click', event => {
  const day = event.target.closest('[data-date]');
  if (!day) return;
  selectedCalendarDate = day.dataset.date;
  const chosen = parseLocalDate(selectedCalendarDate);
  calendarMonth = new Date(chosen.getFullYear(), chosen.getMonth(), 1);
  renderCalendar();
});

// Remember the selected theme between visits.
function applyTheme(theme) {
  document.body.classList.toggle('dark-theme', theme === 'dark');
  $('#themeToggle').textContent = theme === 'dark' ? '☀' : '☾';
  $('#themeToggle').setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
applyTheme(localStorage.getItem(THEME_KEY) || 'light');
$('#themeToggle').addEventListener('click', () => {
  const next = document.body.classList.contains('dark-theme') ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next); applyTheme(next);
});

$('#todayDate').textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
// Existing overdue tasks remain editable; deadline validation is handled by the required date field.
renderAll();
