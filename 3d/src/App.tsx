import { BrowserRouter, Route, Routes } from "react-router-dom"
import LogShell from "~/components/templates/log-shell"
import Harbor from "~/pages/harbor"
import LogEntryPage from "~/pages/log-entry"
import Logbook from "~/pages/logbook"
import SiteShell from "~/components/templates/site-shell"
import { ThemeProvider } from "@/theme"

/**
 * Every address opens the same harbor, at a different point of the journey,
 * except the captain's log, which has pages of its own.
 */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
        <Routes>
          <Route
            path="/log"
            element={
              <LogShell>
                <Logbook />
              </LogShell>
            }
          />
          <Route
            path="/log/:slug"
            element={
              <LogShell>
                <LogEntryPage />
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
