const STORAGE_KEY = "taskflow_tasks_v1";
const THEME_KEY = "taskflow_theme_v1";

let tasks = loadTasks();
let currentView = "inbox";
let currentProject = "All";
let currentStatus = "all";
let searchQuery = "";
let editingTaskId = null;

// DOM Elements
const taskForm = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const notesInput = document.getElementById("task-notes");
const dueInput = document.getElementById("task-due");
const priorityInput = document.getElementById("task-priority");
const projectInput = document.getElementById("task-project");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const viewTitle = document.getElementById("view-title");
const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");
const searchInput = document.getElementById("search-input");
const themeToggle = document.getElementById("theme-toggle");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importFile = document.getElementById("import-file");

function getTodayStr() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now - offset).toISOString().split("T")[0];
}

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== null) return JSON.parse(raw);
  // Helpful starter tasks on first visit
  const today = getTodayStr();
  return [
    {
      id: crypto.randomUUID(),
      title: "Push TaskFlow to my first public GitHub repository",
      notes: "Use git init, git add, git commit, and git push.",
      dueDate: today,
      priority: "1",
      project: "Learning",
      completed: false,
    },
    {
      id: crypto.randomUUID(),
      title: "Enable GitHub Pages in repo Settings",
      notes: "Publish the live URL and add it to the README.",
      dueDate: today,
      priority: "2",
      project: "Learning",
      completed: false,
    },
    {
      id: crypto.randomUUID(),
      title: "Take a screenshot of TaskFlow for README.md",
      notes: "Show both light and dark mode!",
      dueDate: "",
      priority: "3",
      project: "Personal",
      completed: false,
    },
  ];
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Add or Update Task
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;

  if (editingTaskId) {
    tasks = tasks.map((t) =>
      t.id === editingTaskId
        ? {
            ...t,
            title,
            notes: notesInput.value.trim(),
            dueDate: dueInput.value,
            priority: priorityInput.value,
            project: projectInput.value,
          }
        : t
    );
    resetForm();
  } else {
    tasks.unshift({
      id: crypto.randomUUID(),
      title,
      notes: notesInput.value.trim(),
      dueDate: dueInput.value,
      priority: priorityInput.value,
      project: projectInput.value,
      completed: false,
    });
    taskForm.reset();
  }

  saveTasks();
  render();
});

cancelEditBtn.addEventListener("click", resetForm);

function resetForm() {
  editingTaskId = null;
  taskForm.reset();
  submitBtn.textContent = "Add Task";
  cancelEditBtn.hidden = true;
}

function startEdit(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  editingTaskId = id;
  titleInput.value = task.title;
  notesInput.value = task.notes;
  dueInput.value = task.dueDate;
  priorityInput.value = task.priority;
  projectInput.value = task.project;
  submitBtn.textContent = "Save Changes";
  cancelEditBtn.hidden = false;
  titleInput.focus();
}

function toggleTask(id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  if (editingTaskId === id) resetForm();
  saveTasks();
  render();
}

// Navigation & Filters
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentView = btn.dataset.view;
    viewTitle.textContent = currentView.charAt(0).toUpperCase() + currentView.slice(1);
    render();
  });
});

document.querySelectorAll(".project-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".project-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentProject = btn.dataset.project;
    render();
  });
});

document.querySelectorAll(".status-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".status-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    currentStatus = pill.dataset.status;
    render();
  });
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  render();
});

// Dark Mode
function initTheme() {
  if (localStorage.getItem(THEME_KEY) === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "☀️ Light Mode";
  }
}

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  themeToggle.textContent = isDark ? "☀️ Light Mode" : "🌙 Dark Mode";
});

// Export / Import JSON
exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `taskflow-backup-${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

importBtn.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (Array.isArray(imported)) {
        tasks = imported;
        saveTasks();
        render();
      }
    } catch {
      alert("Invalid JSON backup file.");
    }
  };
  reader.readAsText(file);
  importFile.value = "";
});

// Render UI
function render() {
  const today = getTodayStr();

  // Update sidebar counts
  document.getElementById("count-inbox").textContent = tasks.filter((t) => !t.completed).length;
  document.getElementById("count-today").textContent = tasks.filter((t) => !t.completed && t.dueDate === today).length;
  document.getElementById("count-upcoming").textContent = tasks.filter((t) => !t.completed && t.dueDate > today).length;
  document.getElementById("count-completed").textContent = tasks.filter((t) => t.completed).length;

  // Update progress bar
  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  progressText.textContent = `${done} of ${total} tasks completed (${pct}%)`;
  progressFill.style.width = `${pct}%`;

  // Filter tasks
  const filtered = tasks
    .filter((t) => {
      if (currentView === "today") return t.dueDate === today;
      if (currentView === "upcoming") return t.dueDate > today;
      if (currentView === "completed") return t.completed;
      return true;
    })
    .filter((t) => (currentProject === "All" ? true : t.project === currentProject))
    .filter((t) => {
      if (currentStatus === "active") return !t.completed;
      if (currentStatus === "completed") return t.completed;
      return true;
    })
    .filter((t) => {
      if (!searchQuery) return true;
      return (
        t.title.toLowerCase().includes(searchQuery) ||
        t.notes.toLowerCase().includes(searchQuery)
      );
    })
    // Sort: incomplete first, then by priority (P1 -> P4)
    .sort((a, b) => Number(a.completed) - Number(b.completed) || Number(a.priority) - Number(b.priority));

  taskList.innerHTML = "";
  emptyState.hidden = filtered.length > 0;

  filtered.forEach((task) => {
    const isOverdue = !task.completed && task.dueDate && task.dueDate < today;
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "done" : ""}`;
    li.innerHTML = `
      <button class="check-circle p${task.priority}" aria-label="Toggle complete">
        ${task.completed ? "✓" : ""}
      </button>
      <div class="task-body">
        <div class="task-text">${escapeHtml(task.title)}</div>
        ${task.notes ? `<div class="task-desc">${escapeHtml(task.notes)}</div>` : ""}
        <div class="task-meta">
          <span>#${escapeHtml(task.project)}</span>
          <span>P${task.priority}</span>
          ${
            task.dueDate
              ? `<span class="${isOverdue ? "meta-overdue" : ""}">📅 ${task.dueDate}${isOverdue ? " (Overdue)" : ""}</span>`
              : ""
          }
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn edit-btn" title="Edit">✏️</button>
        <button class="icon-btn delete-btn" title="Delete">🗑️</button>
      </div>
    `;

    li.querySelector(".check-circle").addEventListener("click", () => toggleTask(task.id));
    li.querySelector(".edit-btn").addEventListener("click", () => startEdit(task.id));
    li.querySelector(".delete-btn").addEventListener("click", () => deleteTask(task.id));
    taskList.appendChild(li);
  });
}

initTheme();
render();
