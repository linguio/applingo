import { createRoot } from "react-dom/client";
import logo from "../../assets/applingo-windows.svg";
import "./style.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing AppLingo root element");
}

createRoot(root).render(
  <main>
    <div className="brand">
      <img src={logo} alt="" width={128} height={128} />
      <h1>AppLingo</h1>
    </div>
  </main>,
);
