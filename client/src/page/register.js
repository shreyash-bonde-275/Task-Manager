import { api } from "../components/api.js";
import { renderAuthLayout } from "../components/layout.js";
import { setPageTitle, showErrors, showToast } from "../components/utils.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function showRegisterPage(app) {
  setPageTitle("Create account");
  const host = renderAuthLayout(app);

  host.innerHTML = `
    <div class="card register-card border-0 shadow p-4">
      <span class="brand-mark mb-3">
        <i class="bi bi-lightning-charge-fill" aria-hidden="true"></i>
      </span>
      <h1 class="h3 fw-bold">Create your account</h1>
      <p class="text-secondary mb-4">Track assignments, exams and projects in one place.</p>

      <form id="registerForm" class="d-grid gap-3" novalidate>
        <ul id="formErrors" class="alert alert-danger ps-5 mb-0" role="alert" hidden></ul>

        <label class="form-label fw-semibold mb-0">
          Full name
          <input
            class="form-control mt-1"
            type="text"
            name="name"
            autocomplete="name"
            maxlength="60"
            required
            autofocus
          />
        </label>

        <label class="form-label fw-semibold mb-0">
          Email
          <input
            class="form-control mt-1"
            type="email"
            name="email"
            autocomplete="email"
            required
          />
        </label>

        <label class="form-label fw-semibold mb-0">
          Password (8+ characters)
          <input
            class="form-control mt-1"
            type="password"
            name="password"
            autocomplete="new-password"
            minlength="8"
            maxlength="128"
            required
          />
        </label>

        <label class="form-label fw-semibold mb-0">
          Confirm password
          <input
            class="form-control mt-1"
            type="password"
            name="confirmPassword"
            autocomplete="new-password"
            maxlength="128"
            required
          />
        </label>

        <button id="submitBtn" class="btn btn-primary w-100" type="submit">Create account</button>
      </form>

      <p class="text-secondary text-center mt-4 mb-0">
        Already registered? <a href="#/login">Log in</a>
      </p>
    </div>
  `;

  const form = document.querySelector("#registerForm");
  const errorList = document.querySelector("#formErrors");
  const submitBtn = document.querySelector("#submitBtn");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showErrors(errorList, []);

    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const confirmPassword = form.elements.confirmPassword.value;

    const clientErrors = [];
    if (name.length < 2 || name.length > 60) clientErrors.push("Name must be 2 to 60 characters.");
    if (!EMAIL_PATTERN.test(email)) clientErrors.push("Enter a valid email address.");
    if (password.length < 8) clientErrors.push("Password must be at least 8 characters.");
    if (password !== confirmPassword) clientErrors.push("Passwords do not match.");

    if (clientErrors.length > 0) {
      showErrors(errorList, clientErrors);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";

    try {
      await api.post("/auth/register", { name, email, password, confirmPassword });
      showToast("Account created. Log in to start adding tasks.");
      window.location.hash = "#/login";
    } catch (error) {
      showErrors(errorList, error.errors || [error.message]);
      submitBtn.disabled = false;
      submitBtn.textContent = "Create account";
    }
  });
}
