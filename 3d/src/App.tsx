import { BrowserRouter } from "react-router-dom"
import SiteShell from "~/components/templates/site-shell"
import Harbor from "~/pages/harbor"
import { ThemeProvider } from "@/theme"

/** Every address opens the same harbor, at a different point of the journey. */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter
        basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}
      >
        <SiteShell>
          <Harbor />
        </SiteShell>
      </BrowserRouter>
    </ThemeProvider>
  )
}
