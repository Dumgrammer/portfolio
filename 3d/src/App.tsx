import { BrowserRouter, Route, Routes } from "react-router-dom"
import LogShell from "~/components/templates/log-shell"
import Harbor from "~/pages/harbor"
import Logbook from "~/pages/logbook"
import SiteShell from "~/components/templates/site-shell"
import { ThemeProvider } from "@/theme"

/**
 * Every address under /3d opens the same harbor, at a different point of the
 * journey. The captain's log at /log is a notebook on a desk.
 */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
        <Routes>
          <Route
            path="/log/:slug?"
            element={
              <LogShell>
                <Logbook />
              </LogShell>
            }
          />
          <Route
            path="*"
            element={
              <SiteShell>
                <Harbor />
              </SiteShell>
            }
          />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
