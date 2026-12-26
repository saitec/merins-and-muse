import { createRoot } from "react-dom/client";
import { Site } from "./site/Site";
import "./site/site.css";

createRoot(document.getElementById("root")!).render(<Site />);
