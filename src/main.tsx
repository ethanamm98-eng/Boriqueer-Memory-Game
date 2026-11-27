import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AudioProvider } from "./audio/AudioProvider";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { AccessibilityProvider } from "./context/AccessibilityContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LanguageProvider><AccessibilityProvider><AudioProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </AudioProvider></AccessibilityProvider></LanguageProvider>
  </StrictMode>,
);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  });
}
