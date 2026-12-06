const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { getJwtSecret } = require('../utils/authTokens');
require('../config/env');

function getBearerToken(req) {
  const authHeader = req.get('authorization') || '';
  const [scheme, token] = authHeader.trim().split(/\s+/);

  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return null;
  }

  return token;
}

// Optimized: single JOIN query instead of 2 sequential queries.
// Before: query 1 fetches user, query 2 fetches roles/permissions separately.
// After: one query with LEFT JOINs fetches everything at once.
async function getUserWithRoles(userId) {
  try {
    const [rows] = await pool.execute(`
      SELECT
        u.id, u.email, u.full_name, u.is_active,
        r.name AS role_name,
        r.permissions AS role_permissions
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE u.id = ? AND u.is_active = 1
    `, [userId]);

    if (rows.length === 0) {
      return null;
    }

    // Aggregate roles and permissions from the denormalized result rows
    const user = {
      id: rows[0].id,
      email: rows[0].email,
      full_name: rows[0].full_name,
      is_active: rows[0].is_active,
    };

    const roles = [];
    const permissions = [];

    for (const row of rows) {
      if (row.role_name && !roles.includes(row.role_name)) {
        roles.push(row.role_name);
      }
      if (row.role_permissions) {
        try {
          const parsed = typeof row.role_permissions === 'string'
            ? JSON.parse(row.role_permissions)
            : row.role_permissions;
          if (Array.isArray(parsed)) {
            for (const perm of parsed) {
              if (!permissions.includes(perm)) {
                permissions.push(perm);
              }
            }
          }
        } catch {
          // ignore malformed permissions JSON
        }
      }
    }

    return { user, roles, permissions };
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') {
      // RBAC tables not yet migrated — degrade gracefully
      const [users] = await pool.execute(
        'SELECT id, email, full_name, is_active FROM users WHERE id = ? AND is_active = 1',
        [userId]
      );
      if (users.length === 0) return null;
      return { user: users[0], roles: [], permissions: [] };
    }
    throw error;
  }
}

// Keep the old export for any utility code that calls it directly
async function getRolesAndPermissions(userId) {
  const result = await getUserWithRoles(userId);
  if (!result) return { roles: [], permissions: [] };
  return { roles: result.roles, permissions: result.permissions };
}

const authenticate = async (req, res, next) => {
  const token = getBearerToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authorization header must be Bearer <token>',
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch (err) {
    if (err.message === 'JWT_SECRET is not configured') {
      console.error('[Auth] JWT_SECRET missing in environment');
      err.status = 500;
      return next(err);
    }

    const message = err.name === 'TokenExpiredError'
      ? 'Your session has expired. Please login again.'
      : 'Invalid session token. Please login again.';

    const error = new Error(message);
    error.status = 401;
    error.name = err.name;
    return next(error);
  }

  try {
    const result = await getUserWithRoles(decoded.id);

    if (!result) {
      return res.status(401).json({ success: false, message: 'User account is not active' });
    }

    // SECURITY FIX: Check if user is active before allowing API access
    // This prevents inactive users from using old tokens to access the API
    if (result.user.is_active === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Your account has been deactivated. Please contact support.' 
      });
    }

    req.user = {
      ...decoded,
      id: result.user.id,
      email: result.user.email,
      full_name: result.user.full_name,
      roles: result.roles,
      permissions: result.permissions,
      isAdmin: result.roles.includes('admin'),
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = { authenticate, getRolesAndPermissions };
