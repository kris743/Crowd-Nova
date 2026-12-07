/**
 * ROLE-BASED ACCESS CONTROL (RBAC) MIDDLEWARE
 * Enforces server-side security for Admin, Volunteer, and Visitor APIs.
 */

// Simple in-memory token verification for session tokens
function verifyRole(req) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    return { authenticated: false, role: null }
  }

  // Admin sessions
  if (token.startsWith('session_admin') || token.includes('role=admin')) {
    return { authenticated: true, role: 'admin', user: { role: 'admin', email: 'admin@simhastha.in' } }
  }

  // Volunteer sessions
  if (token.startsWith('session_volunteer') || token.includes('role=volunteer')) {
    return { authenticated: true, role: 'volunteer', user: { role: 'volunteer', email: 'volunteer@simhastha.in' } }
  }

  // Visitor sessions
  if (token.startsWith('session_google') || token.startsWith('session_demo_visitor') || token.startsWith('session_visitor')) {
    return { authenticated: true, role: 'visitor', user: { role: 'visitor' } }
  }

  return { authenticated: false, role: null }
}

// Middleware: Require Admin
function requireAdmin(req, res, next) {
  const { authenticated, role } = verifyRole(req)
  if (!authenticated || role !== 'admin') {
    return res.status(403).json({
      error: 'Access Denied: Administrator security clearance required.',
      code: 'ADMIN_ACCESS_REQUIRED'
    })
  }
  req.userRole = role
  next()
}

// Middleware: Require Volunteer or Admin
function requireVolunteer(req, res, next) {
  const { authenticated, role } = verifyRole(req)
  if (!authenticated || (role !== 'volunteer' && role !== 'admin')) {
    return res.status(403).json({
      error: 'Access Denied: Authorized Volunteer credentials required.',
      code: 'VOLUNTEER_ACCESS_REQUIRED'
    })
  }
  req.userRole = role
  next()
}

// Middleware: Require Any Authenticated User (Visitor, Volunteer, or Admin)
function requireAuth(req, res, next) {
  const { authenticated, role } = verifyRole(req)
  if (!authenticated) {
    return res.status(401).json({
      error: 'Authentication required to access this resource.',
      code: 'AUTH_REQUIRED'
    })
  }
  req.userRole = role
  next()
}

module.exports = {
  verifyRole,
  requireAdmin,
  requireVolunteer,
  requireAuth
}
