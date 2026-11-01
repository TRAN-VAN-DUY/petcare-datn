// Tạo bảng và dữ liệu mẫu: npm run db:init
import mysql from 'mysql2/promise';
import fs from 'node:fs/promises';
import { addMissingColumns } from '../database/migrations.js';
import { dbSslOption } from '../src/config/dbSsl.js';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'thu_cung_user',
  password: process.env.DB_PASSWORD || '',
  ssl: dbSslOption(),
  multipleStatements: true,
});

const dbName = process.env.DB_NAME || 'thu_cung';
const load = async (file) => (await fs.readFile(new URL(`../database/${file}`, import.meta.url), 'utf8')).replaceAll('thu_cung', dbName);

try {
  await conn.query(await load('schema.sql'));
  const added = await addMissingColumns(conn, dbName);
  await conn.query(await load('seed.sql'));
  console.log(`Đã tạo cơ sở dữ liệu ${dbName} và dữ liệu mẫu${added.length ? `. Đã thêm cột: ${added.join(', ')}` : ''}`);
} finally {
  await conn.end();
}
