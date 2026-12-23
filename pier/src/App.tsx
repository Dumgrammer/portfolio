import { BrowserRouter, Route, Routes } from "react-router-dom"
import PierShell from "./components/templates/pier-shell"
import { ThemeProvider } from "@/theme"

/** The pier: Docker's whale at its mooring, with a section in every container. */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={`${import.meta.env.BASE_URL}pier`}>
        <Routes>
          <Route path="/:spot?" element={<PierShell />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
