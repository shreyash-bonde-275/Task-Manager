import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./style.css";
import { api } from "./components/api.js";
import { clearAuth, getToken, getUser, isLoggedIn, saveAuth } from "./components/auth.js";
import { renderErrorState, renderLoadingState } from "./components/utils.js";
import { showDashboardPage } from "./page/dashboard.js";
import { showLoginPage } from "./page/login.js";
import { showNotFoundPage } from "./page/not-found.js";
import { showRegisterPage } from "./page/register.js";
import { showTaskDetailPage } from "./page/task-detail.js";
import { showEditTaskPage, showNewTaskPage } from "./page/task-form.js";
import { showTasksPage } from "./page/tasks.js";

const app = document.querySelector("#app");
let renderSequence = 0;

async function renderPage() {
  const currentRender = ++renderSequence;
  const rawHash = window.location.hash || "#/";
  const hashContent = rawHash.startsWith("#") ? rawHash.slice(1) : rawHash;
  const [pathPart, queryPart = ""] = hashContent.split("?");
  const path = pathPart || "/";
  const query = new URLSearchParams(queryPart);
  const loggedIn = isLoggedIn();

  if (path === "/") {
    window.location.hash = loggedIn ? "#/dashboard" : "#/login";
    return;
  }

  if (path === "/login") {
    if (loggedIn) {
      window.location.hash = "#/dashboard";
      return;
    }
    showLoginPage(app);
    return;
  }

  if (path === "/register") {
    if (loggedIn) {
      window.location.hash = "#/dashboard";
      return;
    }
    showRegisterPage(app);
    return;
  }

  const isPrivatePage =
    path === "/dashboard" ||
    path === "/tasks" ||
    path === "/tasks/new" ||
    path === "/tasks/edit" ||
    path === "/tasks/view";

  if (isPrivatePage && !loggedIn) {
    window.location.hash = "#/login";
    return;
  }

  try {
    if (path === "/dashboard") {
      await showDashboardPage(app);
    } else if (path === "/tasks") {
      await showTasksPage(app, query);
    } else if (path === "/tasks/new") {
      showNewTaskPage(app);
    } else if (path === "/tasks/edit") {
      await showEditTaskPage(app, query.get("id"));
    } else if (path === "/tasks/view") {
      await showTaskDetailPage(app, query.get("id"));
    } else {
      showNotFoundPage(app);
    }

    if (currentRender === renderSequence) {
      window.scrollTo(0, 0);
    }
  } catch (error) {
    if (currentRender === renderSequence) {
      renderErrorState(app, "Something went wrong", error.message);
    }
  }
}

async function startApp() {
  if (getToken() && getUser()) {
    renderLoadingState(app, "Starting Task Manager...");
    try {
      const data = await api.get("/auth/me");
      if (data && data.user) {
        saveAuth(getToken(), data.user);
      }
    } catch (error) {
      if (error.status === 401 || error.status === 403 || error.status === 404) {
        clearAuth();
      }
    }
  }

  window.addEventListener("hashchange", renderPage);
  await renderPage();
}

startApp();
