import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import Overlay from "./Overlay";

const root = document.getElementById("root")!;
const overlay = new URLSearchParams(location.search).get("window") === "overlay";
root.classList.toggle("overlay-root", overlay);
createRoot(root).render(
  <StrictMode>
    {overlay ? <Overlay /> : <App />}
  </StrictMode>,
);
