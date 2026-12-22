import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import SiteShell from "@/components/templates/site-shell"
import { NavLayoutProvider } from "@/nav-layout"
import AboutPage from "@/pages/about"
import AchievementsPage from "@/pages/achievements"
import CertificationsPage from "@/pages/certifications"
import ContactPage from "@/pages/contact"
import ExperiencePage from "@/pages/experience"
import Home from "@/pages/home"
import ProjectsPage from "@/pages/projects"
import StackPage from "@/pages/stack"
import { ThemeProvider } from "@/theme"
import { useVoyage, VoyageProvider } from "@/voyage"

function Pages() {
  const { shown } = useVoyage()
  return (
    <Routes location={shown}>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/experience" element={<ExperiencePage />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/stack" element={<StackPage />} />
      <Route path="/certifications" element={<CertificationsPage />} />
      <Route path="/achievements" element={<AchievementsPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <NavLayoutProvider>
        <BrowserRouter
          basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}
        >
          <VoyageProvider>
            <SiteShell>
              <Pages />
            </SiteShell>
          </VoyageProvider>
        </BrowserRouter>
      </NavLayoutProvider>
    </ThemeProvider>
  )
}
