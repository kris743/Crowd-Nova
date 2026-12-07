import { Navigate, useLocation } from 'react-router-dom'

/**
 * Route guard for Admin Portal (/admin/*)
 * Strictly requires active administrator session.
 * Unauthorized visitors or volunteers are redirected to /admin/login.
 */
export function AdminRoute({ children }) {
  const location = useLocation()
  let isAuthenticatedAdmin = false

  try {
    const adminSession = localStorage.getItem('simhastha_admin_session')
    const role = localStorage.getItem('simhastha_role')
    const generalSession = JSON.parse(localStorage.getItem('simhastha_session') || '{}')

    if (
      adminSession ||
      role === 'admin' ||
      generalSession.role === 'admin' ||
      generalSession.user?.role === 'admin'
    ) {
      isAuthenticatedAdmin = true
    }
  } catch (_) {}

  if (!isAuthenticatedAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  return children
}

export function VolunteerRoute({ children }) {
  const location = useLocation()
  let isAuthorizedStaff = false

  try {
    const volunteerSession = localStorage.getItem('simhastha_volunteer_session')
    const adminSession = localStorage.getItem('simhastha_admin_session')
    const role = localStorage.getItem('simhastha_role')
    const generalSession = JSON.parse(localStorage.getItem('simhastha_session') || '{}')

    if (
      volunteerSession ||
      adminSession ||
      role === 'volunteer' ||
      role === 'admin' ||
      generalSession.role === 'volunteer' ||
      generalSession.role === 'admin' ||
      generalSession.user?.role === 'volunteer' ||
      generalSession.user?.role === 'admin'
    ) {
      isAuthorizedStaff = true
    }
  } catch (_) {}

  if (!isAuthorizedStaff) {
    return <Navigate to="/volunteer/login" state={{ from: location }} replace />
  }

  return children
}
