import { api } from "../components/api.js";
import { saveAuth } from "../components/auth.js";
import { renderAuthLayout } from "../components/layout.js";
import { setPageTitle, showErrors } from "../components/utils.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function showLoginPage(app) {
  setPageTitle("Login");
  const host = renderAuthLayout(app);

  host.innerHTML = `
    <div class="card login-card border-0 shadow p-4">
      <span class="brand-mark mb-3">
        <i class="bi bi-lightning-charge-fill" aria-hidden="true"></i>
      </span>
      <h1 class="h3 fw-bold">Welcome back</h1>
      <p class="text-secondary mb-4">Log in to see your tasks.</p>

      <form id="loginForm" class="d-grid gap-3" novalidate>
        <ul id="formErrors" class="alert alert-danger ps-5 mb-0" role="alert" hidden></ul>

        <label class="form-label fw-semibold mb-0">
          Email
          <input
            class="form-control mt-1"
            type="email"
            name="email"
            autocomplete="email"
            required
            autofocus
          />
        </label>

        <label class="form-label fw-semibold mb-0">
          Password
          <input
            class="form-control mt-1"
            type="password"
            name="password"
            autocomplete="current-password"
            required
          />
        </label>

        <button id="submitBtn" class="btn btn-primary w-100" type="submit">Log in</button>
      </form>

      <p class="text-secondary text-center mt-4 mb-0">
        New here? <a href="#/register">Create an account</a>
      </p>
    </div>
  `;

  const form = document.querySelector("#loginForm");
  const errorList = document.querySelector("#formErrors");
  const submitBtn = document.querySelector("#submitBtn");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showErrors(errorList, []);

    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const clientErrors = [];
    if (!EMAIL_PATTERN.test(email)) clientErrors.push("Enter a valid email address.");
    if (!password) clientErrors.push("Password is required.");

    if (clientErrors.length > 0) {
      showErrors(errorList, clientErrors);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Logging in...";

    try {
      const data = await api.post("/auth/login", { email, password });
      saveAuth(data.token, data.user);
      window.location.hash = "#/dashboard";
    } catch (error) {
      showErrors(errorList, error.errors || [error.message]);
      submitBtn.disabled = false;
      submitBtn.textContent = "Log in";
    }
  });
}
