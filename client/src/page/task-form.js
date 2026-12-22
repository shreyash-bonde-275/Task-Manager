import { api } from "../components/api.js";
import { renderAppLayout } from "../components/layout.js";
import {
  CATEGORIES,
  DESCRIPTION_MAX,
  PRIORITIES,
  STATUSES,
  TITLE_MAX,
  fillSelect,
  formatDate,
  renderErrorState,
  renderLoadingState,
  setPageTitle,
  showErrors,
  showToast,
  toInputDate
} from "../components/utils.js";

function renderTaskForm(main, { heading, subtitle, task, submitLabel, pendingLabel, cancelHref, onSubmit }) {
  main.innerHTML = `
    <div class="task-form-page">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 id="formHeading" class="h3 fw-bold mb-1"></h1>
          <p id="formSubtitle" class="text-secondary mb-0"></p>
        </div>
      </div>

      <form id="taskForm" class="card border-0 shadow-sm card-body" novalidate>
        <div class="row g-3">
          <div class="col-12">
            <ul id="formErrors" class="alert alert-danger ps-5 mb-0" role="alert" hidden></ul>
          </div>

          <div class="col-12">
            <label class="form-label w-100 fw-semibold">
              Title
              <input id="titleInput" class="form-control mt-1" type="text" name="title" maxlength="120" required />
            </label>
          </div>

          <div class="col-12">
            <label class="form-label w-100 fw-semibold">
              Description
              <textarea id="descriptionInput" class="form-control mt-1" name="description" rows="4" maxlength="1000"></textarea>
            </label>
          </div>

          <div class="col-12 col-md-6">
            <label class="form-label w-100 fw-semibold">
              Category
              <select id="categorySelect" class="form-select mt-1" name="category"></select>
            </label>
          </div>

          <div class="col-12 col-md-6">
            <label class="form-label w-100 fw-semibold">
              Due date
              <input id="dueDateInput" class="form-control mt-1" type="date" name="dueDate" required />
            </label>
          </div>

          <div class="col-12 col-md-6">
            <label class="form-label w-100 fw-semibold">
              Priority
              <select id="prioritySelect" class="form-select mt-1" name="priority"></select>
            </label>
          </div>

          <div class="col-12 col-md-6">
            <label class="form-label w-100 fw-semibold">
              Status
              <select id="statusSelect" class="form-select mt-1" name="status"></select>
            </label>
          </div>

          <div class="col-12 d-flex gap-2">
            <button id="submitBtn" class="btn btn-primary" type="submit"></button>
            <a id="cancelBtn" class="btn btn-outline-secondary">Cancel</a>
          </div>
        </div>
      </form>
    </div>
  `;

  document.querySelector("#formHeading").textContent = heading;
  document.querySelector("#formSubtitle").textContent = subtitle;
  document.querySelector("#submitBtn").textContent = submitLabel;
  document.querySelector("#cancelBtn").href = cancelHref;

  document.querySelector("#titleInput").value = task.title;
  document.querySelector("#descriptionInput").value = task.description;
  document.querySelector("#dueDateInput").value = toInputDate(task.dueDate);
  fillSelect(document.querySelector("#categorySelect"), CATEGORIES, task.category);
  fillSelect(document.querySelector("#prioritySelect"), PRIORITIES, task.priority);
  fillSelect(document.querySelector("#statusSelect"), STATUSES, task.status);

  const form = document.querySelector("#taskForm");
  const errorList = document.querySelector("#formErrors");
  const submitBtn = document.querySelector("#submitBtn");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showErrors(errorList, []);

    const values = {
      title: form.elements.title.value.trim(),
      description: form.elements.description.value.trim(),
      category: form.elements.category.value,
      dueDate: form.elements.dueDate.value,
      priority: form.elements.priority.value,
      status: form.elements.status.value
    };

    const clientErrors = [];
    if (!values.title) clientErrors.push("Title is required.");
    if (values.title.length > TITLE_MAX) clientErrors.push(`Title can be at most ${TITLE_MAX} characters.`);
    if (values.description.length > DESCRIPTION_MAX) {
      clientErrors.push(`Description can be at most ${DESCRIPTION_MAX} characters.`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) {
      clientErrors.push("Enter a valid due date.");
    }

    if (clientErrors.length > 0) {
      showErrors(errorList, clientErrors);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = pendingLabel;

    try {
      await onSubmit(values);
    } catch (error) {
      showErrors(errorList, error.errors || [error.message]);
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
    }
  });
}

export function showNewTaskPage(app) {
  setPageTitle("New task");
  const main = renderAppLayout(app, "task-new");

  renderTaskForm(main, {
    heading: "New task",
    subtitle: "Set a due date and priority so it shows up on your dashboard.",
    task: {
      title: "",
      description: "",
      category: "Academic",
      priority: "Medium",
      status: "Pending",
      dueDate: ""
    },
    submitLabel: "Create task",
    pendingLabel: "Creating...",
    cancelHref: "#/tasks",
    onSubmit: async (values) => {
      await api.post("/tasks", values);
      showToast("Task created.");
      window.location.hash = "#/tasks";
    }
  });
}

export async function showEditTaskPage(app, taskId) {
  setPageTitle("Edit task");
  const main = renderAppLayout(app, "tasks");

  if (!taskId) {
    renderErrorState(main, "Task not found", "No task ID was provided.", "#/tasks", "Back to tasks");
    return;
  }

  renderLoadingState(main, "Loading task...");

  try {
    const { task } = await api.get(`/tasks/${encodeURIComponent(taskId)}`);
    renderTaskForm(main, {
      heading: "Edit task",
      subtitle: `Created ${formatDate(task.createdAt)}`,
      task,
      submitLabel: "Save changes",
      pendingLabel: "Saving...",
      cancelHref: `#/tasks/view?id=${encodeURIComponent(task.id)}`,
      onSubmit: async (values) => {
        await api.put(`/tasks/${encodeURIComponent(taskId)}`, values);
        showToast("Task updated.");
        window.location.hash = `#/tasks/view?id=${encodeURIComponent(taskId)}`;
      }
    });
  } catch (error) {
    renderErrorState(main, "Something went wrong", error.message, "#/tasks", "Back to tasks");
  }
}
