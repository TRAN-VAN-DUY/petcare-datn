// Vẽ biểu đồ use case tổng quát bằng SVG (đặt vị trí bằng tay cho gọn), rồi xuất PNG bằng Chrome.
// Cài một lần: npm i -D playwright-core. Chạy: node docs/phan-tich-thiet-ke/usecase/ve-usecase.cjs
const fs = require("fs");
const path = require("path");

const W = 2400, H = 1840;
const C = { line: "#3c4855", accent: "#0c8e6c", oval: "#f2faf7", group: "#f7f9fa", groupLine: "#b9c4cc", ext: "#7a5a12" };
const out = [];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---- Hình cơ bản ----
const text = (x, y, s, { size = 14, weight = 400, anchor = "middle", color = "#1d2733", italic = false } = {}) => {
  const lines = s.split("\n");
  const lh = size * 1.25;
  const y0 = y - ((lines.length - 1) * lh) / 2;
  out.push(`<text x="${x}" y="${y0}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}" ${italic ? 'font-style="italic"' : ""} dominant-baseline="middle">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join("")}</text>`);
};
const poly = (pts, { dash = false, color = C.line, width = 1.4, arrow = null } = {}) =>
  out.push(`<polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" ${dash ? 'stroke-dasharray="7 5"' : ""} ${arrow ? `marker-end="url(#${arrow})"` : ""} stroke-linejoin="round"/>`);
const rect = (x, y, w, h, { fill = "none", stroke = C.groupLine, r = 10, width = 1.2 } = {}) =>
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`);

// Use case: lưu vị trí để nối dây
const UC = {};
const uc = (id, cx, cy, label, w = 260, h = 56) => {
  UC[id] = { cx, cy, w, h, L: [cx - w / 2, cy], R: [cx + w / 2, cy], T: [cx, cy - h / 2], B: [cx, cy + h / 2] };
  out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${C.oval}" stroke="${C.accent}" stroke-width="1.6"/>`);
  text(cx, cy, label, { size: label.includes("\n") ? 13 : 14 });
};
// Tác nhân: (x, y) là vị trí hông
const actor = (x, y, label, { ext = false, side = false } = {}) => {
  const c = ext ? C.ext : "#1d2733";
  out.push(`<g stroke="${c}" stroke-width="2" fill="none"><circle cx="${x}" cy="${y - 46}" r="13" fill="#fff"/><line x1="${x}" y1="${y - 33}" x2="${x}" y2="${y}"/><line x1="${x - 22}" y1="${y - 22}" x2="${x + 22}" y2="${y - 22}"/><line x1="${x}" y1="${y}" x2="${x - 16}" y2="${y + 30}"/><line x1="${x}" y1="${y}" x2="${x + 16}" y2="${y + 30}"/></g>`);
  if (side) text(x + 30, y - 40, label, { size: 15, weight: 700, color: c, anchor: "start" });
  else text(x, y + 52 + (label.split("\n").length - 1) * 8, label, { size: 15, weight: 700, color: c });
  if (ext) text(x, y - 74, "«hệ thống ngoài»", { size: 11.5, color: C.ext, italic: true });
};
const assoc = (pts) => poly(pts);
const extend = (pts, label, lx, ly, anchor = "start") => { poly(pts, { dash: true, color: C.accent, arrow: "open" }); text(lx, ly, label, { size: 12, color: C.accent, anchor }); };
const general = (pts) => poly(pts, { arrow: "tri", width: 1.6 });
const group = (x, y, w, h, title, bottom = false) => { rect(x, y, w, h, { fill: C.group }); text(x + 16, bottom ? y + h - 18 : y + 20, title, { size: 14, weight: 700, anchor: "start", color: "#3c4855" }); };

// ================= Khung hệ thống =================
rect(220, 192, 1960, 1408, { fill: "#fff", stroke: "#3c4855", r: 14, width: 2 });
text(2150, 216, "Hệ thống đặt lịch khám và chăm sóc thú cưng PetCare Clinic", { size: 18, weight: 800, anchor: "end" });

// ---- Cột trái: công khai + khách hàng ----
const LX = 520, STEP = 74;
group(270, 236, 500, 428, "Chức năng công khai (không cần đăng nhập)");
["Xem trang chủ, giới thiệu,\nhỏi đáp, đội ngũ bác sĩ", "Xem góc chăm sóc\n(bài viết, thông báo)", "Tìm kiếm, lọc dịch vụ", "Xem chi tiết và\nđánh giá dịch vụ", "Chat với trợ lý ảo\n(chatbot)"]
  .forEach((l, i) => uc("pub" + i, LX, 300 + i * STEP, l));
group(270, 694, 500, 702, "Chức năng khách hàng");
["Cập nhật thông tin cá nhân", "Quản lý dịch vụ yêu thích", "Quản lý thú cưng của tôi", "Đặt lịch hẹn", "Thanh toán online", "Xem và theo dõi lịch hẹn", "Hủy lịch hẹn", "Đánh giá dịch vụ", "Xem hồ sơ khám bệnh"]
  .forEach((l, i) => uc("kh" + i, LX, 758 + i * STEP, l));

// ---- Cột giữa: xác thực và chức năng chung ----
const MX = 1200;
group(960, 236, 480, 280, "Xác thực và chức năng chung", true);
["Đăng ký / đăng nhập\nbằng Google", "Xem thông báo", "Đăng xuất"].forEach((l, i) => uc("chung" + i, MX, 300 + i * STEP, l, 240));

// ---- Cột phải: bác sĩ, y tá ----
const RX = 1880;
group(1630, 236, 500, 428, "Chức năng bác sĩ");
["Xem lịch làm việc", "Đăng ký lịch nghỉ", "Xem lịch hẹn khám\ncủa bản thân", "Cập nhật hồ sơ bệnh án", "Xem hồ sơ thú cưng đã khám"]
  .forEach((l, i) => uc("bs" + i, RX, 300 + i * STEP, l));
group(1630, 694, 500, 420, "Chức năng y tá");
["Xem lịch hẹn của\ntất cả bác sĩ", "Check-in khi khách đến", "Xem lịch làm việc và\nlịch nghỉ của các bác sĩ", "Tiếp nhận thanh toán tại quầy", "Tra cứu hồ sơ bệnh án"]
  .forEach((l, i) => uc("yt" + i, RX, 758 + i * STEP, l));

// ---- Hàng dưới: quản trị ----
group(270, 1420, 1860, 150, "Chức năng quản trị");
["Xem bảng\nđiều khiển", "Quản lý tài khoản\nngười dùng", "Quản lý tài khoản\nnhân viên", "Quản lý\ndịch vụ", "Quản lý lịch làm\nviệc nhân viên", "Duyệt\nlịch nghỉ", "Quản lý\nlịch hẹn", "Quản lý\nthanh toán", "Quản lý\nthú cưng", "Quản lý\ntin tức", "Quản lý\nđánh giá"]
  .forEach((l, i) => uc("ad" + i, 365 + i * 167, 1510, l, 156, 66));

// ================= Tác nhân =================
actor(110, 470, "Khách\nvãng lai");
actor(110, 1052, "Khách hàng");
actor(2290, 448, "Bác sĩ");
actor(2290, 942, "Y tá");
actor(1200, 1700, "Quản trị viên");
actor(1460, 92, "Người dùng\nđã đăng nhập", { side: true });
actor(720, 92, "Google Gemini\n(AI)", { ext: true });
actor(940, 92, "Cổng thanh toán\n(payOS / SePay)", { ext: true });
actor(1200, 92, "Google\n(xác thực)", { ext: true });

// ================= Liên kết =================
// Khách vãng lai
for (let i = 0; i < 5; i++) assoc([[134, 448], UC["pub" + i].L]);
assoc([[134, 440], [250, 222], [1040, 222], [1040, UC.chung0.cy], UC.chung0.L]);
// Khách hàng (kế thừa khách vãng lai)
for (const i of [0, 1, 2, 3, 5, 7, 8]) assoc([[134, 1030], UC["kh" + i].L]);
general([[110, 1000], [110, 570]]);
extend([UC.kh4.T, UC.kh3.B], "«extend»", 540, 1017);
extend([UC.kh6.T, UC.kh5.B], "«extend»", 540, 1165);
// Người dùng đã đăng nhập
for (let i = 0; i < 3; i++) assoc([[1436, 70], UC["chung" + i].R]);
// Bác sĩ
for (const i of [0, 2, 4]) assoc([[2266, 426], UC["bs" + i].R]);
extend([UC.bs1.T, UC.bs0.B], "«extend»", 1900, 337);
extend([UC.bs3.T, UC.bs2.B], "«extend»", 1900, 485);
// Y tá
for (const i of [0, 2, 3, 4]) assoc([[2266, 920], UC["yt" + i].R]);
extend([UC.yt1.T, UC.yt0.B], "«extend»", 1900, 795);
// Quản trị viên
for (let i = 0; i < 11; i++) assoc([[1200, 1646], UC["ad" + i].B]);
// Kế thừa: Khách hàng, Bác sĩ, Y tá → Người dùng đã đăng nhập; Quản trị viên → Y tá và → Khách hàng
// Hai làn trái, phải gặp nhau rồi chung một mũi tên vào Người dùng đã đăng nhập
poly([[86, 1052], [40, 1052], [40, 180], [1460, 180]], { width: 1.6 });
poly([[2290, 390], [2290, 180], [1460, 180]], { width: 1.6 });
poly([[2312, 900], [2360, 900], [2360, 180], [2290, 180]], { width: 1.6 });
general([[1460, 180], [1460, 124]]);
general([[1222, 1700], [2385, 1700], [2385, 958], [2316, 958]]);
general([[1178, 1700], [110, 1700], [110, 1126]]);
// Hệ thống ngoài
assoc([[1200, 168], UC.chung0.T]);
assoc([[720, 168], [720, UC.pub4.cy], UC.pub4.R]);
assoc([[940, 168], [940, UC.kh4.cy], UC.kh4.R]);
assoc([[940, UC.yt3.cy], UC.yt3.L]);

// ================= Chú thích =================
text(250, 1770, "Ghi chú: Quản trị viên kế thừa toàn bộ chức năng của Y tá (dùng được cổng y tá) và của Khách hàng (dùng được mọi trang khách hàng và /api/me/*). Khách hàng kế thừa chức năng của Khách vãng lai.", { size: 13, anchor: "start", color: "#5c6f69" });
text(250, 1794, "Bác sĩ và Y tá không dùng trang khách hàng, không có chức năng chat. Đặt lịch và hủy lịch qua chatbot chỉ dành cho tài khoản Khách hàng.", { size: 13, anchor: "start", color: "#5c6f69" });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif">
<defs>
  <marker id="open" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M1,1 L11,6 L1,11" fill="none" stroke="${C.accent}" stroke-width="1.6"/></marker>
  <marker id="tri" viewBox="0 0 16 16" refX="15" refY="8" markerWidth="16" markerHeight="16" orient="auto-start-reverse"><path d="M1,1 L15,8 L1,15 Z" fill="#fff" stroke="${C.line}" stroke-width="1.6"/></marker>
</defs>
<rect width="100%" height="100%" fill="#fff"/>
<g transform="translate(0,22)">
${out.join("\n")}
</g>
</svg>`;

const dir = __dirname;
fs.mkdirSync(path.join(dir, "png"), { recursive: true });
const svgFile = path.join(dir, "UC-00-TongQuat.svg");
fs.writeFileSync(svgFile, svg);

(async () => {
  const { chromium } = require("playwright-core");
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await page.goto("file:///" + svgFile.split(path.sep).join("/"));
  await page.screenshot({ path: path.join(dir, "png", "UC-00-TongQuat.png"), clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();
  console.log("Đã vẽ UC-00-TongQuat.svg và png/UC-00-TongQuat.png");
})();
