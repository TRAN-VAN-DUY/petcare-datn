// Tạo bảng và dữ liệu mẫu: npm run db:init
import fs from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { dbSslOption } from '../src/config/dbSsl.js';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'sangbx',
  password: process.env.DB_PASSWORD || '',
  ssl: dbSslOption(),
  multipleStatements: true,
});

const dbName = process.env.DB_NAME || 'thu_cung';
const load = async (file) => (await fs.readFile(new URL(`../database/${file}`, import.meta.url), 'utf8')).replaceAll('thu_cung', dbName);

try {
  await conn.query(await load('schema.sql'));
  await conn.query(await load('seed.sql'));
  console.log(`Đã tạo cơ sở dữ liệu ${dbName} và dữ liệu mẫu`);
} finally {
  await conn.end();
}
