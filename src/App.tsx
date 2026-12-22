import { BrowserRouter } from "react-router-dom"
import { NavLayoutProvider } from "@/nav-layout"
import Voyage from "@/pages/voyage"
import { ThemeProvider } from "@/theme"

export default function App() {
  return (
    <ThemeProvider>
      <NavLayoutProvider>
        <BrowserRouter
          basename={`${import.meta.env.BASE_URL}2d`}
        >
          <Voyage />
        </BrowserRouter>
      </NavLayoutProvider>
    </ThemeProvider>
  )
}
