// Tạo dữ liệu demo sinh động: npm run db:seed-demo
// CẢNH BÁO: xóa toàn bộ dữ liệu hiện có rồi tạo lại (giữ Admin từ ADMIN_EMAIL). Chỉ dùng cho môi trường chạy thử.
// Email dùng tên miền example.com (dành riêng cho ví dụ) nên email hệ thống gửi đi không tới người thật.
process.env.TZ = process.env.CLINIC_TIMEZONE || 'Asia/Ho_Chi_Minh';
import mysql from 'mysql2/promise';
import { dbSslOption } from '../src/config/dbSsl.js';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'sangbx',
  password: process.env.DB_PASSWORD || '',
  ssl: dbSslOption(),
  database: process.env.DB_NAME || 'thu_cung',
  dateStrings: true,
});
const q = async (sql, params) => (await conn.query(sql, params))[0];
await conn.query(`SET time_zone = '${process.env.DB_TIMEZONE || '+07:00'}'`);

// ---------- Tiện ích ----------
let seed = 20261001;
const rand = () => {
  // mulberry32: cùng seed thì cùng dữ liệu mỗi lần chạy
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const between = (a, b) => a + Math.floor(rand() * (b - a + 1));

const pad = (n) => String(n).padStart(2, '0');
const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dt = (date, min) => `${date} ${pad(Math.floor(min / 60))}:${pad(min % 60)}:00`;
const addDays = (date, n) => {
  const [y, m, d] = date.split('-').map(Number);
  return dateStr(new Date(y, m - 1, d + n));
};
const weekday = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay();
  return js === 0 ? 7 : js;
};
const mondayOf = (date) => addDays(date, -(weekday(date) - 1));
const nowDt = () => {
  const n = new Date();
  return dt(dateStr(n), n.getHours() * 60 + n.getMinutes());
};
const minusMinutes = (min) => {
  const n = new Date(Date.now() - min * 60000);
  return dt(dateStr(n), n.getHours() * 60 + n.getMinutes());
};

const TODAY = dateStr(new Date());
const NOW_MIN = new Date().getHours() * 60 + new Date().getMinutes();
const IMG = (id) => `https://images.unsplash.com/${id}?w=600&q=70`;
const AVATAR = (n) => `https://i.pravatar.cc/200?img=${n}`;

// ---------- Danh mục và dịch vụ ----------
const CATEGORIES = ['Khám bệnh', 'Tiêm phòng', 'Xét nghiệm & chẩn đoán hình ảnh', 'Phẫu thuật & thủ thuật', 'Spa & làm đẹp'];

// [id, categoryIndex, tên, mô tả, giá, phút, ảnh, nổi bật, loài áp dụng]
const SERVICES = [
  [1, 0, 'Khám tổng quát', 'Kiểm tra thân nhiệt, tim phổi, da lông, mắt, tai, răng miệng và tư vấn chăm sóc định kỳ. Phù hợp khám sức khỏe hằng năm hoặc khi thú cưng có dấu hiệu bất thường nhẹ.', 150000, 30, 'photo-1548199973-03cce0bbc87b', 1, 'ALL'],
  [2, 0, 'Khám nội khoa chuyên sâu', 'Dành cho thú cưng nôn, tiêu chảy, bỏ ăn, ho kéo dài hoặc bệnh mạn tính. Bác sĩ khám kỹ và chỉ định xét nghiệm khi cần.', 250000, 45, 'photo-1628009368231-7bb7cfcb0def', 0, 'ALL'],
  [3, 0, 'Khám da liễu', 'Khám và điều trị viêm da, nấm, ghẻ, dị ứng, rụng lông. Bao gồm hướng dẫn tắm thuốc và chế độ ăn hỗ trợ da.', 200000, 30, 'photo-1517849845537-4d257902454a', 0, 'ALL'],
  [4, 2, 'Soi da tìm nấm, ký sinh trùng', 'Cạo da, soi kính hiển vi và đèn Wood để xác định nấm, demodex, ghẻ. Có kết quả ngay trong buổi khám.', 120000, 15, null, 0, 'ALL'],
  [5, 1, 'Tiêm phòng dại', 'Vắc xin phòng dại cho chó, mèo từ 3 tháng tuổi, nhắc lại mỗi năm. Có sổ tiêm và giấy chứng nhận.', 120000, 15, 'photo-1583337130417-3346a1be7dee', 0, 'ALL'],
  [6, 1, 'Vắc xin 7 bệnh cho chó', 'Phòng Care, Parvo, viêm gan, ho cũi chó, Lepto… Tiêm mũi đầu lúc 6–8 tuần tuổi, nhắc lại theo lịch bác sĩ hẹn.', 280000, 15, 'photo-1587300003388-59208cc962cb', 1, 'Chó'],
  [7, 1, 'Vắc xin 4 bệnh cho mèo', 'Phòng giảm bạch cầu, viêm mũi khí quản, Calici và Chlamydia. Tiêm từ 8 tuần tuổi.', 260000, 15, 'photo-1592194996308-7b43878e84a6', 1, 'Mèo'],
  [8, 1, 'Tẩy giun, nhỏ gáy trị ve rận', 'Tẩy giun đường ruột và nhỏ thuốc phòng ve, rận, bọ chét. Nên làm định kỳ 3 tháng một lần.', 90000, 15, 'photo-1612531386530-97286d97c2d2', 0, 'ALL'],
  [9, 2, 'Xét nghiệm máu tổng quát', 'Công thức máu và sinh hóa gan thận cơ bản. Có kết quả sau khoảng 30 phút.', 350000, 30, 'photo-1543466835-00a7907e9de1', 0, 'ALL'],
  [10, 2, 'Siêu âm ổ bụng', 'Kiểm tra gan, thận, lách, bàng quang, tử cung. Thú cưng nên nhịn ăn 6–8 tiếng trước khi siêu âm.', 300000, 30, 'photo-1606425271394-c3ca9aa1fc06', 0, 'ALL'],
  [11, 2, 'Chụp X-quang', 'Chẩn đoán xương khớp, dị vật đường tiêu hóa, bệnh lý phổi. Mỗi lần chụp gồm 2 tư thế.', 280000, 30, null, 0, 'ALL'],
  [12, 3, 'Triệt sản mèo cái', 'Phẫu thuật triệt sản bằng đường mổ nhỏ, gây mê hô hấp, theo dõi hậu phẫu trong ngày. Bao gồm thuốc và tái khám cắt chỉ.', 900000, 90, 'photo-1601758228041-f3b2795255f1', 0, 'Mèo'],
  [13, 3, 'Triệt sản chó đực', 'Phẫu thuật triệt sản chó đực, gây mê an toàn, hồi sức tại phòng khám. Bao gồm thuốc và tái khám sau 7 ngày.', 1200000, 90, null, 0, 'Chó'],
  [14, 3, 'Cạo vôi răng', 'Cạo vôi bằng máy siêu âm, đánh bóng răng, kiểm tra viêm nướu. Thực hiện khi thú cưng được gây mê nhẹ.', 450000, 60, 'photo-1514888286974-6c03e2ca1dba', 0, 'ALL'],
  [15, 4, 'Tắm và sấy', 'Tắm bằng sữa tắm chuyên dụng theo loại lông, sấy khô, chải gỡ rối và xịt thơm.', 180000, 60, 'photo-1516734212186-a967f81ad0d7', 1, 'ALL'],
  [16, 4, 'Cắt tỉa lông tạo kiểu', 'Cắt tỉa theo giống hoặc theo yêu cầu (teddy, cạo hè…). Đã bao gồm tắm sấy.', 320000, 90, 'photo-1450778869180-41d0601e046e', 0, 'ALL'],
  [17, 4, 'Vệ sinh tai, cắt móng', 'Làm sạch tai, nhổ lông tai, cắt và dũa móng, vắt tuyến hôi.', 80000, 15, null, 0, 'ALL'],
  [18, 0, 'Tư vấn dinh dưỡng', 'Xây dựng khẩu phần theo độ tuổi, cân nặng và bệnh lý: thú cưng béo phì, sỏi thận, dị ứng thức ăn…', 100000, 30, 'photo-1576201836106-db1758fd1c97', 0, 'ALL'],
];

// ---------- Nhân sự ----------
// [họ tên, email, sđt, năm KN, thành tựu, ảnh, các dịch vụ thường làm]
const DOCTORS = [
  ['Nguyễn Minh Khoa', 'khoa.nguyen@example.com', '0903112233', 12, 'Thạc sĩ Thú y – ĐH Nông nghiệp Hà Nội. Trưởng khoa Nội, chuyên bệnh tiêu hóa và hô hấp.', 12, [1, 2, 9, 8, 18]],
  ['Trần Thu Hà', 'ha.tran@example.com', '0912445566', 8, 'Chứng chỉ Da liễu thú nhỏ (Thái Lan, 2021). Điều trị hơn 2.000 ca viêm da, nấm, dị ứng.', 47, [3, 4, 15, 16, 17, 1]],
  ['Lê Hoàng Phúc', 'phuc.le@example.com', '0988776655', 10, 'Bác sĩ ngoại khoa, thực hiện hơn 1.500 ca triệt sản và phẫu thuật mô mềm.', 33, [12, 13, 14, 1, 11]],
  ['Phạm Ngọc Ánh', 'anh.pham@example.com', '0936221144', 5, 'Phụ trách tiêm phòng và dinh dưỡng. Thành viên Hội Thú y Hà Nội.', 45, [5, 6, 7, 8, 18, 17, 15]],
  ['Đỗ Quang Huy', 'huy.do@example.com', '0977889900', 6, 'Chẩn đoán hình ảnh: siêu âm, X-quang. Từng công tác tại Bệnh viện Thú y Hà Nội.', 59, [10, 11, 9, 1, 2]],
];
const NURSES = [
  ['Vũ Thị Mai', 'mai.vu@example.com', '0965334455', 26],
  ['Hoàng Thanh Tâm', 'tam.hoang@example.com', '0945667788', 5],
  ['Bùi Phương Linh', 'linh.bui@example.com', '0917998877', 20],
];

// ---------- Khách hàng và thú cưng ----------
const CUSTOMERS = [
  ['Nguyễn Thị Lan', 'lan.nguyen@example.com', '0904123456', '18 Ngõ 25 Vũ Ngọc Phan, Đống Đa, Hà Nội', 9],
  ['Trần Văn Tuấn', 'tuan.tran@example.com', '0913234567', 'Tòa A2 Vinhomes Gardenia, Hàm Nghi, Nam Từ Liêm, Hà Nội', 11],
  ['Lê Thị Thu Hằng', 'hang.le@example.com', '0985345678', '56 Trần Duy Hưng, Cầu Giấy, Hà Nội', 16],
  ['Phạm Quốc Minh', 'minh.pham@example.com', '0936456789', '12 Lý Nam Đế, Hoàn Kiếm, Hà Nội', 13],
  ['Hoàng Ngọc Anh', 'ngocanh.hoang@example.com', '0977567890', 'Chung cư Times City, 458 Minh Khai, Hai Bà Trưng, Hà Nội', 23],
  ['Vũ Đức Thắng', 'thang.vu@example.com', '0965678901', '102 Nguyễn Trãi, Thanh Xuân, Hà Nội', 14],
  ['Đặng Thùy Linh', 'linh.dang@example.com', '0944789012', '7 Ngõ 158 Ngọc Hà, Ba Đình, Hà Nội', 25],
  ['Bùi Thanh Hương', 'huong.bui@example.com', '0912890123', 'KĐT Linh Đàm, Hoàng Mai, Hà Nội', 32],
  ['Ngô Minh Đức', 'duc.ngo@example.com', '0983901234', '25 Phố Huế, Hai Bà Trưng, Hà Nội', 52],
  ['Đỗ Phương Thảo', 'thao.do@example.com', '0906012345', 'Ecopark, Văn Giang, Hưng Yên', 36],
  ['Trịnh Gia Bảo', 'bao.trinh@example.com', '0974123987', '88 Xuân Thủy, Cầu Giấy, Hà Nội', 53],
  ['Lý Thị Mỹ Duyên', 'duyen.ly@example.com', '0938234876', 'Royal City, 72 Nguyễn Trãi, Thanh Xuân, Hà Nội', 44],
  ['Phan Văn Hải', 'hai.phan@example.com', '0919345765', '33 Đường Láng, Đống Đa, Hà Nội', 60],
  ['Cao Thị Ngọc Mai', 'ngocmai.cao@example.com', '0988456654', 'Ciputra, Tây Hồ, Hà Nội', 41],
  ['Mai Xuân Trường', 'truong.mai@example.com', '0967567543', '15 Lê Văn Lương, Thanh Xuân, Hà Nội', 57],
];

// [chủ (index), tên, loài, giới tính, giống, ngày sinh, cân nặng, đặc điểm, triệt sản, ảnh, ghi chú]
const PETS = [
  [0, 'Mochi', 'Chó', 'MALE', 'Corgi', '2022-03-14', 12.5, 'Lông vàng trắng, đuôi cộc', 1, 'photo-1548199973-03cce0bbc87b', 'Hay ăn vặt, dễ tăng cân'],
  [0, 'Mướp', 'Mèo', 'FEMALE', 'Mèo ta', '2021-07-02', 4.1, 'Mướp xám vằn, mắt xanh lá', 1, null, null],
  [1, 'Ngáo', 'Chó', 'MALE', 'Husky Siberia', '2020-11-20', 24.0, 'Mắt hai màu xanh – nâu', 0, null, 'Sợ tiếng máy sấy'],
  [2, 'Sữa', 'Mèo', 'FEMALE', 'Mèo Ba Tư', '2023-01-08', 3.6, 'Lông trắng dài, mặt tịt', 0, null, 'Dễ chảy nước mắt'],
  [2, 'Bơ', 'Mèo', 'MALE', 'Anh lông ngắn', '2023-05-30', 5.2, 'Lông xám xanh', 1, 'photo-1592194996308-7b43878e84a6', null],
  [3, 'Bánh Bao', 'Chó', 'MALE', 'Pug', '2021-09-12', 9.8, 'Mặt đen, lông vàng nhạt', 1, 'photo-1517849845537-4d257902454a', 'Thở khò khè khi trời nóng'],
  [4, 'Kem', 'Chó', 'FEMALE', 'Phốc sóc (Pomeranian)', '2022-12-25', 2.8, 'Lông màu kem', 0, null, null],
  [4, 'Mun', 'Mèo', 'MALE', 'Mèo ta', '2020-04-10', 5.6, 'Đen tuyền, có đốm trắng ở ngực', 1, null, 'Hay đi chơi đêm'],
  [5, 'Vàng', 'Chó', 'MALE', 'Golden Retriever', '2019-06-18', 31.5, 'Lông vàng óng', 1, 'photo-1516734212186-a967f81ad0d7', 'Bị viêm khớp nhẹ chân sau'],
  [6, 'Bông', 'Chó', 'FEMALE', 'Poodle', '2022-08-05', 4.3, 'Lông xoăn nâu đỏ, cắt kiểu teddy', 1, 'photo-1583337130417-3346a1be7dee', null],
  [7, 'Shiba', 'Chó', 'MALE', 'Shiba Inu', '2023-02-14', 9.1, 'Lông đỏ, đuôi cuộn', 0, null, 'Hơi nhát người lạ'],
  [7, 'Miu', 'Mèo', 'FEMALE', 'Mèo Xiêm', '2024-03-01', 2.9, 'Mặt, tai, chân màu nâu đậm', 0, 'photo-1514888286974-6c03e2ca1dba', null],
  [8, 'Gấu', 'Chó', 'MALE', 'Alaska Malamute', '2021-01-22', 36.0, 'Lông xám trắng, rất dày', 0, null, null],
  [9, 'Bim', 'Chó', 'FEMALE', 'Chihuahua', '2022-10-10', 2.1, 'Lông ngắn màu nâu', 1, null, 'Run khi lạnh'],
  [9, 'Tôm', 'Mèo', 'MALE', 'Anh lông dài', '2024-06-15', 3.2, 'Lông vàng cam', 0, 'photo-1601758228041-f3b2795255f1', null],
  [10, 'Lucky', 'Chó', 'MALE', 'Beagle', '2023-07-07', 11.2, 'Ba màu đen, nâu, trắng', 0, 'photo-1543466835-00a7907e9de1', 'Rất ham ăn'],
  [11, 'Na', 'Mèo', 'FEMALE', 'Scottish tai cụp', '2023-11-11', 3.4, 'Tai cụp, lông xám', 1, null, null],
  [11, 'Pi', 'Chó', 'MALE', 'Bulldog Pháp', '2024-01-20', 10.5, 'Lông vàng nâu, tai dơi', 0, null, 'Dễ dị ứng thức ăn'],
  [12, 'Cốm', 'Chó', 'FEMALE', 'Chó Phú Quốc', '2020-02-29', 15.0, 'Xoáy lưng rõ', 1, null, null],
  [13, 'Bánh Gạo', 'Mèo', 'FEMALE', 'Ragdoll', '2024-04-04', 3.9, 'Lông dài, mắt xanh dương', 0, null, null],
  [13, 'Rex', 'Chó', 'MALE', 'Border Collie', '2022-05-16', 18.0, 'Lông đen trắng', 1, 'photo-1587300003388-59208cc962cb', 'Rất năng động'],
  [14, 'Xù', 'Chó', 'MALE', 'Chó ta lai Nhật', '2021-12-01', 7.4, 'Lông trắng xù', 1, null, null],
  [14, 'Mập', 'Mèo', 'MALE', 'Mèo ta', '2019-09-09', 6.8, 'Lông vàng, rất béo', 1, null, 'Đang ăn kiêng theo chỉ định'],
];

// ---------- Ghi chú khám theo dịch vụ ----------
const NOTES = {
  1: [
    'Thân nhiệt 38.6°C, tim phổi bình thường, niêm mạc hồng. Sức khỏe tổng quát tốt. Hẹn tiêm nhắc sau 1 tháng.',
    'Có ít cao răng hàm trên, tai sạch. Khuyên đánh răng 3 lần/tuần và tái khám sau 6 tháng.',
    'Thể trạng hơi thừa cân, khuyên giảm 10% khẩu phần, tăng thời gian vận động.',
  ],
  2: [
    'Nôn 2 ngày, phân lỏng. Chẩn đoán viêm dạ dày ruột cấp. Truyền dịch, kê men tiêu hóa và thuốc chống nôn 5 ngày. Cho ăn cháo loãng.',
    'Ho khan kéo dài 1 tuần, phổi có tiếng ran nhẹ. Nghi viêm khí quản, kê kháng sinh 7 ngày, tái khám nếu không đỡ.',
    'Bỏ ăn, mệt. Sờ nắn bụng đau vùng gan. Chỉ định xét nghiệm máu và siêu âm để đánh giá thêm.',
  ],
  3: [
    'Viêm da do nấm vùng lưng và chân trước. Kê thuốc bôi, tắm sữa tắm trị nấm 2 lần/tuần trong 4 tuần.',
    'Dị ứng da nghi do thức ăn, mẩn đỏ bụng và nách. Chuyển sang thức ăn hạt thủy phân, kê thuốc kháng ngứa 7 ngày.',
    'Rụng lông từng mảng, có vảy. Phối hợp soi da để xác định nguyên nhân.',
  ],
  4: ['Soi da: phát hiện bào tử nấm Microsporum. Điều trị theo phác đồ nấm.', 'Soi da âm tính với demodex và ghẻ, nghi viêm da dị ứng.'],
  5: ['Tiêm phòng dại mũi nhắc hằng năm. Thú cưng khỏe, không phản ứng sau tiêm 15 phút. Đã ghi sổ tiêm.'],
  6: ['Tiêm vắc xin 7 bệnh mũi 2. Hẹn mũi 3 sau 21 ngày. Theo dõi sốt nhẹ trong 24 giờ.', 'Tiêm vắc xin 7 bệnh nhắc lại hằng năm. Không có phản ứng phụ.'],
  7: ['Tiêm vắc xin 4 bệnh cho mèo mũi 1. Hẹn mũi 2 sau 3–4 tuần.', 'Tiêm nhắc vắc xin 4 bệnh hằng năm, mèo khỏe.'],
  8: ['Tẩy giun và nhỏ gáy phòng ve rận. Hẹn lần tiếp theo sau 3 tháng.'],
  9: ['Xét nghiệm máu: chỉ số gan thận trong giới hạn bình thường, bạch cầu tăng nhẹ.', 'ALT tăng gấp 2 lần, nghi viêm gan. Kê thuốc bổ gan 2 tuần, xét nghiệm lại.'],
  10: ['Siêu âm: gan thận bình thường, bàng quang có cặn nhẹ. Khuyên tăng uống nước, đổi sang thức ăn hỗ trợ tiết niệu.', 'Siêu âm ổ bụng không phát hiện bất thường.'],
  11: ['X-quang khớp háng: thoái hóa nhẹ. Kê thuốc bổ khớp, hạn chế leo cầu thang.', 'X-quang ngực: phổi sáng, tim không to.'],
  12: ['Triệt sản mèo cái thành công, gây mê ổn định. Đeo vòng chống liếm 7 ngày, hẹn cắt chỉ sau 10 ngày.'],
  13: ['Triệt sản chó đực thành công, hồi tỉnh tốt. Kê kháng sinh 5 ngày, tái khám sau 7 ngày.'],
  14: ['Cạo vôi răng, nhổ 1 răng sữa còn sót. Nướu viêm nhẹ, kê nước súc miệng cho thú cưng 7 ngày.'],
  15: ['Tắm sấy, chải gỡ rối. Da lông sạch, không phát hiện ve rận.'],
  16: ['Cắt tỉa kiểu theo yêu cầu chủ nuôi. Thú cưng hợp tác tốt.'],
  17: ['Vệ sinh tai, cắt móng. Tai trái có ít ráy nâu, khuyên nhỏ dung dịch vệ sinh tai 2 lần/tuần.'],
  18: ['Tư vấn khẩu phần giảm cân: 60g hạt/ngày chia 2 bữa, mục tiêu giảm 0.5kg/tháng.', 'Tư vấn chế độ ăn cho thú cưng lớn tuổi, bổ sung omega-3 và glucosamine.'],
};
const HEALTH = ['Tốt', 'Khỏe, ăn uống bình thường', 'Hơi mệt, cần theo dõi', 'Ổn định', 'Đang hồi phục'];
// Đánh giá: phần lớn hài lòng, thỉnh thoảng có góp ý.
const REVIEW_COMMENTS = {
  5: ['Bác sĩ rất nhẹ nhàng, bé nhà mình không sợ chút nào. Sẽ quay lại!', 'Dịch vụ chu đáo, đúng giờ hẹn, giải thích kỹ tình trạng của bé.',
    'Phòng khám sạch sẽ, nhân viên dễ thương. Bé về nhà ăn ngoan hẳn.', 'Rất hài lòng, đặt lịch online tiện, đến là được khám luôn không phải chờ.',
    'Bác sĩ tư vấn tận tình cả chế độ ăn sau khám. Cảm ơn phòng khám!', ''],
  4: ['Dịch vụ tốt, chỉ là hôm đó phải chờ thêm khoảng 10 phút.', 'Bác sĩ có chuyên môn, giá hợp lý. Mong có thêm chỗ để xe.',
    'Bé được chăm sóc kỹ, nhưng khu chờ hơi đông vào cuối tuần.', ''],
  3: ['Tạm ổn, nhưng mình mong được giải thích kỹ hơn về thuốc.', 'Chất lượng được, giá hơi cao so với mặt bằng chung.'],
  2: ['Phải chờ khá lâu dù đã đặt lịch trước, mong phòng khám cải thiện.'],
  1: ['Không hài lòng về thái độ khi mình hỏi lại về hóa đơn.'],
};
const reviewRating = () => {
  const x = rand();
  return x < 0.58 ? 5 : x < 0.86 ? 4 : x < 0.95 ? 3 : x < 0.99 ? 2 : 1;
};

const CANCEL_REASONS = ['Khách bận việc đột xuất, xin hẹn lại', 'Thú cưng đã khỏe, khách hủy lịch', 'Khách gọi điện đổi sang ngày khác', 'Bác sĩ có ca phẫu thuật khẩn cấp'];

// ---------- Bắt đầu ----------
await conn.query('SET FOREIGN_KEY_CHECKS = 0');
for (const t of [
  'notifications', 'service_reviews', 'posts',
  'messages', 'conversations', 'payments', 'medical_records', 'appointment_services', 'appointments', 'doctor_leaves',
  'doctor_schedules', 'favorites', 'pets', 'session_tokens', 'services', 'service_categories', 'users',
]) {
  await conn.query(`TRUNCATE TABLE ${t}`);
}
await conn.query('SET FOREIGN_KEY_CHECKS = 1');
await conn.beginTransaction();

const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
if (adminEmail) await q("INSERT INTO users (email, full_name, role) VALUES (?, 'Quản trị viên', 'ADMIN')", [adminEmail]);

for (const [i, name] of CATEGORIES.entries()) await q('INSERT INTO service_categories (id, name) VALUES (?, ?)', [i + 1, name]);
const serviceById = new Map();
for (const [id, cat, name, desc, price, duration, img, featured, species] of SERVICES) {
  await q(
    'INSERT INTO services (id, category_id, name, description, price, duration_minutes, image_url, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, cat + 1, name, desc, price, duration, img ? IMG(img) : null, featured],
  );
  serviceById.set(id, { id, name, price, duration, species });
}

const doctors = [];
for (const [name, email, phone, exp, ach, av, services] of DOCTORS) {
  const r = await q(
    "INSERT INTO users (email, full_name, phone, role, experience_years, achievements, avatar_url) VALUES (?, ?, ?, 'DOCTOR', ?, ?, ?)",
    [email, name, phone, exp, ach, AVATAR(av)],
  );
  doctors.push({ id: r.insertId, name, services });
}
const nurses = [];
for (const [name, email, phone, av] of NURSES) {
  const r = await q("INSERT INTO users (email, full_name, phone, role, avatar_url) VALUES (?, ?, ?, 'NURSE', ?)", [email, name, phone, AVATAR(av)]);
  nurses.push({ id: r.insertId, name });
}
const customers = [];
for (const [name, email, phone, address, av] of CUSTOMERS) {
  const r = await q(
    "INSERT INTO users (email, full_name, phone, address, role, avatar_url, created_at) VALUES (?, ?, ?, ?, 'CUSTOMER', ?, ?)",
    [email, name, phone, address, AVATAR(av), dt(addDays(TODAY, -between(70, 200)), between(480, 1200))],
  );
  customers.push({ id: r.insertId, name, email });
}
const pets = [];
for (const [owner, name, species, gender, breed, birth, weight, marks, neutered, img, note] of PETS) {
  const r = await q(
    `INSERT INTO pets (owner_id, name, species, gender, breed, birth_date, weight_kg, identifying_marks, is_neutered, avatar_url, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [customers[owner].id, name, species, gender, breed, birth, weight, marks, neutered, img ? IMG(img) : null, note],
  );
  pets.push({ id: r.insertId, owner: customers[owner], name, species, weight, neutered, gender });
}

// Lịch làm việc riêng: BS Huy nghỉ thứ Bảy, BS Ánh thứ Bảy chỉ làm buổi sáng. Còn lại theo mặc định.
const schedules = new Map(doctors.map((d) => [d.id, [1, 2, 3, 4, 5, 6].map((w) => ({ w, s: 480, e: 960 }))]));
schedules.set(doctors[4].id, [1, 2, 3, 4, 5].map((w) => ({ w, s: 480, e: 960 })));
schedules.set(doctors[3].id, [1, 2, 3, 4, 5].map((w) => ({ w, s: 480, e: 960 })).concat([{ w: 6, s: 480, e: 720 }]));
for (const idx of [3, 4]) {
  for (const s of schedules.get(doctors[idx].id)) {
    await q('INSERT INTO doctor_schedules (doctor_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)', [
      doctors[idx].id, s.w, `${pad(s.s / 60)}:00`, `${pad(s.e / 60)}:00`,
    ]);
  }
}

// Lịch nghỉ: [bác sĩ, tuần lệch so với tuần này, thứ, buổi, lý do, trạng thái, lý do từ chối]
const thisMonday = mondayOf(TODAY);
const admin = adminEmail ? (await q('SELECT id FROM users WHERE email = ?', [adminEmail]))[0] : null;
const LEAVES = [
  [2, -2, 3, 'AFTERNOON', 'Đi khám sức khỏe định kỳ', 'APPROVED'],
  [1, -1, 5, 'MORNING', 'Đưa con đi tiêm chủng', 'APPROVED'],
  [3, -1, 2, 'AFTERNOON', 'Việc gia đình', 'REJECTED', 'Buổi chiều thứ Ba đã kín lịch tiêm phòng, vui lòng chọn ngày khác'],
  [1, 0, 6, 'MORNING', 'Tham dự lớp tập huấn da liễu', 'APPROVED'],
  [0, 1, 2, 'MORNING', 'Tham dự Hội thảo Thú y toàn quốc', 'PENDING'],
  [4, 1, 4, 'AFTERNOON', 'Bảo dưỡng máy siêu âm, hỗ trợ kỹ thuật', 'PENDING'],
  [2, 2, 1, 'AFTERNOON', 'Về quê dự đám cưới em trai', 'PENDING'],
];
const approvedLeaves = [];
for (const [di, week, wd, session, reason, status, rejectReason] of LEAVES) {
  const date = addDays(thisMonday, week * 7 + wd - 1);
  const created = dt(addDays(thisMonday, week * 7 - between(3, 6)), between(480, 1000));
  await q(
    `INSERT INTO doctor_leaves (doctor_id, leave_date, session, reason, status, reject_reason, reviewed_by, created_at, reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [doctors[di].id, date, session, reason, status, rejectReason || null, status === 'PENDING' ? null : admin?.id || null, created,
      status === 'PENDING' ? null : created],
  );
  if (status === 'APPROVED') approvedLeaves.push({ doctorId: doctors[di].id, date, session });
}
const onLeave = (doctorId, date, s, e) =>
  approvedLeaves.some((l) => l.doctorId === doctorId && l.date === date && (l.session === 'MORNING' ? s < 720 : e > 720));

// ---------- Lịch hẹn ----------
const fitsSpecies = (svc, pet) => svc.species === 'ALL' || svc.species === pet.species;
function chooseServices(doctor, pet) {
  const options = doctor.services.map((id) => serviceById.get(id)).filter((s) => fitsSpecies(s, pet));
  // Không triệt sản lại thú cưng đã triệt sản, đúng giới tính
  const ok = options.filter((s) => !([12, 13].includes(s.id) && (pet.neutered || (s.id === 12 && pet.gender !== 'FEMALE') || (s.id === 13 && pet.gender !== 'MALE'))));
  const first = pick(ok);
  const chosen = [first];
  if (first.duration <= 30 && chance(0.45)) {
    const extra = pick(ok.filter((s) => s.id !== first.id && s.duration <= 30));
    if (extra) chosen.push(extra);
  }
  return chosen;
}

const busy = new Map(); // doctorId|date -> [[s,e]]
const isBusy = (doctorId, date, s, e) => (busy.get(`${doctorId}|${date}`) || []).some(([a, b]) => s < b && a < e);
const markBusy = (doctorId, date, s, e) => {
  const k = `${doctorId}|${date}`;
  busy.set(k, [...(busy.get(k) || []), [s, e]]);
};

let orderSeq = 100000000;
const stats = { COMPLETED: 0, CANCELLED: 0, BOOKED: 0, CHECKED_IN: 0, IN_PROGRESS: 0 };
const petLastVisit = new Map();

for (let offset = -60; offset <= 14; offset++) {
  const date = addDays(TODAY, offset);
  const wd = weekday(date);
  if (wd === 7) continue;
  for (const doctor of doctors) {
    const work = schedules.get(doctor.id).find((s) => s.w === wd);
    if (!work) continue;
    // Quá khứ đông khách hơn; càng xa trong tương lai càng ít lịch
    // Phòng khám nhỏ: trung bình mỗi thú cưng 4–5 lần khám trong 2 tháng
    const count = offset < 0 ? (chance(0.4) ? 1 : 0) : offset === 0 ? between(1, 2) : offset <= 3 ? between(0, 2) : (chance(0.4) ? 1 : 0);
    for (let n = 0; n < count; n++) {
      const pet = pick(pets);
      const services = chooseServices(doctor, pet);
      const duration = services.reduce((t, s) => t + s.duration, 0);
      let start = null;
      for (let tries = 0; tries < 12 && start === null; tries++) {
        const s = work.s + 30 * between(0, Math.floor((work.e - work.s - duration) / 30));
        if (s + duration <= work.e && !isBusy(doctor.id, date, s, s + duration) && !onLeave(doctor.id, date, s, s + duration)) start = s;
      }
      if (start === null) continue;
      const end = start + duration;
      markBusy(doctor.id, date, start, end);

      // Trạng thái theo thời gian thực tế
      let status;
      if (offset < 0) status = chance(0.08) ? 'CANCELLED' : 'COMPLETED';
      else if (offset === 0) status = end <= NOW_MIN ? 'COMPLETED' : start <= NOW_MIN ? 'IN_PROGRESS' : start - NOW_MIN <= 30 ? 'CHECKED_IN' : 'BOOKED';
      else status = chance(0.06) ? 'CANCELLED' : 'BOOKED';

      const method = chance(0.55) ? 'ONLINE' : 'COUNTER';
      const paid = status === 'COMPLETED' || (method === 'ONLINE' && status !== 'CANCELLED' && chance(0.8)) || (method === 'COUNTER' && status === 'IN_PROGRESS' && chance(0.3));
      const total = services.reduce((t, s) => t + s.price, 0);
      const bookedDaysBefore = between(1, 10);
      let created = dt(addDays(date, -bookedDaysBefore), between(420, 1290));
      if (created > nowDt()) created = minusMinutes(between(60, 600));

      const r = await q(
        `INSERT INTO appointments (user_id, pet_id, doctor_id, start_at, end_at, total_duration, total_amount, status, payment_method,
          payment_status, cancel_reason, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [pet.owner.id, pet.id, doctor.id, dt(date, start), dt(date, end), duration, total, status, method, paid ? 'PAID' : 'UNPAID',
          status === 'CANCELLED' ? pick(CANCEL_REASONS) : null,
          chance(0.2) ? pick(['Bé hơi sợ người lạ, mong bác sĩ nhẹ nhàng', 'Mình sẽ đến sớm 10 phút', 'Nhờ bác sĩ xem giúp vết đỏ ở tai', 'Bé đã nhịn ăn từ tối hôm trước']) : null,
          created],
      );
      const apptId = r.insertId;
      stats[status]++;

      const doneCount = status === 'COMPLETED' ? services.length : status === 'IN_PROGRESS' ? Math.max(0, services.length - 1) : 0;
      for (const [i, s] of services.entries()) {
        await q(
          'INSERT INTO appointment_services (appointment_id, service_id, service_name, price, duration_minutes, is_done, done_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [apptId, s.id, s.name, s.price, s.duration, i < doneCount ? 1 : 0, i < doneCount ? dt(date, Math.min(end, start + 15 * (i + 1))) : null],
        );
      }

      // Khoảng 60% lịch hẹn đã hoàn thành được chính chủ thú cưng đánh giá, trong vòng 2 ngày sau buổi khám.
      const reviewed = status === 'COMPLETED' && chance(0.6);
      // Chuông: lịch hẹn hoàn thành trong 14 ngày gần đây có thông báo mời đánh giá (đã đánh giá thì coi như đã đọc).
      if (status === 'COMPLETED' && offset >= -14) {
        await q(
          'INSERT INTO notifications (user_id, type, title, body, link, appointment_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [pet.owner.id, 'REVIEW_REQUEST', `Lịch hẹn #${apptId} đã hoàn tất. Mời bạn đánh giá dịch vụ`,
            `${services.map((s) => s.name).join(', ')} cho bé ${pet.name}. Bạn thấy dịch vụ thế nào?`,
            `/lich-hen/${apptId}#danh-gia`, apptId, reviewed ? 1 : 0, dt(date, end)],
        );
      }
      if (reviewed) {
        let reviewedAt = dt(addDays(date, between(0, 2)), Math.min(1380, end + between(30, 600)));
        if (reviewedAt > nowDt()) reviewedAt = nowDt();
        for (const s of services) {
          const rating = reviewRating();
          await q(
            'INSERT INTO service_reviews (appointment_id, service_id, user_id, rating, comment, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [apptId, s.id, pet.owner.id, rating, pick(REVIEW_COMMENTS[rating]) || null, reviewedAt, reviewedAt],
          );
        }
      }

      if (status === 'COMPLETED' || status === 'IN_PROGRESS') {
        const notes = services.map((s) => pick(NOTES[s.id])).join(' ');
        const weight = Math.round((pet.weight + (rand() - 0.5) * pet.weight * 0.06) * 10) / 10;
        await q(
          'INSERT INTO medical_records (appointment_id, pet_id, doctor_id, notes, health_status, weight_kg, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [apptId, pet.id, doctor.id, notes, pick(HEALTH), weight, dt(date, end)],
        );
        petLastVisit.set(pet.id, date);
      }

      if (paid) {
        const paidAt = method === 'ONLINE' ? dt(created.slice(0, 10), Math.min(1380, Number(created.slice(11, 13)) * 60 + Number(created.slice(14, 16)) + 3)) : dt(date, end);
        await q(
          "INSERT INTO payments (appointment_id, order_code, amount, method, status, reference, confirmed_by, paid_at, created_at) VALUES (?, ?, ?, ?, 'PAID', ?, ?, ?, ?)",
          [apptId, orderSeq++, total, method, method === 'ONLINE' ? `FT${date.replaceAll('-', '').slice(2)}${between(100000, 999999)}` : null,
            method === 'COUNTER' ? pick(nurses).id : null, paidAt, paidAt],
        );
      }
    }
  }
}

// ---------- Dịch vụ đã chọn ----------
for (const c of customers.slice(0, 10)) {
  const ids = [...new Set([pick([1, 15, 8, 5]), pick([3, 6, 7, 16, 17, 9]), ...(chance(0.5) ? [pick([10, 14, 18])] : [])])];
  for (const id of ids) await q('INSERT IGNORE INTO favorites (user_id, service_id) VALUES (?, ?)', [c.id, id]);
}

// ---------- Hội thoại chat ----------
async function conversation({ userId = null, guest = null, status, staff = null, reason = null, minutesAgo, messages }) {
  const start = minusMinutes(minutesAgo);
  const r = await q(
    `INSERT INTO conversations (user_id, guest_key, guest_name, guest_phone, status, assigned_staff_id, handover_reason, waiting_since, created_at, closed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, guest ? guest.key : null, guest?.name || null, guest?.phone || null, status, staff?.id || null, reason,
      reason ? minusMinutes(minutesAgo - 3) : null, start, status === 'CLOSED' ? minusMinutes(Math.max(0, minutesAgo - 40)) : null],
  );
  let t = minutesAgo;
  for (const [type, content, meta] of messages) {
    t -= 1;
    await q('INSERT INTO messages (conversation_id, sender_type, sender_id, content, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      r.insertId, type, type === 'STAFF' ? staff.id : type === 'USER' ? userId : null, content, meta ? JSON.stringify(meta) : null, minusMinutes(Math.max(0, t)),
    ]);
  }
  await q('UPDATE conversations SET updated_at = ? WHERE id = ?', [minusMinutes(Math.max(0, t)), r.insertId]);
}

await conversation({
  userId: customers[0].id, status: 'CLOSED', minutesAgo: 60 * 24 * 3,
  messages: [
    ['USER', 'Cho mình hỏi triệt sản mèo cái giá bao nhiêu ạ?'],
    ['BOT', 'Dịch vụ Triệt sản mèo cái có giá 900.000đ, thời gian khoảng 90 phút, đã bao gồm thuốc và tái khám cắt chỉ. Bạn có thể đặt lịch trực tiếp ở trang dịch vụ nhé.', { serviceIds: [12] }],
    ['USER', 'Có cần cho bé nhịn ăn trước không?'],
    ['BOT', 'Phòng khám khuyên cho bé nhịn ăn khoảng 8 tiếng và nhịn uống 2 tiếng trước khi phẫu thuật. Nếu bé có bệnh nền, bạn nên báo trước để bác sĩ tư vấn thêm.'],
    ['USER', 'Ok cảm ơn shop'],
    ['SYSTEM', 'Hội thoại đã kết thúc.'],
  ],
});
await conversation({
  userId: customers[1].id, status: 'WITH_STAFF', staff: nurses[0], reason: 'Cần tư vấn chuyên sâu', minutesAgo: 25,
  messages: [
    ['USER', 'Chó nhà mình bỏ ăn 2 ngày nay, sáng nay còn nôn ra dịch vàng'],
    ['BOT', 'Bé có dấu hiệu cần bác sĩ thăm khám. Mình đang chuyển bạn sang nhân viên tư vấn để hỗ trợ kỹ hơn nhé.'],
    ['SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.'],
    ['SYSTEM', `Nhân viên ${nurses[0].name} đã tham gia hội thoại.`],
    ['STAFF', 'Chào anh Tuấn, em là Mai. Bé Ngáo có bị tiêu chảy hay sốt không ạ? Bé có ăn phải gì lạ như xương, đồ chơi không anh?'],
    ['USER', 'Không tiêu chảy, nhưng người hơi nóng. Hôm kia bé có gặm xương gà'],
    ['STAFF', 'Anh nên đưa bé qua sớm để bác sĩ khám và chụp X-quang kiểm tra dị vật nhé. Chiều nay BS Khoa còn trống lúc 14:00, em giữ lịch cho anh được không ạ?'],
  ],
});
await conversation({
  guest: { key: '6f1c2a9e-4b7d-4c1e-9a55-1d2f3e4a5b6c', name: 'Chị Hạnh', phone: '0983123789' }, status: 'WAITING_STAFF',
  reason: 'Chatbot không tìm thấy thông tin hai lần liên tiếp', minutesAgo: 9,
  messages: [
    ['USER', 'Phòng khám có nhận trông giữ mèo dịp nghỉ lễ không?'],
    ['BOT', 'Hiện mình chưa có thông tin về dịch vụ trông giữ thú cưng. Bạn có muốn gặp nhân viên tư vấn không?'],
    ['USER', 'Thế có dịch vụ đón mèo tận nhà không?'],
    ['BOT', 'Xin lỗi, mình chưa có thông tin về dịch vụ đưa đón. Mình sẽ chuyển bạn sang nhân viên tư vấn nhé.'],
    ['SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.'],
  ],
});
await conversation({
  userId: customers[3].id, status: 'BOT', minutesAgo: 4,
  messages: [
    ['USER', 'Phòng khám làm việc đến mấy giờ vậy?'],
    ['BOT', 'Phòng khám làm việc từ thứ Hai đến thứ Bảy, 08:00–16:00, Chủ nhật nghỉ. Bạn có thể đặt lịch online bất cứ lúc nào nhé.'],
  ],
});
await conversation({
  userId: customers[6].id, status: 'CLOSED', staff: nurses[1], reason: 'Khách yêu cầu gặp nhân viên', minutesAgo: 60 * 26,
  messages: [
    ['USER', 'Mình muốn đổi lịch hẹn của bé Bông sang thứ Bảy được không?'],
    ['SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.'],
    ['SYSTEM', `Nhân viên ${nurses[1].name} đã tham gia hội thoại.`],
    ['STAFF', 'Chào chị Linh, em đã kiểm tra: sáng thứ Bảy BS Hà còn trống lúc 9:30. Chị đặt lại lịch mới trên web giúp em, lịch cũ em sẽ hủy cho chị nhé.'],
    ['USER', 'Ok em, cảm ơn em nhiều'],
    ['SYSTEM', 'Nhân viên đã kết thúc hội thoại. Cảm ơn bạn!'],
  ],
});

// ---------- Nội dung trang chủ ----------
await q(
  'INSERT INTO site_contents (content_key, title, body) VALUES (?, ?, ?), (?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title), body = VALUES(body)',
  ['intro', 'Phòng khám thú y Thú Cưng', 'Hơn 10 năm đồng hành cùng chó mèo Hà Nội: khám chữa bệnh, tiêm phòng, phẫu thuật và spa. Đặt lịch online, chọn bác sĩ bạn tin tưởng và theo dõi hồ sơ khám của bé ngay trên web.',
    'hotline', 'Hotline', process.env.CLINIC_HOTLINE || '1900 0000'],
);

// ---------- Đánh giá bị Admin ẩn (ví dụ quảng cáo) ----------
const [hideMe] = await q("SELECT id FROM service_reviews WHERE rating = 5 ORDER BY id DESC LIMIT 1");
if (hideMe) {
  await q("UPDATE service_reviews SET status = 'HIDDEN', comment = ? WHERE id = ?", [
    'Shop bán phụ kiện thú cưng giá rẻ, inbox zalo 09xx để được giảm giá!!!', hideMe.id,
  ]);
}

// ---------- Bài viết ----------
// Ngày nghỉ đặt vào thứ Bảy đầu tiên sau 15 ngày tới, ngoài khoảng có lịch hẹn demo (14 ngày tới).
let closedDay = addDays(TODAY, 15);
while (weekday(closedDay) !== 6) closedDay = addDays(closedDay, 1);
const vnDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const [adminRow] = adminEmail ? await q('SELECT id FROM users WHERE email = ?', [adminEmail]) : [];
const img = (id) => `https://images.unsplash.com/${id}?w=1000&q=60`;
const posts = [
  {
    title: `Phòng khám nghỉ thứ Bảy ${vnDate(closedDay)} để bảo trì hệ thống điện`,
    summary: `Phòng khám tạm nghỉ cả ngày thứ Bảy ${vnDate(closedDay)}. Trường hợp cấp cứu vui lòng gọi hotline.`,
    content: `Phòng khám tạm nghỉ cả ngày thứ Bảy ${vnDate(closedDay)} để bảo trì hệ thống điện và máy xét nghiệm.\n\nTrường hợp thú cưng cần cấp cứu, vui lòng gọi hotline ${process.env.CLINIC_HOTLINE || '1900 0000'} để được hướng dẫn.\n\nPhòng khám làm việc lại bình thường từ thứ Hai. Xin lỗi quý khách vì sự bất tiện này.`,
    pinned: 1, status: 'PUBLISHED', publishAt: minusMinutes(60 * 5), expireAt: `${closedDay} 23:59:00`, image: img('photo-1581578731548-c64695cc6952'),
  },
  {
    title: 'Chó bị táo bón: nguyên nhân, dấu hiệu và cách xử lý tại nhà',
    summary: 'Táo bón khiến chó khó chịu, lười ăn. Nhận biết sớm và điều chỉnh chế độ ăn giúp bé hồi phục nhanh.',
    content: 'Táo bón là tình trạng chó đi ngoài khó, phân khô cứng hoặc 2–3 ngày không đi.\n\nNguyên nhân thường gặp:\n- Uống ít nước, ăn ít chất xơ.\n- Ít vận động.\n- Nuốt phải xương, lông, đồ chơi.\n- Tác dụng phụ của thuốc.\n\nDấu hiệu: rặn lâu, kêu đau khi đi ngoài, bụng chướng, bỏ ăn.\n\nCách xử lý tại nhà: cho uống đủ nước, thêm bí đỏ hấp hoặc rau xanh vào khẩu phần, cho đi dạo 2 lần mỗi ngày.\n\nĐưa bé đi khám ngay nếu quá 3 ngày không đi ngoài, có máu trong phân hoặc bé nôn.',
    pinned: 0, status: 'PUBLISHED', publishAt: minusMinutes(60 * 24 * 2), expireAt: null, image: img('photo-1583337130417-3346a1be7dee'),
  },
  {
    title: 'Nấm da ở chó mèo có lây sang người không?',
    summary: 'Nấm da có thể lây từ thú cưng sang người. Bác sĩ hướng dẫn cách nhận biết, điều trị và phòng lây trong gia đình.',
    content: 'Nấm da (thường do Microsporum, Trichophyton) gây rụng lông từng mảng tròn, da đỏ, đóng vảy và ngứa.\n\nCó lây sang người không? Có. Trẻ nhỏ và người có sức đề kháng yếu dễ bị lây khi ôm ấp, ngủ chung với thú cưng bị nấm.\n\nĐiều trị: bác sĩ soi nấm để chẩn đoán, sau đó dùng thuốc bôi, tắm thuốc hoặc thuốc uống tùy mức độ. Thời gian điều trị thường 4–6 tuần.\n\nPhòng lây: rửa tay sau khi tiếp xúc, giặt và phơi nắng chăn đệm, vệ sinh lồng, không cho thú cưng ngủ chung giường khi đang điều trị.',
    pinned: 0, status: 'PUBLISHED', publishAt: minusMinutes(60 * 24 * 6), expireAt: null, image: img('photo-1592194996308-7b43878e84a6'),
  },
  {
    title: 'Giảm 20% tiêm phòng cho mèo trong tháng này',
    summary: 'Các gói vắc xin cho mèo được giảm 20% khi đặt lịch online và thanh toán bằng mã QR.',
    content: 'Từ nay đến hết tháng, các gói vắc xin cho mèo được giảm 20%. Áp dụng khi đặt lịch online và thanh toán bằng mã QR.\n\nMỗi bé được áp dụng một lần. Ưu đãi không cộng dồn với chương trình khác.',
    pinned: 0, status: 'PUBLISHED', publishAt: minusMinutes(60 * 24 * 9), expireAt: `${addDays(TODAY, 18)} 23:59:00`, image: img('photo-1514888286974-6c03e2ca1dba'),
  },
  {
    title: 'Vì sao chó rụng lông nhiều? Khi nào cần đưa đi khám',
    summary: 'Rụng lông theo mùa là bình thường, nhưng rụng thành mảng kèm ngứa, da đỏ có thể là dấu hiệu bệnh.',
    content: 'Chó thay lông 1–2 lần mỗi năm, nhất là khi giao mùa. Đây là hiện tượng bình thường.\n\nCần đưa đi khám khi:\n- Rụng lông thành mảng, lộ da.\n- Da đỏ, có vảy, mùi hôi.\n- Bé gãi, liếm liên tục.\n\nNguyên nhân bệnh lý thường gặp: ve rận, nấm, dị ứng thức ăn, rối loạn nội tiết.\n\nChải lông mỗi ngày, tắm bằng sữa tắm chuyên dụng 1–2 tuần/lần và bổ sung omega-3 giúp lông khỏe hơn.',
    pinned: 0, status: 'PUBLISHED', publishAt: minusMinutes(60 * 24 * 14), expireAt: null, image: img('photo-1561037404-61cd46aa615b'),
  },
  {
    title: 'Ra mắt đặt lịch online và thanh toán bằng mã QR',
    summary: 'Chọn dịch vụ, chọn bác sĩ, đặt lịch và thanh toán ngay trên web. Hệ thống tự xác nhận trong vài giây.',
    content: 'Khách hàng giờ có thể chọn dịch vụ, chọn bác sĩ và đặt lịch ngay trên web. Thanh toán bằng mã QR với mọi ứng dụng ngân hàng, hệ thống tự xác nhận trong vài giây.\n\nSau mỗi lần khám, bạn có thể đánh giá dịch vụ để phòng khám phục vụ tốt hơn.',
    pinned: 0, status: 'PUBLISHED', publishAt: minusMinutes(60 * 24 * 20), expireAt: null, image: null,
  },
  {
    title: 'Lịch nghỉ Tết Dương lịch',
    summary: '',
    content: 'Phòng khám nghỉ ngày 01/01. Bản nháp, chưa đăng.',
    pinned: 0, status: 'DRAFT', publishAt: minusMinutes(60), expireAt: null, image: null,
  },
];
for (const p of posts) {
  await q(
    'INSERT INTO posts (title, summary, content, image_url, is_pinned, status, publish_at, expire_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [p.title, p.summary || null, p.content, p.image, p.pinned, p.status, p.publishAt, p.expireAt, adminRow?.id || null],
  );
}

await conn.commit();

const [{ n: apptCount }] = await q('SELECT COUNT(*) AS n FROM appointments');
const [{ n: recordCount }] = await q('SELECT COUNT(*) AS n FROM medical_records');
console.log('Đã tạo dữ liệu demo:');
console.log(`  ${DOCTORS.length} bác sĩ, ${NURSES.length} y tá, ${CUSTOMERS.length} khách hàng, ${PETS.length} thú cưng, ${SERVICES.length} dịch vụ`);
console.log(`  ${apptCount} lịch hẹn (${Object.entries(stats).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${recordCount} hồ sơ bệnh án`);
const [{ n: reviewCount }] = await q('SELECT COUNT(*) AS n FROM service_reviews');
const [{ n: notiCount }] = await q('SELECT COUNT(*) AS n FROM notifications WHERE is_read = 0');
console.log(`  ${LEAVES.length} yêu cầu nghỉ, 5 hội thoại chat, ${reviewCount} đánh giá, ${posts.length} bài viết, ${notiCount} thông báo mời đánh giá chưa đọc`);
if (!adminEmail) console.log('  Lưu ý: chưa có ADMIN_EMAIL trong .env nên chưa tạo tài khoản Admin.');
await conn.end();
