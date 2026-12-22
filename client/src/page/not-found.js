import { isLoggedIn } from "../components/auth.js";
import { renderAppLayout, renderAuthLayout } from "../components/layout.js";
import { renderErrorState, setPageTitle } from "../components/utils.js";

export function showNotFoundPage(app) {
  setPageTitle("Page not found");
  const loggedIn = isLoggedIn();
  const backHref = loggedIn ? "#/dashboard" : "#/login";
  const backLabel = loggedIn ? "Back to dashboard" : "Back to login";

  if (loggedIn) {
    const main = renderAppLayout(app, "");
    renderErrorState(main, "404", "The page you are looking for does not exist.", backHref, backLabel);
  } else {
    const host = renderAuthLayout(app);
    const box = document.createElement("div");
    box.style.maxWidth = "480px";
    box.style.width = "100%";
    host.append(box);
    renderErrorState(box, "404", "The page you are looking for does not exist.", backHref, backLabel);
  }
}
