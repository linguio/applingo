import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Overlay from "./Overlay";
import Showcase from "./Showcase";
import { AppToastProvider } from "./components/ui/primitives";
import { PreferencesProvider } from "./lib/preferences";

const root = document.getElementById("root")!;
const mode = new URLSearchParams(location.search).get("window");
const isOverlay = mode === "overlay";
root.classList.toggle("overlay-root", isOverlay);

createRoot(root).render(
  <StrictMode>
    {isOverlay ? (
      <Overlay />
    ) : (
      <PreferencesProvider>
        <AppToastProvider>{mode === "showcase" ? <Showcase /> : <App />}</AppToastProvider>
      </PreferencesProvider>
    )}
  </StrictMode>,
);
