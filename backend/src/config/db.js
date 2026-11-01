import mysql from 'mysql2/promise';
import { env } from './env.js';
import { dbSslOption } from './dbSsl.js';

// dateStrings: giữ DATETIME dạng 'YYYY-MM-DD HH:mm:ss' theo giờ của phòng khám, không đổi múi giờ.
const { timeZone, ...dbConfig } = env.db;

export const pool = mysql.createPool({
  ...dbConfig,
  ssl: dbSslOption(),
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  charset: 'utf8mb4',
});

// Mỗi kết nối mới dùng giờ Việt Nam cho NOW() và CURRENT_TIMESTAMP (cột created_at, updated_at…).
pool.on('connection', (conn) => {
  conn.query(`SET time_zone = '${timeZone}'`);
});

export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

// Chạy một nhóm câu lệnh trong transaction; fn nhận connection.
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
