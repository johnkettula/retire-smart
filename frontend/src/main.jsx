import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

// If something breaks during startup, show the error instead of a blank screen
function showStartupError(message) {
  document.getElementById("ld").style.display = "none";
  document.getElementById("err").style.display = "block";
  document.getElementById("err-msg").textContent = message || "Unknown error";
}
window.addEventListener("error", (e) => showStartupError(e.error?.stack || e.error?.message || e.message));
window.addEventListener("unhandledrejection", (e) => showStartupError(e.reason?.stack || e.reason?.message || String(e.reason)));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
document.getElementById("ld").style.display = "none";

// Offline support (only works over https or on localhost)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
