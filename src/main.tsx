import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"

// Only so the intro can tell a hard reload from a normal one (see public/sw.js).
navigator.serviceWorker?.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
