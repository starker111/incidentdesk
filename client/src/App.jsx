import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import SiteNavigation from './components/SiteNavigation'
import AdminUsersPage from './pages/AdminUsersPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import WorkspacePage from './pages/WorkspacePage'
import IncidentListPage from './features/incidents/IncidentListPage'
import IncidentFormPage from './features/incidents/IncidentFormPage'
import IncidentDetailPage from './features/incidents/IncidentDetailPage'
import DashboardPage from './pages/DashboardPage'
import { useAuth } from './auth/useAuth'

function NotFoundPage() {
  return <section className="mx-auto max-w-7xl px-6 py-24 sm:px-10"><h1 className="text-3xl font-semibold">Page not found</h1><p className="mt-3 text-slate-600">That IncidentDesk page does not exist.</p></section>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ApplicationFrame />
      </AuthProvider>
    </BrowserRouter>
  )
}

function ApplicationFrame() {
  const { user, loading } = useAuth()
  return (
        <div className={`app-root ${user && !loading ? 'app-root-authenticated' : ''}`}>
          <SiteNavigation />
          <main className="app-main">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/workspace" element={<WorkspacePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/incidents" element={<IncidentListPage />} />
              <Route path="/incidents/:incidentId" element={<IncidentDetailPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['Admin', 'Engineer']} />}>
              <Route path="/incidents/new" element={<IncidentFormPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['Admin']} />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>
            <Route path="/not-found" element={<NotFoundPage />} />
            <Route path="*" element={<Navigate to="/not-found" replace />} />
          </Routes>
          </main>
          {!user && <footer className="public-footer"><span>IncidentDesk · Incident operations</span><span>Secure response workspace</span></footer>}
        </div>
  )
}
