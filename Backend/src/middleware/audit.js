const { pool } = require('../config/db');

const SENSITIVE_KEYS = new Set([
  'password',
  'current_password',
  'new_password',
  'confirm_password',
  'password_hash',
  'token',
  'credential',
  'idToken',
]);

function sanitizePayload(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizePayload);
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(key)) {
      sanitized[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      sanitized[key] = sanitizePayload(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Middleware to log admin actions to audit log
 * Should be placed after authentication but before the route handler
 */
const auditLog = (actionType, targetType, getTargetId = null, getDetails = null) => {
  return async (req, res, next) => {
    const originalSend = res.send;

    res.send = async function (data) {
      try {
        if (req.user && req.user.isAdmin && res.statusCode >= 200 && res.statusCode < 300) {
          const targetId = getTargetId ? getTargetId(req) : req.params.id || null;
          const details = getDetails ? sanitizePayload(getDetails(req, data)) : {};

          details.requestBody = sanitizePayload(req.body || {});
          details.requestParams = req.params || {};
          details.requestQuery = req.query || {};

          const ipAddress = req.headers['x-forwarded-for'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            null;

          await pool.execute(`
            INSERT INTO admin_actions
            (admin_user_id, action_type, target_type, target_id, details, ip_address, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
          `, [
            req.user.id,
            actionType,
            targetType,
            targetId,
            JSON.stringify(details),
            ipAddress
          ]);
        }
      } catch (error) {
        console.error('Failed to log admin action:', error);
      }

      originalSend.call(this, data);
    };

    next();
  };
};

const simpleAudit = (actionType, targetType) => auditLog(actionType, targetType);

/**
 * Get audit logs (admin only)
 */
const getAuditLogs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      admin_user_id,
      action_type,
      target_type,
      start_date,
      end_date,
      search
    } = req.query;

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (admin_user_id) {
      whereClause += ' AND aa.admin_user_id = ?';
      params.push(admin_user_id);
    }

    if (action_type) {
      whereClause += ' AND aa.action_type = ?';
      params.push(action_type);
    }

    if (target_type) {
      whereClause += ' AND aa.target_type = ?';
      params.push(target_type);
    }

    if (start_date) {
      whereClause += ' AND DATE(aa.created_at) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      whereClause += ' AND DATE(aa.created_at) <= ?';
      params.push(end_date);
    }

    if (search) {
      const term = `%${search}%`;
      whereClause += ' AND (aa.action_type LIKE ? OR aa.target_type LIKE ? OR aa.details LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)';
      params.push(term, term, term, term, term);
    }

    const countQuery = `
      SELECT COUNT(*) as total
      FROM admin_actions aa
      LEFT JOIN users u ON aa.admin_user_id = u.id
      ${whereClause}
    `;

    const dataQuery = `
      SELECT
        aa.id, aa.admin_user_id, aa.action_type, aa.target_type,
        aa.target_id, aa.details, aa.ip_address, aa.created_at,
        u.full_name as admin_name, u.email as admin_email
      FROM admin_actions aa
      LEFT JOIN users u ON aa.admin_user_id = u.id
      ${whereClause}
      ORDER BY aa.created_at DESC, aa.id DESC
      LIMIT ${safeLimit} OFFSET ${offset}
    `;

    const [[countRows], [rows]] = await Promise.all([
      pool.execute(countQuery, params),
      pool.execute(dataQuery, params),
    ]);

    const total = countRows[0]?.total || 0;

    return res.json({
      success: true,
      data: {
        logs: rows,
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          pages: Math.ceil(total / safeLimit)
        }
      }
    });
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') {
      return res.json({
        success: true,
        data: {
          logs: [],
          pagination: { page: 1, limit: 50, total: 0, pages: 0 }
        }
      });
    }
    console.error('Failed to fetch audit logs:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch audit logs'
    });
  }
};

module.exports = {
  auditLog,
  simpleAudit,
  getAuditLogs
};
