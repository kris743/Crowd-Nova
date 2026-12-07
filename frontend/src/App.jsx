import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { LanguageProvider } from './contexts/LanguageContext'

// ── Layouts ──────────────────────────────────────────────────────────────────
import PublicLayout   from './layouts/PublicLayout'
import AdminLayout    from './layouts/AdminLayout'
import VisitorLayout  from './layouts/VisitorLayout'
import VolunteerLayout from './layouts/VolunteerLayout'

// ── Public pages ──────────────────────────────────────────────────────────────
import LandingPage from './pages/public/LandingPage'
import { AboutPage, GuidePage, FacilitiesPage, SafetyPage, CrowdStatusPage, ContactPage, PrivacyPage } from './pages/public/PublicPages'

// ── Auth ──────────────────────────────────────────────────────────────────────
import LoginPage from './pages/auth/LoginPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import VolunteerLoginPage from './pages/volunteer/VolunteerLoginPage'
import { AdminRoute, VolunteerRoute } from './components/RouteGuards'

// ── Visitor portal ────────────────────────────────────────────────────────────
import VisitorRegister    from './pages/visitor/VisitorRegister'
import FamilyRegister     from './pages/visitor/FamilyRegister'
import RegistrationSuccess from './pages/visitor/RegistrationSuccess'
import VisitorDashboard   from './pages/visitor/VisitorDashboard'
import VisitorQRPass      from './pages/visitor/VisitorQRPass'
import VisitorFamily      from './pages/visitor/VisitorFamily'
import VisitorHistory     from './pages/visitor/VisitorHistory'
import VisitorHelp        from './pages/visitor/VisitorHelp'
import VisitorMap         from './pages/visitor/VisitorMap'

// ── Admin portal ──────────────────────────────────────────────────────────────
import AdminDashboard     from './pages/admin/AdminDashboard'
import AdminVisitors      from './pages/admin/AdminVisitors'
import AdminCheckpoints   from './pages/admin/AdminCheckpoints'
import AdminLostFound     from './pages/admin/AdminLostFound'
import AdminEmergency     from './pages/admin/AdminEmergency'
import AdminAmbulance     from './pages/admin/AdminAmbulance'
import AdminVolunteers    from './pages/admin/AdminVolunteers'
import AdminZones         from './pages/admin/AdminZones'
import AdminAnalytics     from './pages/admin/AdminAnalytics'
import AdminCrowd         from './pages/admin/AdminCrowd'
import AdminCameras       from './pages/admin/AdminCameras'
import AdminEvents        from './pages/admin/AdminEvents'

// ── Volunteer portal ──────────────────────────────────────────────────────────
import VolunteerDashboard  from './pages/volunteer/VolunteerDashboard'
import VolunteerScanner    from './pages/volunteer/VolunteerScanner'
import VolunteerCrowd      from './pages/volunteer/VolunteerCrowd'
import VolunteerLost       from './pages/volunteer/VolunteerLost'
import VolunteerEmergency  from './pages/volunteer/VolunteerEmergency'

// ── Demo tools ────────────────────────────────────────────────────────────────
import DemoSeeder from './pages/DemoSeeder'

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background:'#1a2a52', color:'#f0f4ff', border:'1px solid #1e3460', fontSize:'13px', borderRadius:'10px' },
            success: { iconTheme:{ primary:'#F97316', secondary:'#1a2a52' } },
            error:   { iconTheme:{ primary:'#ef4444', secondary:'#1a2a52' } },
          }}
        />

        <Routes>

          {/* ── Public website ─────────────────────────────────── */}
          <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
          <Route path="/about"        element={<PublicLayout><AboutPage /></PublicLayout>} />
          <Route path="/guide"        element={<PublicLayout><GuidePage /></PublicLayout>} />
          <Route path="/facilities"   element={<PublicLayout><FacilitiesPage /></PublicLayout>} />
          <Route path="/safety"       element={<PublicLayout><SafetyPage /></PublicLayout>} />
          <Route path="/crowd-status" element={<PublicLayout><CrowdStatusPage /></PublicLayout>} />
          <Route path="/contact"      element={<PublicLayout><ContactPage /></PublicLayout>} />
          <Route path="/privacy"      element={<PublicLayout><PrivacyPage /></PublicLayout>} />

          {/* ── Auth ───────────────────────────────────────────── */}
          <Route path="/auth/login"          element={<LoginPage />} />
          <Route path="/login"               element={<LoginPage />} />
          <Route path="/admin/login"         element={<AdminLoginPage />} />
          <Route path="/admin-login"         element={<AdminLoginPage />} />
          <Route path="/volunteer/login"     element={<VolunteerLoginPage />} />
          <Route path="/volunteer-login"     element={<VolunteerLoginPage />} />
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

          {/* ── Visitor Registration (public, no auth) ─────────── */}
          <Route path="/visitor/register"         element={<PublicLayout><VisitorRegister /></PublicLayout>} />
          <Route path="/visitor/register/family"  element={<PublicLayout><FamilyRegister /></PublicLayout>} />
          <Route path="/visitor/register/success" element={<PublicLayout><RegistrationSuccess /></PublicLayout>} />

          {/* ── Visitor Portal ─────────────────────────────────── */}
          <Route path="/visitor" element={<VisitorLayout />}>
            <Route index element={<VisitorDashboard />} />
            <Route path="map"     element={<VisitorMap />} />
            <Route path="pass"    element={<VisitorQRPass />} />
            <Route path="family"  element={<VisitorFamily />} />
            <Route path="history" element={<VisitorHistory />} />
            <Route path="help"    element={<VisitorHelp />} />
          </Route>

          {/* ── Admin Portal (Protected by AdminRoute) ──────────── */}
          <Route path="/admin" element={<AdminRoute><AdminLayout><AdminDashboard /></AdminLayout></AdminRoute>} />
          <Route path="/admin/crowd"         element={<AdminRoute><AdminLayout><AdminCrowd /></AdminLayout></AdminRoute>} />
          <Route path="/admin/cameras"       element={<AdminRoute><AdminLayout><AdminCameras /></AdminLayout></AdminRoute>} />
          <Route path="/admin/visitors"      element={<AdminRoute><AdminLayout><AdminVisitors /></AdminLayout></AdminRoute>} />
          <Route path="/admin/checkpoints"   element={<AdminRoute><AdminLayout><AdminCheckpoints /></AdminLayout></AdminRoute>} />
          <Route path="/admin/lost-found"    element={<AdminRoute><AdminLayout><AdminLostFound /></AdminLayout></AdminRoute>} />
          <Route path="/admin/emergency"     element={<AdminRoute><AdminLayout><AdminEmergency /></AdminLayout></AdminRoute>} />
          <Route path="/admin/ambulance"     element={<AdminRoute><AdminLayout><AdminAmbulance /></AdminLayout></AdminRoute>} />
          <Route path="/admin/volunteers"    element={<AdminRoute><AdminLayout><AdminVolunteers /></AdminLayout></AdminRoute>} />
          <Route path="/admin/zones"         element={<AdminRoute><AdminLayout><AdminZones /></AdminLayout></AdminRoute>} />
          <Route path="/admin/analytics"     element={<AdminRoute><AdminLayout><AdminAnalytics /></AdminLayout></AdminRoute>} />
          <Route path="/admin/events"        element={<AdminRoute><AdminLayout><AdminEvents /></AdminLayout></AdminRoute>} />

          {/* ── Volunteer Portal (Protected by VolunteerRoute) ─── */}
          <Route path="/volunteer" element={<VolunteerRoute><VolunteerLayout /></VolunteerRoute>}>
            <Route index element={<VolunteerDashboard />} />
            <Route path="scanner"   element={<VolunteerScanner />} />
            <Route path="crowd"     element={<VolunteerCrowd />} />
            <Route path="lost"      element={<VolunteerLost />} />
            <Route path="emergency" element={<VolunteerEmergency />} />
          </Route>

          {/* ── Demo Tool ──────────────────────────────────────── */}
          <Route path="/demo-seeder" element={<AdminRoute><AdminLayout><DemoSeeder /></AdminLayout></AdminRoute>} />

          {/* ── Fallback ───────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </LanguageProvider>
</ThemeProvider>
  )
}
