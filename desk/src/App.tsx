import { BrowserRouter, Route, Routes } from "react-router-dom"
import DeskShell from "./components/templates/desk-shell"
import { ThemeProvider } from "@/theme"

/** The desk: Karl's room, where everything worth a look opens a section. */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={`${import.meta.env.BASE_URL}desk`}>
        <Routes>
          <Route path="/:spot?" element={<DeskShell />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
