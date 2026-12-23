import { BrowserRouter } from "react-router-dom"
import Voyage from "@/pages/voyage"
import { ThemeProvider } from "@/theme"

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={`${import.meta.env.BASE_URL}2d`}>
        <Voyage />
      </BrowserRouter>
    </ThemeProvider>
  )
}
