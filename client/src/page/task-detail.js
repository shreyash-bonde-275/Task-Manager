import { api } from "../components/api.js";
import { renderAppLayout } from "../components/layout.js";
import {
  PRIORITY_CLASSES,
  STATUSES,
  STATUS_CLASSES,
  createBadge,
  fillSelect,
  formatDate,
  renderErrorState,
  renderLoadingState,
  setPageTitle,
  showToast
} from "../components/utils.js";

function fillTaskDetails(task) {
  setPageTitle(task.title);
  document.querySelector("#taskTitle").textContent = task.title;
  document.querySelector("#taskMeta").textContent =
    `${task.category} · Created ${formatDate(task.createdAt)}`;

  document.querySelector("#detailStatus").replaceChildren(
    createBadge(task.status, STATUS_CLASSES[task.status] || "bg-secondary-subtle")
  );
  document.querySelector("#detailPriority").replaceChildren(
    createBadge(task.priority, PRIORITY_CLASSES[task.priority] || "text-bg-info")
  );

  const dueEl = document.querySelector("#detailDueDate");
  dueEl.replaceChildren(document.createTextNode(formatDate(task.dueDate)));
  if (task.overdue) {
    dueEl.append(createBadge("Overdue", "text-bg-danger ms-2"));
  }

  const completedCol = document.querySelector("#completedDateCol");
  if (task.completedAt) {
    completedCol.hidden = false;
    document.querySelector("#detailCompletedAt").textContent = formatDate(task.completedAt);
  } else {
    completedCol.hidden = true;
  }

  document.querySelector("#detailDescription").textContent =
    task.description || "No description added.";

  fillSelect(document.querySelector("#statusSelect"), STATUSES, task.status);
}

export async function showTaskDetailPage(app, taskId) {
  setPageTitle("Task details");
  const main = renderAppLayout(app, "tasks");

  if (!taskId) {
    renderErrorState(main, "Task not found", "No task ID was provided.", "#/tasks", "Back to tasks");
    return;
  }

  renderLoadingState(main, "Loading task details...");

  try {
    const { task } = await api.get(`/tasks/${encodeURIComponent(taskId)}`);

    main.innerHTML = `
      <div class="task-detail-page">
        <a href="#/tasks" class="d-inline-flex align-items-center gap-1 text-decoration-none small fw-semibold mb-3">
          <i class="bi bi-arrow-left" aria-hidden="true"></i>Back to tasks
        </a>

        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
          <div>
            <h1 id="taskTitle" class="h3 fw-bold mb-1"></h1>
            <p id="taskMeta" class="text-secondary mb-0"></p>
          </div>
          <div class="d-flex gap-2">
            <a id="editLink" href="#/tasks/edit?id=${encodeURIComponent(task.id)}" class="btn btn-outline-primary d-flex align-items-center gap-2">
              <i class="bi bi-pencil" aria-hidden="true"></i>Edit
            </a>
            <button id="deleteBtn" class="btn btn-outline-danger d-flex align-items-center gap-2" type="button">
              <i class="bi bi-trash" aria-hidden="true"></i>Delete
            </button>
          </div>
        </div>

        <div class="card border-0 shadow-sm card-body">
          <dl class="row g-3 mb-4">
            <div class="col-6 col-md-3">
              <dt class="small text-secondary fw-normal">Status</dt>
              <dd id="detailStatus" class="fw-semibold mb-0"></dd>
            </div>

            <div class="col-6 col-md-3">
              <dt class="small text-secondary fw-normal">Priority</dt>
              <dd id="detailPriority" class="fw-semibold mb-0"></dd>
            </div>

            <div class="col-6 col-md-3">
              <dt class="small text-secondary fw-normal">Due date</dt>
              <dd id="detailDueDate" class="fw-semibold mb-0"></dd>
            </div>

            <div id="completedDateCol" class="col-6 col-md-3" hidden>
              <dt class="small text-secondary fw-normal">Completed</dt>
              <dd id="detailCompletedAt" class="fw-semibold mb-0"></dd>
            </div>
          </dl>

          <h2 class="h5">Description</h2>
          <p id="detailDescription" class="task-description mb-0"></p>

          <form id="statusForm" class="d-flex align-items-end gap-2 pt-3 mt-4 border-top">
            <label class="form-label fw-semibold mb-0">
              Update status
              <select id="statusSelect" class="form-select mt-1" name="status"></select>
            </label>
            <button class="btn btn-primary" type="submit">Update</button>
          </form>
        </div>
      </div>
    `;

    fillTaskDetails(task);

    const deleteBtn = document.querySelector("#deleteBtn");
    deleteBtn.addEventListener("click", async () => {
      if (!window.confirm("Delete this task? This cannot be undone.")) return;
      deleteBtn.disabled = true;
      try {
        await api.delete(`/tasks/${encodeURIComponent(task.id)}`);
        showToast("Task deleted.");
        window.location.hash = "#/tasks";
      } catch (error) {
        deleteBtn.disabled = false;
        showToast(error.message, "danger");
      }
    });

    const statusForm = document.querySelector("#statusForm");
    const statusSubmitBtn = statusForm.querySelector('button[type="submit"]');
    statusForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const newStatus = document.querySelector("#statusSelect").value;
      statusSubmitBtn.disabled = true;
      try {
        const result = await api.patch(`/tasks/${encodeURIComponent(task.id)}/status`, {
          status: newStatus
        });
        showToast(`Marked ${newStatus}.`);
        fillTaskDetails(result.task);
      } catch (error) {
        showToast(error.message, "danger");
      } finally {
        statusSubmitBtn.disabled = false;
      }
    });
  } catch (error) {
    renderErrorState(main, "Something went wrong", error.message, "#/tasks", "Back to tasks");
  }
}
