import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Capture errors that otherwise look like a "white screen".
window.addEventListener("error", (event) => {
  try {
    localStorage.setItem(
      "app_last_window_error",
      JSON.stringify({
        message: event.error?.message || event.message,
        stack: event.error?.stack,
        at: new Date().toISOString(),
      })
    );
  } catch {
    // ignore
  }
});

window.addEventListener("unhandledrejection", (event) => {
  try {
    const reason: any = (event as PromiseRejectionEvent).reason;
    localStorage.setItem(
      "app_last_unhandled_rejection",
      JSON.stringify({
        message: reason?.message || String(reason),
        stack: reason?.stack,
        at: new Date().toISOString(),
      })
    );
  } catch {
    // ignore
  }
});

createRoot(document.getElementById("root")!).render(<App />);
