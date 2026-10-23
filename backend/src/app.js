import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { UPLOAD_DIR } from './services/uploadService.js';
import routes from './routes/index.js';
import { buildOpenApi } from './docs/openapi.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';

// File HTML không cache để bản build mới có hiệu lực ngay; file JS/CSS có hash trong tên nên cache lâu được.
const noCacheHtml = (res, filePath) => {
  if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
};

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  // Cho phép frontend gửi kèm cookie phiên (credentials: 'include'); origin phải là domain cụ thể, không dùng *.
  // FRONTEND_URL và các địa chỉ trong CORS_ORIGINS (frontend khác dùng chung backend). Không có Origin (Postman, curl): cho qua.
  app.use(cors({ origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // API không dùng ETag/304 và không cho trình duyệt lưu đệm: luôn trả 200 kèm dữ liệu mới (dễ debug,
  // không giữ lại dữ liệu cá nhân như lịch hẹn, hồ sơ bệnh án). File tĩnh vẫn được cache bởi express.static.
  app.set('etag', false);
  app.use(['/api', '/health'], (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/health', (req, res) => res.json({ status: true }));
  // Dùng cho dịch vụ ping (UptimeRobot, cron-job.org): truy vấn thử MySQL để cả server lẫn database có hoạt động.
  // Trả 503 khi database không truy cập được để dịch vụ ping gửi cảnh báo.
  app.get('/health/db', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: true, db: true });
    } catch (err) {
      res.status(503).json({ status: false, db: false, message: err.code || err.message });
    }
  });
  app.use('/api', routes);

  // Tài liệu API: Swagger UI tại /api-docs, bản JSON (import vào Postman, sinh code client) tại /api-docs.json.
  const openApi = buildOpenApi();
  app.get('/api-docs.json', (req, res) => res.json(openApi));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApi, {
    customSiteTitle: 'Thú Cưng API',
    swaggerOptions: { persistAuthorization: true, docExpansion: 'none' },
  }));

  // Ảnh lưu trên máy (UPLOAD_PROVIDER=local). Tên file ngẫu nhiên nên cache lâu được.
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', index: false, fallthrough: false }));

  // Khi deploy chung một dịch vụ (ví dụ Render): phục vụ luôn frontend đã build (frontend/dist) trên cùng tên miền,
  // để cookie phiên là cookie cùng trang. Chạy dev thì thư mục này chưa có và Vite tự phục vụ frontend.
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '7d', setHeaders: noCacheHtml }));
    // Mọi đường dẫn còn lại không phải /api, /socket.io: trả index.html để React Router xử lý (ví dụ /lich-hen/12).
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
