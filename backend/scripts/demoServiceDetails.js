// Nội dung chi tiết bổ sung cho dữ liệu demo: hướng dẫn chăm sóc sau dịch vụ và phản hồi của phòng khám dưới đánh giá.
// Dùng trong scripts/seedDemo.js.

const L = (...lines) => lines.join('\n');
const LIEN_HE = 'Liên hệ hotline ngay nếu bé bỏ ăn quá 24 giờ, nôn nhiều, khó thở hoặc lừ đừ bất thường';

// Chăm sóc tại nhà sau dịch vụ, theo vị trí loại dịch vụ (0 = Khám bệnh ... 20 = Gói chăm sóc định kỳ). Mỗi ý một dòng.
export const AFTERCARE_BY_CATEGORY = {
  0: L('Cho bé dùng thuốc đúng liều, đúng giờ theo đơn; không tự ý ngưng thuốc khi thấy bé đỡ', 'Theo dõi ăn uống, đi vệ sinh và ghi lại thay đổi để báo bác sĩ khi tái khám',
    'Tái khám đúng hẹn để bác sĩ đánh giá hiệu quả điều trị', LIEN_HE),
  1: L('Theo dõi bé 24–48 giờ sau tiêm: có thể hơi mệt, ăn ít hoặc sưng nhẹ chỗ tiêm, sẽ tự hết', 'Không tắm cho bé trong 3–5 ngày sau tiêm',
    'Hạn chế cho bé vận động mạnh và tiếp xúc chó mèo lạ đến khi tiêm đủ các mũi cơ bản',
    'Đưa bé quay lại ngay nếu sưng mặt, nổi mẩn, nôn, tiêu chảy hoặc khó thở (dấu hiệu phản ứng vắc xin)', 'Phòng khám sẽ gửi email nhắc lịch mũi tiếp theo'),
  2: L('Kết quả được lưu trong hồ sơ khám của bé, xem lại bất kỳ lúc nào trong mục Hồ sơ khám', 'Chỗ lấy máu có thể hơi bầm, ấn nhẹ 1–2 phút nếu còn rỉ máu',
    'Cho bé ăn uống lại bình thường sau khi lấy mẫu (trừ khi bác sĩ dặn khác)', 'Làm theo chỉ định điều trị hoặc tái khám mà bác sĩ đưa ra sau khi đọc kết quả'),
  3: L('Đeo vòng chống liếm liên tục 7–10 ngày, kể cả khi ngủ', 'Giữ vết mổ khô sạch, không tắm đến khi cắt chỉ', 'Cho ăn lượng nhỏ, thức ăn mềm trong 24 giờ đầu sau gây mê',
    'Cho uống thuốc giảm đau, kháng sinh đúng đơn', 'Tái khám kiểm tra vết mổ sau 3 ngày, cắt chỉ sau 7–10 ngày',
    'Đưa bé quay lại nếu vết mổ sưng đỏ, chảy dịch, có mùi hoặc bé bỏ ăn quá 24 giờ'),
  4: L('Cho bé ăn thức ăn mềm hoặc pate trong 2–3 ngày', 'Chải răng cho bé 3–4 lần/tuần bằng bàn chải và kem đánh răng dành cho thú cưng',
    'Có thể dùng gel, nước súc miệng hoặc đồ gặm làm sạch răng giữa các lần chải', 'Kiểm tra răng định kỳ 6–12 tháng/lần'),
  5: L('Chải lông 2–3 lần/tuần để tránh rối và xơ lông', 'Tránh cho bé lăn lộn chỗ bẩn, ẩm ướt trong 1–2 ngày đầu',
    'Theo dõi da: báo phòng khám nếu bé gãi nhiều, da đỏ hoặc nổi mẩn sau khi tắm', 'Lịch tắm phù hợp: chó 2–4 tuần/lần, mèo 1–2 tháng/lần'),
  6: L('Làm đúng khẩu phần hoặc bài tập được hướng dẫn, ghi lại tiến triển mỗi tuần', 'Cân bé 2 tuần/lần, đều cùng một thời điểm trong ngày',
    'Thay đổi thức ăn từ từ trong 7 ngày để tránh rối loạn tiêu hóa', 'Đặt lịch theo dõi sau 4 tuần để bác sĩ điều chỉnh kế hoạch'),
  7: L('Theo dõi sát nhịp thở, màu niêm mạc nướu và mức độ tỉnh táo trong 24–48 giờ', 'Cho bé nghỉ ngơi nơi yên tĩnh, thoáng mát',
    'Dùng thuốc đúng đơn, không cho ăn thức ăn lạ', 'Tái khám đúng hẹn kể cả khi bé đã tỉnh táo', 'Gọi hotline 24/7 ngay khi bé có dấu hiệu trở nặng'),
  8: L('Phòng khám cập nhật tình trạng và gửi ảnh bé trong thời gian nội trú', 'Khi đón về, nghe bác sĩ dặn dò kỹ về thuốc và chế độ ăn',
    'Giữ bé ở không gian yên tĩnh, hạn chế vận động mạnh vài ngày đầu', LIEN_HE),
  9: L('Giữ ổ đẻ ấm (28–30°C cho tuần đầu), sạch và yên tĩnh', 'Cho mẹ ăn thức ăn giàu năng lượng, nhiều bữa nhỏ và đủ nước',
    'Kiểm tra bé con bú đều, cân bé con hằng ngày trong tuần đầu', 'Đưa mẹ quay lại nếu sốt, dịch âm đạo có mùi, bỏ con hoặc co giật'),
  10: L('Làm bài tập tại nhà theo hướng dẫn, mỗi ngày 2–3 lần, mỗi lần 5–10 phút', 'Lót thảm chống trơn ở nơi bé hay đi lại',
    'Kiểm soát cân nặng để giảm áp lực lên khớp', 'Tham gia đủ số buổi theo lộ trình để đạt hiệu quả tốt nhất'),
  11: L('Vệ sinh, giặt nệm, chăn, đồ chơi của bé bằng nước nóng; hút bụi kỹ góc nhà', 'Điều trị đồng thời các thú cưng khác trong nhà',
    'Không tắm 2 ngày trước và sau khi nhỏ thuốc', 'Phòng định kỳ hằng tháng để tránh tái nhiễm'),
  12: L('Giữ bé ấm, ăn nhiều bữa nhỏ (3–4 bữa/ngày) bằng thức ăn dành cho chó mèo con', 'Chưa cho bé ra ngoài, tiếp xúc chó mèo lạ trước khi tiêm đủ mũi',
    'Tẩy giun 2 tuần/lần đến 3 tháng tuổi, sau đó hằng tháng đến 6 tháng tuổi', 'Theo dõi phân, ăn uống và cân nặng mỗi tuần'),
  13: L('Đặt nệm êm, nơi ở ấm áp và dễ tiếp cận; hạn chế leo cầu thang', 'Duy trì vận động nhẹ nhàng hằng ngày',
    'Dùng thuốc và thực phẩm bổ sung đều đặn theo đơn', 'Tầm soát sức khỏe 6 tháng/lần để phát hiện sớm bệnh mạn tính'),
  14: L('Theo dõi kích thước khối u hoặc vùng mổ, chụp ảnh mỗi tuần để so sánh', 'Đeo vòng chống liếm nếu có vết mổ, giữ vết mổ khô sạch',
    'Báo bác sĩ khi bé sụt cân, mệt nhiều hoặc xuất hiện khối u mới', 'Tái khám định kỳ theo phác đồ để đánh giá đáp ứng điều trị'),
  15: L('Cho bé uống đủ nước: đặt nhiều bát nước, cân nhắc thức ăn ướt', 'Dùng đúng thức ăn chuyên biệt bác sĩ chỉ định, không cho ăn thêm đồ khác',
    'Theo dõi lượng nước uống và số lần đi tiểu mỗi ngày', 'Xét nghiệm định kỳ theo hẹn để điều chỉnh thuốc'),
  16: L('Khi đón bé, phòng khám bàn giao nhật ký ăn uống, đi vệ sinh trong thời gian lưu trú', 'Cho bé nghỉ ngơi, ăn lượng vừa phải trong ngày đầu về nhà',
    'Bé có thể hơi mệt hoặc đòi chủ nhiều hơn 1–2 ngày, đây là bình thường'),
  17: L('Luyện tập 10–15 phút mỗi ngày theo bài huấn luyện viên hướng dẫn', 'Thưởng ngay khi bé làm đúng, không la mắng hay đánh bé',
    'Cả nhà dùng cùng một khẩu lệnh để bé không bị rối', 'Ghi lại tiến bộ để trao đổi trong buổi tiếp theo'),
  18: L('Cất giữ cẩn thận giấy chứng nhận, sổ tiêm và mã chip', 'Kiểm tra lại quy định của nước đến và hãng bay trước ngày bay',
    'Cập nhật thông tin chủ nuôi khi đổi số điện thoại hoặc địa chỉ'),
  19: L('Tóm tắt buổi khám và đơn thuốc được gửi qua email sau buổi hẹn', 'Làm theo hướng dẫn chăm sóc của bác sĩ, ghi lại diễn tiến của bé',
    'Đưa bé đến phòng khám nếu bác sĩ chỉ định thêm xét nghiệm hoặc khi bé trở nặng'),
  20: L('Phòng khám nhắc lịch các mục trong gói qua email và thông báo', 'Theo dõi số lượt còn lại trong gói tại quầy hoặc qua hotline',
    'Gói có hiệu lực 12 tháng (gói spa 6 tháng) kể từ ngày đăng ký'),
};

// Hướng dẫn riêng cho một số dịch vụ, thay cho nội dung theo loại dịch vụ.
export const AFTERCARE_BY_SERVICE = {
  14: L('Không tắm cho bé 2 ngày sau khi nhỏ gáy để thuốc kịp phát huy tác dụng', 'Không cho bé khác liếm vùng gáy vừa nhỏ thuốc',
    'Bé có thể đi ngoài ra giun sau khi tẩy, dọn sạch phân ngay', 'Nhắc lại sau 3 tháng (chó mèo con 2–4 tuần)'),
  16: L('Không tắm và không xoa mạnh vùng gáy trong 2 ngày', 'Đăng ký thông tin chủ nuôi gắn với mã chip theo hướng dẫn', 'Quét kiểm tra chip mỗi lần đi khám định kỳ'),
  31: L('Theo dõi chỗ đặt kim truyền: sưng, đỏ thì báo phòng khám', 'Cho bé uống nước từ từ, ăn lượng nhỏ', LIEN_HE),
  34: L('Chải lông hằng ngày với giống lông dài để giữ lông mượt', 'Lịch tắm phù hợp: chó 2–4 tuần/lần, mèo 1–2 tháng/lần', 'Tránh cho bé ra mưa, nghịch nước bẩn trong 1–2 ngày'),
  35: L('Chải lông 2–3 lần/tuần để giữ kiểu', 'Bôi kem chống nắng cho thú cưng nếu cắt ngắn và hay ra ngoài trời', 'Cắt tỉa lại sau 6–8 tuần'),
  36: L('Vệ sinh tai 1–2 lần/tuần bằng dung dịch chuyên dụng, không dùng tăm bông chọc sâu', 'Cắt móng 2–4 tuần/lần', 'Báo phòng khám nếu tai có mùi hôi hoặc bé lắc đầu nhiều'),
  37: L('Tắm thuốc theo đúng lịch đã hẹn (thường 2 lần/tuần trong 3–4 tuần)', 'Giặt và phơi nắng đồ dùng của bé', 'Tái khám soi da sau 2–4 tuần'),
  90: L('Khi đón bé, phòng khám bàn giao nhật ký ăn uống, đi vệ sinh và ảnh của bé trong thời gian lưu trú', 'Cho bé ăn lượng vừa phải ngày đầu về nhà để tránh rối loạn tiêu hóa'),
  91: L('Khi đón bé, phòng khám bàn giao nhật ký ăn uống, đi vệ sinh và ảnh của bé trong thời gian lưu trú', 'Mèo có thể trốn hoặc ít ăn 1–2 ngày đầu về nhà, hãy để bé tự làm quen lại'),
  94: L('Phòng khám nhắn tin khi đón và khi trả bé', 'Chuẩn bị lồng hoặc dây dắt trước giờ hẹn'),
  95: L('Phòng khám gửi ảnh và quãng đường dắt bé sau mỗi lần đi dạo', 'Cho bé uống nước và nghỉ ngơi sau khi về'),
};

// Phản hồi của phòng khám dưới đánh giá, theo số sao. {name}: tên khách, {pet}: tên thú cưng, {doctor}: bác sĩ thực hiện.
export const REPLIES = {
  5: [
    'Cảm ơn anh/chị {name} đã tin tưởng phòng khám! Cả ê-kíp rất vui khi bé {pet} khỏe mạnh. Hẹn gặp lại bé trong lần khám tới ạ.',
    'Phòng khám cảm ơn đánh giá của anh/chị. Bác sĩ {doctor} và các bạn y tá rất vui khi được chăm sóc bé {pet}. Chúc bé luôn khỏe ạ!',
    'Cảm ơn anh/chị đã dành thời gian chia sẻ trải nghiệm. Phòng khám sẽ tiếp tục giữ chất lượng dịch vụ như vậy. Chúc bé {pet} hay ăn chóng lớn!',
  ],
  4: [
    'Cảm ơn anh/chị {name} đã góp ý. Phòng khám đã ghi nhận để cải thiện, mong lần tới anh/chị và bé {pet} hài lòng trọn vẹn hơn ạ.',
    'Cảm ơn anh/chị đã đánh giá. Những điểm chưa tốt anh/chị nêu đã được chuyển tới bộ phận phụ trách. Hẹn gặp lại bé {pet} ạ.',
  ],
  3: [
    'Phòng khám xin lỗi vì trải nghiệm chưa như mong đợi. Bộ phận chăm sóc khách hàng sẽ liên hệ anh/chị trong 24 giờ để tìm hiểu thêm và hỗ trợ bé {pet}.',
    'Cảm ơn anh/chị {name} đã phản hồi thẳng thắn. Phòng khám đã rà soát lại quy trình tiếp nhận và sẽ cải thiện thời gian chờ. Mong được phục vụ anh/chị tốt hơn.',
  ],
  low: [
    'Phòng khám thành thật xin lỗi anh/chị {name}. Quản lý phòng khám sẽ gọi điện cho anh/chị trong hôm nay để xem lại toàn bộ quá trình và hỗ trợ bé {pet}, kể cả tái khám miễn phí nếu cần.',
    'Phòng khám rất tiếc về trải nghiệm này. Phòng khám đã làm việc với bác sĩ và nhân viên liên quan, đồng thời sẽ liên hệ anh/chị để hỗ trợ bé {pet}. Mong anh/chị cho phòng khám cơ hội được phục vụ tốt hơn.',
  ],
};
