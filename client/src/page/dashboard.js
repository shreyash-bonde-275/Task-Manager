import { api } from "../components/api.js";
import { getUser } from "../components/auth.js";
import { renderAppLayout } from "../components/layout.js";
import {
  createIcon,
  formatDate,
  getFirstName,
  renderErrorState,
  renderLoadingState,
  setPageTitle,
  showToast
} from "../components/utils.js";

const PRIORITY_DOT_COLORS = {
  High: "bg-danger",
  Medium: "bg-warning",
  Low: "bg-info"
};

function createSvg(tag, attrs = {}, text = "") {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
  if (text !== "") {
    el.textContent = text;
  }
  return el;
}

// Draw the 7-day completion trend chart inside <svg id="trendChart">.
function drawTrendChart(days) {
  const svg = document.querySelector("#trendChart");
  if (!svg || !Array.isArray(days) || days.length < 2) return;
  svg.replaceChildren();

  const width = 640;
  const height = 240;
  const left = 36;
  const right = 16;
  const top = 16;
  const bottom = 34;

  const highest = Math.max(4, ...days.map((day) => day.value));
  const maxY = Math.ceil(highest / 4) * 4;
  const stepX = (width - left - right) / (days.length - 1);
  const getY = (val) => top + (1 - val / maxY) * (height - top - bottom);

  const defs = createSvg("defs");
  const grad = createSvg("linearGradient", { id: "trendFill", x1: "0", y1: "0", x2: "0", y2: "1" });
  grad.append(
    createSvg("stop", { offset: "0%", "stop-color": "#2563eb", "stop-opacity": "0.22" }),
    createSvg("stop", { offset: "100%", "stop-color": "#2563eb", "stop-opacity": "0" })
  );
  defs.append(grad);
  svg.append(defs);

  for (let val = 0; val <= maxY; val += maxY / 4) {
    const y = getY(val);
    svg.append(
      createSvg("line", { class: "trend-grid", x1: left, x2: width - right, y1: y, y2: y }),
      createSvg("text", { class: "trend-label", x: left - 10, y: y + 4, "text-anchor": "end" }, String(val))
    );
  }

  const points = days.map((day, index) => ({
    x: left + index * stepX,
    y: getY(day.value),
    label: day.label,
    value: day.value
  }));

  const lineCoords = points.map((p) => `${p.x},${p.y}`).join(" ");
  const baselineY = getY(0);
  const areaCoords = `${lineCoords} ${points[points.length - 1].x},${baselineY} ${points[0].x},${baselineY}`;

  svg.append(
    createSvg("polygon", { points: areaCoords, fill: "url(#trendFill)" }),
    createSvg("polyline", { class: "trend-line", points: lineCoords })
  );

  for (const p of points) {
    const dot = createSvg("circle", { class: "trend-dot", cx: p.x, cy: p.y, r: "4.5" });
    dot.append(createSvg("title", {}, `${p.label}: ${p.value} completed`));

    const label = createSvg(
      "text",
      { class: "trend-label", x: p.x, y: height - 10, "text-anchor": "middle" },
      p.label
    );

    svg.append(dot, label);
  }
}

function renderUpcomingTasks(tasks, overdueCount, reloadFn) {
  const container = document.querySelector("#upcomingContainer");
  if (!container) return;
  container.replaceChildren();

  if (overdueCount > 0) {
    const alertLink = document.createElement("a");
    alertLink.href = "#/tasks?status=Pending";
    alertLink.className = "alert alert-danger py-2 d-flex align-items-center gap-2 text-decoration-none";
    alertLink.append(
      createIcon("exclamation-triangle"),
      document.createTextNode(`${overdueCount} overdue task${overdueCount === 1 ? "" : "s"} need attention`)
    );
    container.append(alertLink);
  }

  if (tasks.length === 0) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "text-center py-5 px-3";

    const title = document.createElement("p");
    title.className = "fw-semibold mb-1";
    title.textContent = "Nothing due soon.";

    const desc = document.createElement("p");
    desc.className = "text-secondary";
    desc.textContent = "Add a task with a due date and it will show up here.";

    const addBtn = document.createElement("a");
    addBtn.href = "#/tasks/new";
    addBtn.className = "btn btn-primary";
    addBtn.textContent = "Add a task";

    emptyBox.append(title, desc, addBtn);
    container.append(emptyBox);
    return;
  }

  const list = document.createElement("ul");
  list.className = "list-group list-group-flush";

  for (const task of tasks) {
    const li = document.createElement("li");
    li.className = "list-group-item d-flex align-items-center gap-3 px-0";

    const dot = document.createElement("span");
    dot.className = `rounded-circle flex-shrink-0 ${PRIORITY_DOT_COLORS[task.priority] || "bg-info"}`;
    dot.style.width = "10px";
    dot.style.height = "10px";
    dot.title = `${task.priority} priority`;

    const info = document.createElement("div");
    info.className = "flex-grow-1 text-truncate";

    const link = document.createElement("a");
    link.href = `#/tasks/view?id=${encodeURIComponent(task.id)}`;
    link.className = "fw-semibold text-body text-decoration-none d-block text-truncate";
    link.textContent = task.title;

    const meta = document.createElement("small");
    meta.className = "text-secondary";
    meta.textContent = `${task.category} · Due ${formatDate(task.dueDate)}`;

    info.append(link, meta);

    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "btn btn-sm bg-primary-subtle text-primary-emphasis flex-shrink-0";
    doneBtn.textContent = "Mark done";
    doneBtn.addEventListener("click", async () => {
      doneBtn.disabled = true;
      try {
        await api.patch(`/tasks/${encodeURIComponent(task.id)}/status`, { status: "Completed" });
        showToast(`"${task.title}" marked Completed.`);
        await reloadFn();
      } catch (error) {
        doneBtn.disabled = false;
        showToast(error.message, "danger");
      }
    });

    li.append(dot, info, doneBtn);
    list.append(li);
  }

  container.append(list);
}

export async function showDashboardPage(app) {
  setPageTitle("Dashboard");
  const main = renderAppLayout(app, "dashboard");
  const user = getUser() || { name: "Student" };

  main.innerHTML = `
    <div class="dashboard-page">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 class="h3 fw-bold mb-1">Dashboard</h1>
          <p id="welcomeText" class="text-secondary mb-0"></p>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
          <a href="#/tasks" class="stat-card stat-total d-flex flex-column justify-content-between text-white text-decoration-none rounded-4 p-4 h-100">
            <span class="stat-icon"><i class="bi bi-list-check" aria-hidden="true"></i></span>
            <div>
              <div id="totalCount" class="display-6 fw-bold">0</div>
              <div class="opacity-75">Total tasks</div>
            </div>
          </a>
        </div>

        <div class="col-6 col-xl-3">
          <a href="#/tasks?status=Pending" class="stat-card stat-pending d-flex flex-column justify-content-between text-white text-decoration-none rounded-4 p-4 h-100">
            <span class="stat-icon"><i class="bi bi-clock" aria-hidden="true"></i></span>
            <div>
              <div id="pendingCount" class="display-6 fw-bold">0</div>
              <div class="opacity-75">Pending</div>
            </div>
          </a>
        </div>

        <div class="col-6 col-xl-3">
          <a href="#/tasks?status=In%20Progress" class="stat-card stat-progress d-flex flex-column justify-content-between text-white text-decoration-none rounded-4 p-4 h-100">
            <span class="stat-icon"><i class="bi bi-arrow-repeat" aria-hidden="true"></i></span>
            <div>
              <div id="progressCount" class="display-6 fw-bold">0</div>
              <div class="opacity-75">In progress</div>
            </div>
          </a>
        </div>

        <div class="col-6 col-xl-3">
          <a href="#/tasks?status=Completed" class="stat-card stat-done d-flex flex-column justify-content-between text-white text-decoration-none rounded-4 p-4 h-100">
            <span class="stat-icon"><i class="bi bi-check2-square" aria-hidden="true"></i></span>
            <div>
              <div id="completedCount" class="display-6 fw-bold">0</div>
              <div class="opacity-75">Completed</div>
            </div>
          </a>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-xl-8">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center">
                <h2 class="h5 mb-0">Completion trend</h2>
                <span class="badge bg-primary-subtle text-primary-emphasis">Last 7 days</span>
              </div>
              <p id="weeklySummary" class="text-secondary small mb-0">Loading completion stats...</p>

              <svg
                id="trendChart"
                class="trend-chart w-100"
                viewBox="0 0 640 240"
                role="img"
                aria-label="Tasks completed per day over the last 7 days"
              ></svg>

              <div class="pt-3 mt-2 border-top">
                <div class="d-flex justify-content-between small text-secondary mb-2">
                  <span>Overall progress</span>
                  <strong id="progressRateText" class="text-body">0% complete</strong>
                </div>
                <div class="progress" style="height: 12px">
                  <div id="barDone" class="progress-bar bar-done" role="progressbar" aria-label="Completed tasks" aria-valuemin="0" aria-valuemax="100" style="width: 0%"></div>
                  <div id="barProgress" class="progress-bar bar-progress" role="progressbar" aria-label="In progress tasks" aria-valuemin="0" aria-valuemax="100" style="width: 0%"></div>
                  <div id="barPending" class="progress-bar bar-pending" role="progressbar" aria-label="Pending tasks" aria-valuemin="0" aria-valuemax="100" style="width: 0%"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="col-xl-4">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h2 class="h5 mb-0">Upcoming tasks</h2>
                <a href="#/tasks" class="small fw-semibold">View all</a>
              </div>
              <div id="upcomingContainer"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.querySelector("#welcomeText").textContent =
    `Hi ${getFirstName(user.name)}, here is where your work stands.`;

  renderLoadingState(document.querySelector("#upcomingContainer"), "Loading upcoming tasks...");

  async function loadDashboard() {
    try {
      const tzOffset = new Date().getTimezoneOffset();
      const data = await api.get(`/dashboard?tzOffset=${encodeURIComponent(tzOffset)}`);

      const totalCountEl = document.querySelector("#totalCount");
      if (!totalCountEl) return;

      totalCountEl.textContent = data.total;
      document.querySelector("#pendingCount").textContent = data.counts.Pending;
      document.querySelector("#progressCount").textContent = data.counts["In Progress"];
      document.querySelector("#completedCount").textContent = data.counts.Completed;

      const completedThisWeek = data.trend.reduce((sum, day) => sum + day.value, 0);
      document.querySelector("#weeklySummary").textContent =
        `${completedThisWeek} task${completedThisWeek === 1 ? "" : "s"} completed this week.`;

      document.querySelector("#progressRateText").textContent = `${data.rate}% complete`;

      const total = data.total || 1;
      const donePct = Math.round((data.counts.Completed / total) * 100);
      const progressPct = Math.round((data.counts["In Progress"] / total) * 100);
      const pendingPct = Math.round((data.counts.Pending / total) * 100);

      const barDone = document.querySelector("#barDone");
      const barProgress = document.querySelector("#barProgress");
      const barPending = document.querySelector("#barPending");

      barDone.style.width = `${(data.counts.Completed / total) * 100}%`;
      barDone.setAttribute("aria-valuenow", String(donePct));
      barProgress.style.width = `${(data.counts["In Progress"] / total) * 100}%`;
      barProgress.setAttribute("aria-valuenow", String(progressPct));
      barPending.style.width = `${(data.counts.Pending / total) * 100}%`;
      barPending.setAttribute("aria-valuenow", String(pendingPct));

      drawTrendChart(data.trend);
      renderUpcomingTasks(data.upcoming, data.overdue, loadDashboard);
    } catch (error) {
      renderErrorState(main, "Something went wrong", error.message);
    }
  }

  await loadDashboard();
}
