import { BrowserRouter, Route, Routes } from "react-router-dom"
import PierShell from "./components/templates/pier-shell"
import { ThemeProvider } from "@/theme"

/** The pier: Karl's room, the ship outside it, and a section behind most things in them. */
export default function App() {
  return (
    <ThemeProvider first="light">
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
        <Routes>
          <Route path="/:spot?" element={<PierShell />} />
          {/* an address nothing is at */}
          <Route path="*" element={<PierShell />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
