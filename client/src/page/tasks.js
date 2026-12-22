import { api } from "../components/api.js";
import { renderAppLayout } from "../components/layout.js";
import {
  CATEGORIES,
  PRIORITIES,
  PRIORITY_CLASSES,
  STATUSES,
  STATUS_CLASSES,
  createBadge,
  createIcon,
  fillSelect,
  formatDate,
  renderErrorState,
  renderLoadingState,
  setPageTitle,
  showToast
} from "../components/utils.js";

function buildFilterParams(filters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.status) params.set("status", filters.status);
  if (filters.sort && filters.sort !== "due") params.set("sort", filters.sort);
  return params;
}

function renderEmptyState(container, hasFilters) {
  const box = document.createElement("div");
  box.className = "text-center py-5 px-3";

  const title = document.createElement("p");
  title.className = "fw-semibold mb-1";
  title.textContent = hasFilters ? "No tasks match these filters." : "No tasks yet.";

  const text = document.createElement("p");
  text.className = "text-secondary";
  text.textContent = hasFilters
    ? "Try a different search or clear the filters."
    : "Add your first assignment, exam or project to get started.";

  const btn = document.createElement("a");
  btn.href = hasFilters ? "#/tasks" : "#/tasks/new";
  btn.className = hasFilters ? "btn btn-outline-primary" : "btn btn-primary";
  btn.textContent = hasFilters ? "Clear filters" : "Add a task";

  box.append(title, text, btn);
  container.replaceChildren(box);
}

function renderPagination(page, pages, filterParams) {
  if (pages <= 1) return null;

  const makePageLink = (targetPage, label) => {
    const params = new URLSearchParams(filterParams);
    params.set("page", String(targetPage));

    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#/tasks?${params.toString()}`;
    link.className = "btn btn-outline-secondary btn-sm";
    link.textContent = label;
    li.append(link);
    return li;
  };

  const nav = document.createElement("nav");
  nav.className = "py-3";
  nav.setAttribute("aria-label", "Pages");

  const ul = document.createElement("ul");
  ul.className = "pagination justify-content-center align-items-center gap-3 mb-0";

  if (page > 1) ul.append(makePageLink(page - 1, "Previous"));

  const pageLabel = document.createElement("li");
  pageLabel.className = "text-secondary small";
  pageLabel.textContent = `Page ${page} of ${pages}`;
  ul.append(pageLabel);

  if (page < pages) ul.append(makePageLink(page + 1, "Next"));

  nav.append(ul);
  return nav;
}

function renderTaskTable(container, tasks, page, pages, filterParams, reloadFn) {
  const wrapper = document.createElement("div");
  wrapper.className = "table-responsive";

  const table = document.createElement("table");
  table.className = "table table-hover align-middle mb-0";

  const thead = document.createElement("thead");
  thead.className = "table-light";
  const headRow = document.createElement("tr");

  for (const label of ["Task", "Category", "Due", "Priority", "Status"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = label;
    headRow.append(th);
  }
  const actionTh = document.createElement("th");
  actionTh.scope = "col";
  actionTh.className = "text-end";
  actionTh.textContent = "Actions";
  headRow.append(actionTh);

  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement("tbody");

  for (const task of tasks) {
    const row = document.createElement("tr");

    const titleCell = document.createElement("td");
    const titleLink = document.createElement("a");
    titleLink.href = `#/tasks/view?id=${encodeURIComponent(task.id)}`;
    titleLink.className = `fw-semibold text-decoration-none ${
      task.status === "Completed"
        ? "text-secondary text-decoration-line-through"
        : "text-body"
    }`;
    titleLink.textContent = task.title;
    titleCell.append(titleLink);

    const categoryCell = document.createElement("td");
    categoryCell.textContent = task.category;

    const dueCell = document.createElement("td");
    dueCell.append(document.createTextNode(formatDate(task.dueDate)));
    if (task.overdue) {
      dueCell.append(createBadge("Overdue", "text-bg-danger ms-2"));
    }

    const priorityCell = document.createElement("td");
    priorityCell.append(createBadge(task.priority, PRIORITY_CLASSES[task.priority] || "text-bg-info"));

    const statusCell = document.createElement("td");
    const statusSelect = document.createElement("select");
    statusSelect.className = `form-select form-select-sm w-auto fw-semibold rounded-pill ${
      STATUS_CLASSES[task.status] || ""
    }`;
    statusSelect.setAttribute("aria-label", `Status for ${task.title}`);
    fillSelect(statusSelect, STATUSES, task.status);

    statusSelect.addEventListener("change", async () => {
      statusSelect.disabled = true;
      try {
        await api.patch(`/tasks/${encodeURIComponent(task.id)}/status`, {
          status: statusSelect.value
        });
        showToast(`"${task.title}" marked ${statusSelect.value}.`);
        await reloadFn();
      } catch (error) {
        showToast(error.message, "danger");
        statusSelect.value = task.status;
        statusSelect.disabled = false;
      }
    });
    statusCell.append(statusSelect);

    const actionsCell = document.createElement("td");
    actionsCell.className = "text-end text-nowrap";

    const editLink = document.createElement("a");
    editLink.href = `#/tasks/edit?id=${encodeURIComponent(task.id)}`;
    editLink.className = "btn btn-sm btn-light";
    editLink.title = "Edit";
    editLink.setAttribute("aria-label", `Edit ${task.title}`);
    editLink.append(createIcon("pencil"));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-sm btn-light text-danger ms-1";
    deleteBtn.title = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete ${task.title}`);
    deleteBtn.append(createIcon("trash"));

    deleteBtn.addEventListener("click", async () => {
      if (!window.confirm("Delete this task? This cannot be undone.")) return;
      deleteBtn.disabled = true;
      try {
        await api.delete(`/tasks/${encodeURIComponent(task.id)}`);
        showToast("Task deleted.");
        await reloadFn();
      } catch (error) {
        deleteBtn.disabled = false;
        showToast(error.message, "danger");
      }
    });

    actionsCell.append(editLink, deleteBtn);

    row.append(titleCell, categoryCell, dueCell, priorityCell, statusCell, actionsCell);
    tbody.append(row);
  }

  table.append(tbody);
  wrapper.append(table);

  const children = [wrapper];
  const pagination = renderPagination(page, pages, filterParams);
  if (pagination) children.push(pagination);

  container.replaceChildren(...children);
}

export async function showTasksPage(app, query) {
  setPageTitle("My tasks");
  const main = renderAppLayout(app, "tasks", query.get("q") || "");

  main.innerHTML = `
    <div class="tasks-page">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 class="h3 fw-bold mb-1">My tasks</h1>
          <p id="taskCountText" class="text-secondary mb-0">Loading tasks...</p>
        </div>
        <div class="d-flex gap-2">
          <a href="#/tasks/new" class="btn btn-primary d-flex align-items-center gap-2">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>New task
          </a>
        </div>
      </div>

      <form id="filterForm" class="card border-0 shadow-sm card-body mb-3">
        <div class="row g-3 align-items-end">
          <div class="col-12 col-lg-4">
            <label class="form-label w-100 mb-0 fw-semibold small">
              Search
              <input id="searchInput" class="form-control mt-1" type="search" name="q" placeholder="Task title" maxlength="100" />
            </label>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label w-100 mb-0 fw-semibold small">
              Category
              <select id="categoryFilter" class="form-select mt-1" name="category"></select>
            </label>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label w-100 mb-0 fw-semibold small">
              Priority
              <select id="priorityFilter" class="form-select mt-1" name="priority"></select>
            </label>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label w-100 mb-0 fw-semibold small">
              Status
              <select id="statusFilter" class="form-select mt-1" name="status"></select>
            </label>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label w-100 mb-0 fw-semibold small">
              Sort
              <select id="sortFilter" class="form-select mt-1" name="sort">
                <option value="due">Due date</option>
                <option value="newest">Newest first</option>
              </select>
            </label>
          </div>

          <div class="col-12 d-flex gap-2">
            <button class="btn btn-primary" type="submit">Apply</button>
            <a id="clearFiltersBtn" href="#/tasks" class="btn btn-outline-secondary" hidden>Clear</a>
          </div>
        </div>
      </form>

      <div id="tasksCardBody" class="card border-0 shadow-sm overflow-hidden"></div>
    </div>
  `;

  const filterForm = document.querySelector("#filterForm");
  filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const params = buildFilterParams({
      q: filterForm.elements.q.value.trim(),
      category: filterForm.elements.category.value,
      priority: filterForm.elements.priority.value,
      status: filterForm.elements.status.value,
      sort: filterForm.elements.sort.value
    });
    const nextQuery = params.toString();
    window.location.hash = nextQuery ? `#/tasks?${nextQuery}` : "#/tasks";
  });

  async function loadTasks() {
    const cardBody = document.querySelector("#tasksCardBody");
    if (!cardBody) return;
    renderLoadingState(cardBody, "Loading tasks...");

    try {
      const qs = query.toString();
      const data = await api.get(qs ? `/tasks?${qs}` : "/tasks");
      const { tasks, total, page, pages, filters } = data;
      const hasFilters = Boolean(filters.q || filters.category || filters.priority || filters.status);
      const isAnyFilterActive = hasFilters || filters.sort !== "due";

      if (!document.querySelector("#tasksCardBody")) return;

      document.querySelector("#searchInput").value = filters.q;
      fillSelect(document.querySelector("#categoryFilter"), CATEGORIES, filters.category, "All");
      fillSelect(document.querySelector("#priorityFilter"), PRIORITIES, filters.priority, "All");
      fillSelect(document.querySelector("#statusFilter"), STATUSES, filters.status, "All");
      document.querySelector("#sortFilter").value = filters.sort;
      document.querySelector("#clearFiltersBtn").hidden = !isAnyFilterActive;

      document.querySelector("#taskCountText").textContent =
        `${total} task${total === 1 ? "" : "s"}${hasFilters ? " match your filters" : ""}`;

      if (tasks.length === 0) {
        renderEmptyState(cardBody, hasFilters);
      } else {
        const keepParams = buildFilterParams(filters);
        renderTaskTable(cardBody, tasks, page, pages, keepParams, loadTasks);
      }
    } catch (error) {
      renderErrorState(main, "Something went wrong", error.message);
    }
  }

  await loadTasks();
}
