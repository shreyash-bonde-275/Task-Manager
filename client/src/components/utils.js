export const CATEGORIES = ["Academic", "Assignment", "Exam", "Project", "Personal", "Other"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "Completed"];

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 1000;
export const SITE_NAME = "Task Manager";

export function setPageTitle(pageTitle) {
  document.title = pageTitle ? `${pageTitle} | ${SITE_NAME}` : SITE_NAME;
}

export const STATUS_CLASSES = {
  Pending: "bg-info-subtle text-info-emphasis",
  "In Progress": "bg-primary-subtle text-primary-emphasis",
  Completed: "bg-secondary-subtle text-secondary-emphasis"
};

export const PRIORITY_CLASSES = {
  High: "text-bg-danger",
  Medium: "text-bg-warning",
  Low: "text-bg-info"
};

export function formatDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });
}

export function toInputDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function getInitials(name) {
  const letters = String(name || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return letters || "?";
}

export function getFirstName(name) {
  return String(name || "Student").trim().split(/\s+/)[0] || "Student";
}

// Fill a <select> element with <option> items.
export function fillSelect(selectElement, options, selectedValue = "", allLabel = "") {
  selectElement.replaceChildren();

  if (allLabel) {
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = allLabel;
    selectElement.append(allOption);
  }

  for (const item of options) {
    const option = document.createElement("option");
    option.value = item;
    option.textContent = item;
    if (item === selectedValue) {
      option.selected = true;
    }
    selectElement.append(option);
  }
}

// Show or hide form validation errors inside a <ul> box.
export function showErrors(errorList, messages) {
  errorList.replaceChildren();
  for (const msg of messages) {
    const li = document.createElement("li");
    li.textContent = msg;
    errorList.append(li);
  }
  errorList.hidden = messages.length === 0;
}

export function createBadge(text, className) {
  const span = document.createElement("span");
  span.className = `badge rounded-pill ${className}`;
  span.textContent = text;
  return span;
}

export function createIcon(name) {
  const icon = document.createElement("i");
  icon.className = `bi bi-${name}`;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

// Show a small popup toast in the bottom-right corner.
let toastContainer = null;

export function showToast(message, type = "primary") {
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.className = "toast-container position-fixed bottom-0 end-0 p-3";
    toastContainer.setAttribute("aria-live", "polite");
    toastContainer.setAttribute("aria-atomic", "true");
    document.body.append(toastContainer);
  }

  const toast = document.createElement("div");
  toast.className = `toast show align-items-center border-0 text-bg-${type}`;
  toast.setAttribute("role", "status");

  const flex = document.createElement("div");
  flex.className = "d-flex";

  const body = document.createElement("div");
  body.className = "toast-body fw-semibold";
  body.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn-close btn-close-white me-2 m-auto";
  closeBtn.setAttribute("aria-label", "Close");
  closeBtn.addEventListener("click", () => toast.remove());

  flex.append(body, closeBtn);
  toast.append(flex);
  toastContainer.append(toast);

  setTimeout(() => toast.remove(), 3500);
}

// Show a centered spinner inside a container while async data loads.
export function renderLoadingState(container, message = "Loading...") {
  container.replaceChildren();

  const wrapper = document.createElement("div");
  wrapper.className = "d-flex flex-column align-items-center justify-content-center py-5 text-secondary";
  wrapper.setAttribute("role", "status");

  const spinner = document.createElement("div");
  spinner.className = "spinner-border text-primary mb-3";
  spinner.setAttribute("aria-hidden", "true");

  const text = document.createElement("p");
  text.className = "mb-0 small fw-semibold";
  text.textContent = message;

  wrapper.append(spinner, text);
  container.append(wrapper);
}

// Show a centered error card inside a container.
export function renderErrorState(
  container,
  title = "Something went wrong",
  message = "",
  backHref = "#/dashboard",
  backLabel = "Back to dashboard"
) {
  container.replaceChildren();

  const card = document.createElement("div");
  card.className = "card border-0 shadow-sm text-center p-5";

  const heading = document.createElement("h1");
  heading.className = "display-5 fw-bold text-primary";
  heading.textContent = title;

  const text = document.createElement("p");
  text.className = "text-secondary";
  text.textContent = message;

  const linkWrap = document.createElement("div");
  const link = document.createElement("a");
  link.href = backHref;
  link.className = "btn btn-primary";
  link.textContent = backLabel;
  linkWrap.append(link);

  card.append(heading, text, linkWrap);
  container.append(card);
}
