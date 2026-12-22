import { clearAuth, getToken } from "./auth.js";
import { showToast } from "./utils.js";

const REQUEST_TIMEOUT_MS = 15000;

// Send HTTP requests to the Express API using fetch and JWT.
async function request(method, url, body) {
  const headers = {
    "Content-Type": "application/json"
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const options = {
    method,
    headers,
    signal: controller.signal
  };

  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${url}`, options);
  } catch (error) {
    clearTimeout(timeoutId);
    const networkMessage =
      error.name === "AbortError"
        ? "Request timed out. Please try again."
        : "Unable to reach the server. Check your connection and try again.";
    const netError = new Error(networkMessage);
    netError.errors = [networkMessage];
    throw netError;
  } finally {
    clearTimeout(timeoutId);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !url.startsWith("/auth/")) {
      clearAuth();
      if (window.location.hash !== "#/login") {
        showToast("Your session ended. Log in again.", "danger");
        window.location.hash = "#/login";
      }
    }

    const message = (data && data.message) || `Request failed (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    error.errors = (data && data.errors) || [message];
    throw error;
  }

  return data;
}

export const api = {
  get: (url) => request("GET", url),
  post: (url, body = {}) => request("POST", url, body),
  put: (url, body) => request("PUT", url, body),
  patch: (url, body) => request("PATCH", url, body),
  delete: (url) => request("DELETE", url)
};
