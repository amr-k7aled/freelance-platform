'use strict';
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT || '3306'),
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'freelance_marketplace',
  // FIX #9: charset is not a direct mysql2 option — use charset in namedPlaceholders
  // mysql2 handles utf8mb4 via the database creation charset; specify here for safety
  charset:            'utf8mb4',
  timezone:           '+00:00',          // store all datetimes as UTC
  waitForConnections: true,
  connectionLimit:    20,
  queueLimit:         0,
  enableKeepAlive:    true,              // prevent PROTOCOL_CONNECTION_LOST
  keepAliveInitialDelay: 0,
});

// Test connection on startup (non-fatal if DB not yet ready)
pool.getConnection()
  .then(conn => {
    console.log('✅ MySQL connected successfully');
    conn.release();
  })
  .catch(err => {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD in .env');
  });

module.exports = pool;
