// Kiểm tra kiến trúc 4 lớp: Routes → Controllers → Services → Models.
// Quét mọi file .js trong src/, đọc các câu import và báo lỗi khi một lớp gọi sai lớp.
// Chạy: npm run check:layers  (thoát với mã 1 nếu có vi phạm)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Mặc định quét backend/src; có thể truyền thư mục khác: node scripts/checkLayers.js <thư mục src>
const SRC = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../src'));

// Lớp của file = thư mục con đầu tiên trong src/ (routes, controllers, services, models…).
const layerOf = (file) => path.relative(SRC, file).split(path.sep)[0];

// Lớp nào không được import lớp nào, kèm lý do để in ra.
const RULES = {
  controllers: { models: 'controller phải gọi service, không gọi thẳng model' },
  routes: {
    models: 'route chỉ dùng controller và middleware',
    services: 'route chỉ dùng controller và middleware',
  },
  services: { controllers: 'service không được phụ thuộc controller' },
  models: {
    services: 'model chỉ chứa câu SQL, không gọi service',
    controllers: 'model chỉ chứa câu SQL, không gọi controller',
  },
};

// import x from '...', import '...', export ... from '...', import('...')
const IMPORT_REGEX = /(?:^|[\s;])(?:import|export)\s+(?:[^;'"]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function listJsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listJsFiles(full);
    return e.isFile() && e.name.endsWith('.js') ? [full] : [];
  });
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

const violations = [];
const files = listJsFiles(SRC);
for (const file of files) {
  const rules = RULES[layerOf(file)];
  if (!rules) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(IMPORT_REGEX)) {
    const spec = m[1] || m[2];
    if (!spec.startsWith('.')) continue; // thư viện ngoài (express, mysql2…)
    const target = path.resolve(path.dirname(file), spec);
    if (!target.startsWith(SRC + path.sep)) continue;
    const reason = rules[layerOf(target)];
    if (reason) {
      violations.push(`${path.relative(SRC, file).split(path.sep).join('/')}:${lineOf(text, m.index + m[0].indexOf(spec))}  import '${spec}'  → ${reason}`);
    }
  }
}

if (violations.length) {
  console.error(`Sai kiến trúc phân lớp (${violations.length} vi phạm):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}
console.log(`Kiến trúc phân lớp đúng: đã kiểm tra ${files.length} file trong src/, 0 vi phạm.`);
