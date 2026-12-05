const mysql = require('mysql2/promise');
require('./env');

// Determine if we're using TiDB (check if host contains 'tidbcloud.com')
const isTiDB = Boolean(process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com'));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT, 10) || 20,
  queueLimit: 100,
  maxIdle: 10,
  idleTimeout: 60000,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  timezone: '+00:00',
  multipleStatements: true,
  namedPlaceholders: true,
  // Enable SSL for TiDB Cloud (required for secure connections)
  ssl: isTiDB ? {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true
  } : undefined
});

pool.on('error', (err) => {
  console.warn('MySQL pool error (connection will recycle):', err.code || err.message);
});

async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('MySQL connected successfully to database:', process.env.DB_NAME);
    conn.release();
  } catch (err) {
    console.error('MySQL connection failed:', err.message);
    console.error('DB_HOST:', process.env.DB_HOST);
    console.error('DB_NAME:', process.env.DB_NAME);
    process.exit(1);
  }
}

module.exports = { pool, testConnection };
