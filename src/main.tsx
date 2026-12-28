import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource/dela-gothic-one/vietnamese-400.css";
import "./styles/base.css";
import "./styles/import.css";
import "./styles/book.css";
import "./styles/story.css";
import "./styles/letter.css";
import App from "./App";
import ErrorBoundary from "./ui/ErrorBoundary";
import "./ui/install";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // Không đăng ký được thì app vẫn chạy khi có mạng.
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
}
