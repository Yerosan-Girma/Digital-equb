const { pool } = require('../config/db');

async function tableExists(tableName) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = ?`,
    [tableName]
  );

  return rows[0].count > 0;
}

async function columnExists(tableName, columnName) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = ?
     AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );

  return rows[0].count > 0;
}

async function indexExists(tableName, indexName) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = ?
     AND INDEX_NAME = ?`,
    [tableName, indexName]
  );

  return rows[0].count > 0;
}

async function addColumnIfMissing(tableName, columnName, definition) {
  if (await columnExists(tableName, columnName)) {
    console.log(`${tableName}.${columnName} already exists`);
    return;
  }

  console.log(`Adding ${tableName}.${columnName}...`);
  await pool.execute(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
}

async function modifyColumnIfExists(tableName, columnName, definition) {
  if (!(await columnExists(tableName, columnName))) {
    return;
  }

  console.log(`Ensuring ${tableName}.${columnName} definition...`);
  await pool.execute(`ALTER TABLE ${tableName} MODIFY COLUMN ${columnName} ${definition}`);
}

async function ensureGoogleAuthColumns() {
  if (!(await tableExists('users'))) {
    console.log('users table does not exist yet - skipping auth column migration');
    return;
  }

  await addColumnIfMissing('users', 'google_id', 'VARCHAR(255) NULL AFTER avatar_url');
  await addColumnIfMissing(
    'users',
    'auth_provider',
    "VARCHAR(30) NOT NULL DEFAULT 'local' AFTER google_id"
  );
  await addColumnIfMissing(
    'users',
    'email_verified',
    'TINYINT(1) DEFAULT 0 AFTER auth_provider'
  );

  if (!(await indexExists('users', 'unique_google_id'))) {
    console.log('Adding users.unique_google_id index...');
    await pool.execute('ALTER TABLE users ADD UNIQUE KEY unique_google_id (google_id)');
  }
}

async function ensureRbacTables() {
  console.log('Ensuring RBAC tables exist...');

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS roles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(50) NOT NULL UNIQUE,
      description TEXT,
      permissions TEXT NOT NULL,
      created_at DATETIME DEFAULT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_name (name)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS user_roles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      role_id INT NOT NULL,
      assigned_by INT NULL,
      assigned_at DATETIME DEFAULT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE KEY unique_user_role (user_id, role_id),
      INDEX idx_user_id (user_id),
      INDEX idx_role_id (role_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS admin_actions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_user_id INT NOT NULL,
      action_type VARCHAR(50) NOT NULL,
      target_type VARCHAR(50) NOT NULL,
      target_id INT,
      details TEXT,
      ip_address VARCHAR(45),
      created_at DATETIME DEFAULT NULL,
      FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_admin_user_id (admin_user_id),
      INDEX idx_action_type (action_type),
      INDEX idx_target (target_type, target_id),
      INDEX idx_created_at (created_at)
    )
  `);

  await pool.execute(`
    INSERT INTO roles (name, description, permissions)
    VALUES (
      'admin',
      'Full platform administrator with complete access to all features and data',
      '["users.view", "users.edit", "users.delete", "users.ban", "groups.view", "groups.edit", "groups.delete", "groups.force_close", "payments.view", "payments.edit", "payments.refund", "payouts.view", "payouts.edit", "analytics.view", "roles.assign", "roles.revoke", "system.manage"]'
    )
    ON DUPLICATE KEY UPDATE
      description = VALUES(description),
      permissions = VALUES(permissions)
  `);
}

async function ensureGroupMemberPaymentColumn() {
  if (!(await tableExists('group_members'))) {
    console.log('group_members table does not exist yet - skipping group member migration');
    return;
  }

  await addColumnIfMissing(
    'group_members',
    'has_paid_current_round',
    'TINYINT(1) DEFAULT 0 AFTER role'
  );
}

async function ensurePaymentTableEnumModification() {
  if (!(await tableExists('payments'))) {
    console.log('payments table does not exist yet - skipping payment table migration');
    return;
  }

  await modifyColumnIfExists('payments', 'payment_method', "ENUM('bank_transfer', 'mobile_money', 'telebirr', 'cash', 'other', 'system_auto') DEFAULT 'telebirr'");
}

async function ensureAdminUser() {
  if (!(await tableExists('users'))) {
    console.log('users table does not exist yet - skipping admin user setup');
    return;
  }

  if (!(await tableExists('roles'))) {
    console.log('roles table does not exist yet - skipping admin user setup');
    return;
  }

  if (!(await tableExists('user_roles'))) {
    console.log('user_roles table does not exist yet - skipping admin user setup');
    return;
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.log('ADMIN_EMAIL not set - skipping admin user setup');
    return;
  }

  console.log('Setting up admin user for:', adminEmail);

  // Get admin role
  const [roleRows] = await pool.execute(
    'SELECT id FROM roles WHERE name = ?',
    ['admin']
  );

  if (roleRows.length === 0) {
    console.log('Admin role not found - skipping admin user setup');
    return;
  }

  const adminRoleId = roleRows[0].id;

  // Get user by admin email
  const [userRows] = await pool.execute(
    'SELECT id FROM users WHERE email = ?',
    [adminEmail]
  );

  if (userRows.length === 0) {
    console.log('Admin user not found - user needs to register first');
    return;
  }

  const userId = userRows[0].id;

  // Check if user already has admin role
  const [existingRows] = await pool.execute(
    'SELECT id FROM user_roles WHERE user_id = ? AND role_id = ?',
    [userId, adminRoleId]
  );

  if (existingRows.length > 0) {
    console.log('Admin user already has admin role');
    return;
  }

  // Assign admin role
  await pool.execute(
    'INSERT INTO user_roles (user_id, role_id, assigned_by, assigned_at) VALUES (?, ?, ?, NOW())',
    [userId, adminRoleId, userId]
  );

  console.log('✅ Admin role assigned to:', adminEmail);
}

async function ensurePerformanceIndexes() {
  const indexSpecs = [
    ['group_members', 'idx_group_members_composite', '(user_id, group_id, role)'],
    ['equb_groups', 'idx_groups_status_created', '(status, created_at)'],
    ['payments', 'idx_payments_group_round_payer', '(group_id, round_id, payer_id)'],
    ['payments', 'idx_payments_group_round_status', '(group_id, round_number, status)'],
    ['payments', 'idx_payments_payer_status_due', '(payer_id, status, due_date)'],
    ['users', 'idx_users_email_active', '(email, is_active)'],
  ];

  // Fetch existing tables and indexes in 2 queries total instead of 12 sequential checks
  const [tableRows] = await pool.execute(
    'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE()'
  );
  const existingTables = new Set(tableRows.map((r) => r.TABLE_NAME));

  const [indexRows] = await pool.execute(
    'SELECT TABLE_NAME, INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE()'
  );
  const existingIndexes = new Set(indexRows.map((r) => `${r.TABLE_NAME}:${r.INDEX_NAME}`));

  for (const [tableName, indexName, columns] of indexSpecs) {
    if (!existingTables.has(tableName) || existingIndexes.has(`${tableName}:${indexName}`)) {
      continue;
    }
    try {
      await pool.execute(`CREATE INDEX ${indexName} ON ${tableName} ${columns}`);
      console.log(`Added index ${indexName} on ${tableName}`);
    } catch (error) {
      if (error.code !== 'ER_DUP_KEYNAME') {
        console.warn(`Index creation skipped for ${indexName}:`, error.message);
      }
    }
  }
}

async function ensureAvatarColumnCapacity() {
  try {
    const [rows] = await pool.execute(
      `SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'avatar_url'
       LIMIT 1`
    );
    if (rows.length > 0 && String(rows[0].DATA_TYPE || '').toLowerCase() === 'varchar') {
      console.log('Expanding users.avatar_url to MEDIUMTEXT for resized profile avatars...');
      await pool.execute('ALTER TABLE users MODIFY COLUMN avatar_url MEDIUMTEXT NULL');
    }
  } catch (err) {
    console.warn('Avatar column check skipped:', err.message);
  }
}

async function autoMigrate() {
  try {
    console.log('Running automatic database migrations...');

    await ensureGoogleAuthColumns();
    await ensureAvatarColumnCapacity();
    await ensureRbacTables();
    await ensureGroupMemberPaymentColumn();
    await ensurePaymentTableEnumModification();
    await ensureAdminUser();
    await ensurePerformanceIndexes();

    console.log('Automatic database migrations completed');
    
  } catch (error) {
    console.error('Migration failed:', error.message);
    throw error;
  }
}

module.exports = { autoMigrate };
