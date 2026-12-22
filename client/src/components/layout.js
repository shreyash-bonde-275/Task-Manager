import { getUser, logout } from "./auth.js";
import { getInitials } from "./utils.js";

let layoutAbortController = null;

export function renderAuthLayout(app) {
  if (layoutAbortController) {
    layoutAbortController.abort();
    layoutAbortController = null;
  }

  app.innerHTML = `
    <main class="auth-bg d-flex align-items-center justify-content-center p-3"></main>
  `;

  return app.querySelector("main");
}

export function renderAppLayout(app, activePage, searchValue = "") {
  if (layoutAbortController) {
    layoutAbortController.abort();
  }
  layoutAbortController = new AbortController();
  const { signal } = layoutAbortController;

  const user = getUser() || { name: "Student" };

  app.innerHTML = `
    <div id="appShell" class="d-lg-flex min-vh-100">
      <aside id="sidebar" class="sidebar bg-white border-end d-flex flex-column gap-4 p-3">
        <a href="#/dashboard" class="d-flex align-items-center gap-2 text-decoration-none fs-5 fw-bold text-body">
          <span class="brand-mark"><i class="bi bi-lightning-charge-fill" aria-hidden="true"></i></span>
          Task Manager
        </a>

        <div class="d-flex align-items-center gap-3 p-3 rounded-4 bg-primary-subtle">
          <span id="sidebarAvatar" class="avatar"></span>
          <div class="lh-sm text-truncate">
            <strong id="sidebarUserName" class="d-block text-truncate"></strong>
            <small class="text-primary-emphasis">Student</small>
          </div>
        </div>

        <nav class="nav nav-pills flex-column gap-1" aria-label="Main">
          <a href="#/dashboard" class="nav-link ${activePage === "dashboard" ? "active" : ""}">
            <i class="bi bi-speedometer2" aria-hidden="true"></i>Dashboard
          </a>
          <a href="#/tasks" class="nav-link ${activePage === "tasks" ? "active" : ""}">
            <i class="bi bi-list-task" aria-hidden="true"></i>My tasks
          </a>
          <a href="#/tasks/new" class="nav-link ${activePage === "task-new" ? "active" : ""}">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>New task
          </a>
        </nav>

        <button id="logoutBtn" class="btn btn-outline-danger mt-auto d-flex align-items-center justify-content-center gap-2" type="button">
          <i class="bi bi-box-arrow-right" aria-hidden="true"></i>Log out
        </button>
      </aside>

      <div class="main-area flex-grow-1">
        <header class="sticky-top bg-body border-bottom d-flex align-items-center gap-3 px-3 px-lg-4 py-3">
          <button
            id="menuButton"
            class="btn btn-outline-secondary d-lg-none"
            type="button"
            aria-label="Open menu"
            aria-controls="sidebar"
            aria-expanded="false"
          >
            <i class="bi bi-list" aria-hidden="true"></i>
          </button>

          <form id="topbarSearchForm" class="search-box flex-grow-1" role="search">
            <div class="input-group">
              <span class="input-group-text bg-white"><i class="bi bi-search" aria-hidden="true"></i></span>
              <input
                id="topbarSearchInput"
                class="form-control"
                type="search"
                placeholder="Search tasks by title"
                aria-label="Search tasks by title"
                maxlength="100"
              />
            </div>
          </form>

          <a href="#/tasks/new" class="btn btn-primary ms-auto d-none d-lg-inline-flex align-items-center gap-2">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>New task
          </a>
        </header>

        <main id="pageContent" class="p-3 p-lg-4"></main>
      </div>
    </div>
  `;

  // Set user details safely with textContent.
  document.querySelector("#sidebarAvatar").textContent = getInitials(user.name);
  document.querySelector("#sidebarUserName").textContent = user.name;
  document.querySelector("#logoutBtn").addEventListener("click", logout);

  const shell = document.querySelector("#appShell");
  const sidebar = document.querySelector("#sidebar");
  const menuButton = document.querySelector("#menuButton");

  const setSidebarOpen = (open) => {
    sidebar.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  };

  menuButton.addEventListener("click", () => {
    setSidebarOpen(!sidebar.classList.contains("open"));
  });

  sidebar.querySelectorAll("a.nav-link").forEach((link) => {
    link.addEventListener("click", () => setSidebarOpen(false));
  });

  // Close the mobile sidebar when tapping outside of it or pressing Escape.
  shell.addEventListener("click", (event) => {
    if (
      sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) &&
      !event.target.closest("#menuButton")
    ) {
      setSidebarOpen(false);
    }
  });

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("open")) {
        setSidebarOpen(false);
      }
    },
    { signal }
  );

  const searchForm = document.querySelector("#topbarSearchForm");
  const searchInput = document.querySelector("#topbarSearchInput");
  searchInput.value = searchValue;
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const q = searchInput.value.trim();
    window.location.hash = q ? `#/tasks?q=${encodeURIComponent(q)}` : "#/tasks";
  });

  return document.querySelector("#pageContent");
}
