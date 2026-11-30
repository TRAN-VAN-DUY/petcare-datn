// Tài liệu OpenAPI 3 của backend. Xem tại /api-docs (Swagger UI), bản JSON tại /api-docs.json.
// Thêm hoặc đổi API trong routes/index.js thì sửa lại file này cho khớp.

const DESCRIPTION = `
API của hệ thống chăm sóc và đặt lịch khám thú cưng. Mọi API nằm dưới **/api**.

## Định dạng trả về
Thành công: \`{ "status": true, "message": "OK", "data": ... }\`.
Lỗi: \`{ "status": false, "message": "Lý do bằng tiếng Việt" }\` với mã HTTP 400 (dữ liệu sai), 401 (chưa đăng nhập),
403 (không có quyền), 404 (không tìm thấy), 409 (trùng, ví dụ trùng giờ), 503 (database tạm thời không truy cập được).

Ngày giờ là chuỗi giờ Việt Nam \`YYYY-MM-DD HH:mm:ss\`, không có múi giờ. Tiền là số nguyên, đơn vị đồng.

## Đăng nhập
Không có mật khẩu: frontend hiện nút **Đăng nhập bằng Google** (Google Identity Services, cùng \`GOOGLE_CLIENT_ID\` với backend),
nhận Google ID token rồi gọi \`POST /api/auth/google\` với \`{ "token": "<Google ID token>" }\`.

Kết quả trả về:
- **cookie HttpOnly \`sessionToken\`**: dùng khi frontend cùng tên miền với backend, gọi API với \`credentials: 'include'\`;
- **\`data.token\`**: dùng khi frontend khác tên miền (cookie bên thứ ba hay bị trình duyệt chặn). Lưu lại và gửi header
  \`Authorization: Bearer <token>\` ở mọi lần gọi.

Mỗi tài khoản chỉ có **một phiên**: đăng nhập nơi khác thì token cũ hết hiệu lực (401). Token hết hạn sau 7 ngày.

**Thử API trong trang này:** đăng nhập trên web, lấy token từ \`data.token\` của \`POST /api/auth/google\` (tab Network),
bấm **Authorize** ở góc phải và dán token.

## Frontend khác dùng chung backend
1. Thêm địa chỉ frontend vào biến \`CORS_ORIGINS\` của backend (nhiều địa chỉ cách nhau bằng dấu phẩy).
2. Thêm cùng địa chỉ đó vào **Authorized JavaScript origins** của OAuth Client trên Google Cloud.
3. Dùng header \`Authorization: Bearer <token>\` như trên.
4. Khách vãng lai chat: lưu \`data.guestKey\` trả về từ \`POST /api/chat/conversations\` và gửi header \`X-Guest-Key\` ở các lần sau.

## Thời gian thực (Socket.IO, cùng địa chỉ backend)
\`\`\`js
const socket = io('<địa chỉ backend>', { withCredentials: true, auth: { token, guestKey } });
\`\`\`
| Sự kiện server gửi | Ai nhận | Dữ liệu |
| --- | --- | --- |
| \`notification:new\` | chính chủ tài khoản | một dòng thông báo (chuông), ví dụ mời đánh giá khi lịch hẹn hoàn thành |
| \`chat:message\` | người trong phòng hội thoại | tin nhắn mới |
| \`chat:conversation\` | phòng hội thoại và nhân viên | trạng thái hội thoại thay đổi (chờ nhân viên, đang tư vấn, đã đóng) |

Client gửi \`conversation:join\` (id, ack) để vào phòng hội thoại và \`conversation:leave\` (id) để rời.

## Vai trò
\`CUSTOMER\` (khách), \`DOCTOR\` (bác sĩ), \`NURSE\` (y tá), \`ADMIN\`. Nhóm **Y tá** dùng được cho cả Admin.
`;

// ---------- Tiện ích dựng tài liệu ----------
const ok = (description, data) => ({
  description,
  content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Envelope' }, ...(data ? [{ properties: { data } }] : [])] } } },
});
const err = (description) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const arr = (items) => ({ type: 'array', items });
const idPath = (name = 'id', description = 'Mã') => ({ name, in: 'path', required: true, description, schema: { type: 'integer' } });
const q = (name, description, schema = { type: 'string' }) => ({ name, in: 'query', description, schema });
const body = (properties, required = [], example) => ({
  required: true,
  content: { 'application/json': { schema: { type: 'object', ...(required.length ? { required } : {}), properties }, ...(example ? { example } : {}) } },
});
// Bộ lọc lịch sử hội thoại (khách và y tá/admin dùng chung).
const CHAT_HISTORY_FILTERS = [
  q('status', 'Trạng thái', { type: 'string', enum: ['BOT', 'WAITING_STAFF', 'WITH_STAFF', 'CLOSED'] }),
  q('keyword', 'Tìm theo tên, email, số điện thoại của khách hoặc nội dung tin nhắn'),
  q('from', 'Tạo từ ngày', { type: 'string', format: 'date' }),
  q('to', 'Tạo đến ngày', { type: 'string', format: 'date' }),
  q('page', 'Trang, bắt đầu từ 1', { type: 'integer', default: 1 }),
  q('pageSize', 'Số dòng mỗi trang (tối đa 100)', { type: 'integer', default: 20 }),
];
const ROLE_NOTE = { CUSTOMER: 'Khách (CUSTOMER)', DOCTOR: 'Bác sĩ (DOCTOR)', STAFF: 'Y tá hoặc Admin', ADMIN: 'Admin' };

// op: một API. auth: undefined (không cần), 'optional', 'login' hoặc vai trò trong ROLE_NOTE.
function op(tag, summary, { description = '', params, requestBody, auth, data, responses = {} } = {}) {
  const needAuth = auth && auth !== 'optional';
  const note = auth === 'optional' ? 'Không bắt buộc đăng nhập.' : auth === 'login' ? 'Cần đăng nhập.' : auth ? `Quyền: ${ROLE_NOTE[auth]}.` : 'Không cần đăng nhập.';
  return {
    tags: [tag],
    summary,
    description: [note, description].filter(Boolean).join('\n\n'),
    ...(params ? { parameters: params } : {}),
    ...(requestBody ? { requestBody } : {}),
    // Swagger UI chỉ gửi được header Bearer; cookie sessionToken do trình duyệt tự gửi khi frontend cùng tên miền.
    ...(auth ? { security: needAuth ? [{ bearerAuth: [] }] : [{}, { bearerAuth: [] }] } : { security: [] }),
    responses: {
      200: ok('Thành công', data),
      ...(needAuth ? { 401: err('Chưa đăng nhập hoặc phiên hết hạn'), 403: err('Không có quyền') } : {}),
      ...responses,
    },
  };
}

const APPOINTMENT_FILTERS = [
  q('from', 'Từ ngày (YYYY-MM-DD)', { type: 'string', format: 'date' }),
  q('to', 'Đến ngày (YYYY-MM-DD)', { type: 'string', format: 'date' }),
  q('status', 'Trạng thái lịch hẹn', ref('AppointmentStatus')),
];
const PET_BODY = body(
  {
    name: { type: 'string' }, species: { type: 'string', example: 'Chó' }, gender: { type: 'string', enum: ['MALE', 'FEMALE'] },
    breed: { type: 'string' }, birthDate: { type: 'string', format: 'date' }, weightKg: { type: 'number' },
    identifyingMarks: { type: 'string' }, isNeutered: { type: 'boolean' }, avatarUrl: { type: 'string' }, note: { type: 'string' },
  },
  ['name', 'species', 'gender'],
  { name: 'Mướp', species: 'Mèo', gender: 'FEMALE', breed: 'Mèo ta', birthDate: '2024-03-01', weightKg: 4.1, isNeutered: true },
);
const POST_BODY = body(
  {
    title: { type: 'string', maxLength: 200 }, summary: { type: 'string', maxLength: 300, description: 'Mô tả ngắn trên thẻ bài viết' },
    content: { type: 'string' }, imageUrl: { type: 'string' }, isPinned: { type: 'boolean', description: 'Hiện thanh thông báo ở đầu mọi trang' },
    status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] },
    publishAt: { type: 'string', example: '2026-10-20T08:00', description: 'Để trống: đăng ngay' },
    expireAt: { type: 'string', example: '2026-10-31T23:59', description: 'Để trống: không hết hạn' },
  },
  ['title', 'content', 'status'],
  { title: 'Phòng khám nghỉ lễ 2/9', summary: 'Nghỉ cả ngày 02/09', content: 'Phòng khám nghỉ...', status: 'PUBLISHED', isPinned: true, expireAt: '2026-09-02T23:59' },
);

const paths = {
  // ---------- Đăng nhập ----------
  '/auth/google': {
    post: op('Đăng nhập', 'Đăng nhập bằng Google ID token', {
      description: 'Tài khoản chưa có thì tự tạo tài khoản khách. Đăng nhập mới làm phiên cũ hết hiệu lực.',
      requestBody: body({ token: { type: 'string', description: 'Google ID token (credential từ Google Identity Services)' } }, ['token']),
      data: { type: 'object', properties: { user: ref('AuthUser'), token: { type: 'string' }, expiresInDays: { type: 'integer', example: 7 } } },
      responses: { 401: err('Google ID token không hợp lệ'), 403: err('Tài khoản bị khóa') },
    }),
  },
  '/auth/check-login': {
    get: op('Đăng nhập', 'Lấy tài khoản đang đăng nhập', { auth: 'login', data: { type: 'object', properties: { user: ref('AuthUser') } } }),
  },
  '/auth/logout': { post: op('Đăng nhập', 'Đăng xuất (hủy phiên)', { auth: 'login' }) },

  // ---------- Công khai ----------
  '/home': {
    get: op('Công khai', 'Dữ liệu trang chủ', {
      description: 'Dịch vụ nổi bật, đội ngũ bác sĩ, 4 bài viết mới nhất, nội dung giới thiệu và hotline.',
      data: {
        type: 'object',
        properties: { featured: arr(ref('Service')), doctors: arr(ref('Doctor')), posts: arr(ref('Post')), contents: { type: 'object', additionalProperties: true } },
      },
    }),
  },
  '/services': {
    get: op('Công khai', 'Tìm và lọc dịch vụ', {
      params: [q('keyword', 'Tên dịch vụ'), q('categoryId', 'Loại dịch vụ', { type: 'integer' }), q('minPrice', 'Giá từ', { type: 'integer' }), q('maxPrice', 'Giá đến', { type: 'integer' })],
      data: arr(ref('Service')),
    }),
  },
  '/services/{id}': { get: op('Công khai', 'Chi tiết dịch vụ', { params: [idPath()], data: ref('Service'), responses: { 404: err('Không tìm thấy dịch vụ') } }) },
  '/services/{id}/often-with': {
    get: op('Công khai', 'Dịch vụ thường được đặt kèm', {
      description: 'Các dịch vụ hay nằm chung một lịch hẹn (không tính lịch đã hủy) với dịch vụ này, xếp theo số lịch hẹn chung (together_count). Mảng rỗng nếu chưa có dữ liệu.',
      params: [idPath()],
      responses: { 404: err('Không tìm thấy dịch vụ') },
    }),
  },
  '/services/{id}/reviews': {
    get: op('Công khai', 'Đánh giá của một dịch vụ', {
      description: 'Điểm trung bình, số lượt theo từng mức sao (luôn tính trên toàn bộ) và danh sách nhận xét đã lọc, sắp xếp (không gồm nhận xét bị Admin ẩn). total: số nhận xét khớp bộ lọc.',
      params: [
        idPath(),
        q('rating', 'Chỉ lấy đánh giá đúng số sao này (1–5)', { type: 'integer', minimum: 1, maximum: 5 }),
        q('withComment', '1: chỉ lấy đánh giá có nhận xét', { type: 'string', enum: ['1'] }),
        q('sort', 'newest: mới nhất, oldest: cũ nhất, highest: sao cao trước, lowest: sao thấp trước', { type: 'string', enum: ['newest', 'oldest', 'highest', 'lowest'], default: 'newest' }),
        q('limit', 'Số nhận xét, tối đa 50', { type: 'integer', default: 10 }),
        q('offset', 'Bỏ qua bao nhiêu nhận xét', { type: 'integer', default: 0 }),
      ],
      data: { type: 'object', properties: { summary: ref('ReviewSummary'), total: { type: 'integer' }, items: arr(ref('PublicReview')) } },
    }),
  },
  '/categories': { get: op('Công khai', 'Danh sách loại dịch vụ', { data: arr(ref('Category')) }) },
  '/doctors': { get: op('Công khai', 'Đội ngũ bác sĩ', { data: arr(ref('Doctor')) }) },
  '/posts': {
    get: op('Công khai', 'Bài viết đang hiện', {
      description: 'Đã đăng, đến giờ đăng và chưa hết hạn. Bài ghim lên trước.',
      params: [q('pinned', '1: chỉ lấy bài ghim (thanh thông báo đầu trang)', { type: 'string', enum: ['1'] })],
      data: arr(ref('Post')),
    }),
  },
  '/posts/{id}': { get: op('Công khai', 'Chi tiết bài viết', { params: [idPath()], data: ref('Post'), responses: { 404: err('Không có hoặc đã hết hạn') } }) },
  '/booking/slots': {
    get: op('Đặt lịch', 'Các giờ còn bác sĩ rảnh trong ngày', {
      description: 'Khoảng thời gian = tổng thời lượng các dịch vụ đã chọn.',
      params: [
        { ...q('date', 'Ngày khám (YYYY-MM-DD)', { type: 'string', format: 'date' }), required: true },
        { ...q('serviceIds', 'Mã các dịch vụ, cách nhau bằng dấu phẩy', { type: 'string', example: '1,3' }), required: true },
        q('petId', 'Thú cưng: bỏ các giờ bé đã có lịch hẹn khác (một bé không khám hai nơi cùng lúc)', { type: 'integer' }),
      ],
      data: { type: 'object', properties: { totalDuration: { type: 'integer' }, totalAmount: { type: 'integer' }, slots: arr({ type: 'object', properties: { time: { type: 'string', example: '08:30' } } }) } },
    }),
  },
  '/booking/doctors': {
    get: op('Đặt lịch', 'Bác sĩ nhận được toàn bộ khoảng thời gian', {
      params: [
        { ...q('date', 'Ngày khám', { type: 'string', format: 'date' }), required: true },
        { ...q('startTime', 'Giờ bắt đầu HH:mm', { type: 'string', example: '08:30' }), required: true },
        { ...q('serviceIds', 'Mã các dịch vụ', { type: 'string', example: '1,3' }), required: true },
      ],
      data: arr(ref('Doctor')),
    }),
  },

  // ---------- Chat ----------
  '/chat/conversations': {
    get: op('Chat', 'Lịch sử chat của chính người gọi', {
      auth: 'optional',
      description: 'Các cuộc trò chuyện (có ít nhất một tin) của tài khoản đang đăng nhập, hoặc của khách vãng lai theo header `X-Guest-Key`, mới nhất trước. Mỗi mục có `title` (câu đầu tiên khách gõ), `last_message`, `message_count`.',
      params: [{ name: 'X-Guest-Key', in: 'header', schema: { type: 'string', format: 'uuid' }, description: 'Mã khách vãng lai' }],
    }),
    post: op('Chat', 'Mở hội thoại (lấy hội thoại đang mở hoặc tạo mới)', {
      auth: 'optional',
      description: 'Khách vãng lai: lưu `data.guestKey` và gửi header `X-Guest-Key` ở các lần sau.',
      params: [{ name: 'X-Guest-Key', in: 'header', schema: { type: 'string', format: 'uuid' }, description: 'Mã khách vãng lai (nếu đã có)' }],
      data: { type: 'object', properties: { conversation: ref('Conversation'), messages: arr(ref('Message')), guestKey: { type: 'string', nullable: true } } },
    }),
  },
  '/chat/conversations/{id}/messages': {
    get: op('Chat', 'Xem lại tin nhắn của một cuộc trò chuyện', {
      auth: 'optional',
      description: 'Cuộc trò chuyện phải thuộc về người gọi (tài khoản hoặc mã khách vãng lai), nếu không trả 403.',
      params: [idPath('id', 'Mã hội thoại')],
    }),
    post: op('Chat', 'Khách gửi tin nhắn', {
      auth: 'optional',
      description: 'Hội thoại ở trạng thái BOT thì chatbot Gemini trả lời bằng function calling: Gemini chọn công cụ tra dữ liệu theo vai trò người chat (khách vãng lai, khách hàng, bác sĩ, y tá, admin), server chạy truy vấn với quyền của phiên đăng nhập. Khách cần tư vấn chuyên sâu thì chuyển sang chờ nhân viên. Gemini lỗi hoặc quá tải (đã thử lại tối đa 3 lần) thì bot báo thử lại sau, hội thoại vẫn ở chế độ bot.',
      params: [idPath('id', 'Mã hội thoại')],
      requestBody: body({ content: { type: 'string' } }, ['content'], { content: 'Tiêm phòng dại giá bao nhiêu?' }),
      data: { type: 'object', properties: { conversation: ref('Conversation'), messages: arr(ref('Message')) } },
    }),
  },
  '/chat/conversations/{id}/actions': {
    post: op('Chat', 'Khách bấm nút trên thẻ đặt lịch trong khung chat', {
      auth: 'CUSTOMER',
      description: [
        'Đặt lịch qua chatbot. Bản nháp lưu ở `conversation.booking_draft`; mọi giá trị đều được server kiểm tra lại.',
        'Tin nhắn của bot có `meta.type` để giao diện vẽ thẻ: `pick_services`, `pick_pet`, `no_pet`, `pick_date`, `pick_slot`,',
        '`pick_doctor`, `pick_payment`, `need_contact`, `summary`, `payment_qr`, `booked`, `booking_cancelled`.',
        '',
        '| action | dữ liệu kèm theo |',
        '|---|---|',
        '| `start` | `serviceIds` (tùy chọn) |',
        '| `pick_services` | `serviceIds: number[]` |',
        '| `pick_pet` | `petId` |',
        '| `pick_date` | `date` (YYYY-MM-DD) |',
        '| `pick_slot` | `startTime` (HH:mm) |',
        '| `pick_doctor` | `doctorId` |',
        '| `pick_payment` | `paymentMethod`: ONLINE \\| COUNTER |',
        '| `set_contact` | `phone`, `address` |',
        '| `edit` | `field`: services \\| pet \\| date \\| slot \\| doctor \\| payment \\| contact |',
        '| `confirm` | (không) – tạo lịch hẹn; ONLINE thì trả thẻ `payment_qr` |',
        '| `check_payment` | (không) – hỏi trạng thái thanh toán QR; đã trả thì gửi thẻ `booked` |',
        '| `cancel` | (không) – bỏ bản nháp; đang chờ QR thì bỏ luôn lịch chưa thanh toán |',
        '| `cancel_booked` | `appointmentId` – hủy lịch vừa đặt nhanh qua chat (nút "Hủy lịch này") |',
      ].join('\n'),
      params: [idPath('id', 'Mã hội thoại')],
      requestBody: body(
        {
          action: { type: 'string', enum: ['start', 'pick_services', 'pick_pet', 'pick_date', 'pick_slot', 'pick_doctor', 'pick_payment', 'set_contact', 'edit', 'confirm', 'check_payment', 'cancel', 'cancel_booked'] },
          appointmentId: { type: 'integer' },
          serviceIds: { type: 'array', items: { type: 'integer' } },
          petId: { type: 'integer' },
          date: { type: 'string', format: 'date' },
          startTime: { type: 'string', example: '15:00' },
          doctorId: { type: 'integer' },
          paymentMethod: { type: 'string', enum: ['ONLINE', 'COUNTER'] },
          phone: { type: 'string' },
          address: { type: 'string' },
          field: { type: 'string', enum: ['services', 'pet', 'date', 'slot', 'doctor', 'payment', 'contact'] },
        },
        ['action'],
        { action: 'pick_slot', startTime: '15:00' },
      ),
      data: {
        type: 'object',
        properties: {
          draft: { type: 'object', nullable: true, description: 'Bản nháp sau thao tác (null: đã đặt xong hoặc đã hủy)' },
          messages: arr(ref('Message')),
          paymentStatus: { type: 'string', enum: ['UNPAID', 'PAID'], description: 'Chỉ có với check_payment' },
        },
      },
      responses: { 409: err('Đang xử lý thao tác trước') },
    }),
  },
  '/chat/conversations/{id}/request-staff': {
    post: op('Chat', 'Yêu cầu gặp nhân viên', {
      auth: 'optional',
      description: 'Khách vãng lai phải gửi kèm họ tên và số điện thoại.',
      params: [idPath('id', 'Mã hội thoại')],
      requestBody: body({ guestName: { type: 'string' }, guestPhone: { type: 'string' } }),
    }),
  },
  '/chat/conversations/{id}/close': { post: op('Chat', 'Khách kết thúc hội thoại', { auth: 'optional', params: [idPath('id', 'Mã hội thoại')] }) },

  // ---------- Tải ảnh ----------
  '/uploads/image': {
    post: op('Tải ảnh', 'Tải ảnh lên (JPG, PNG, WebP, tối đa 2 MB)', {
      auth: 'login',
      description: 'Trả về URL ảnh để gửi kèm các API lưu thông tin (avatarUrl, imageUrl).',
      params: [{ ...q('folder', 'Loại ảnh', { type: 'string', enum: ['pets', 'services', 'avatars', 'posts'] }), required: true }],
      requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } }, required: ['file'] } } } },
      data: { type: 'object', properties: { url: { type: 'string' } } },
    }),
  },

  // ---------- Khách ----------
  '/me/profile': {
    put: op('Khách', 'Sửa thông tin cá nhân', {
      auth: 'CUSTOMER',
      requestBody: body({ fullName: { type: 'string' }, phone: { type: 'string' }, address: { type: 'string' }, avatarUrl: { type: 'string' } }, ['fullName']),
      data: ref('AuthUser'),
    }),
  },
  '/me/pets': {
    get: op('Khách', 'Thú cưng của tôi', { auth: 'CUSTOMER', data: arr(ref('Pet')) }),
    post: op('Khách', 'Thêm thú cưng', { auth: 'CUSTOMER', requestBody: PET_BODY, data: ref('Pet') }),
  },
  '/me/pets/{id}': {
    get: op('Khách', 'Hồ sơ thú cưng và hồ sơ khám bệnh', {
      auth: 'CUSTOMER', params: [idPath()],
      description: '`history`: mỗi lịch hẹn (mới nhất trước) kèm `services` và `record` (ghi chú của bác sĩ, null nếu chưa khám).',
      data: { type: 'object', properties: { pet: ref('Pet'), history: arr(ref('PetVisit')), appointments: arr(ref('Appointment')), records: arr(ref('MedicalRecord')) } },
    }),
    put: op('Khách', 'Sửa thú cưng', { auth: 'CUSTOMER', params: [idPath()], requestBody: PET_BODY, data: ref('Pet') }),
  },
  '/me/chats': {
    get: op('Khách', 'Lịch sử các cuộc trò chuyện của tôi', { auth: 'CUSTOMER', params: CHAT_HISTORY_FILTERS, data: ref('ConversationPage') }),
  },
  '/me/chats/{id}': {
    get: op('Khách', 'Chi tiết một cuộc trò chuyện của tôi (kèm toàn bộ tin nhắn)', {
      auth: 'CUSTOMER', params: [idPath()], data: ref('ConversationDetail'), responses: { 404: err('Không có hoặc không phải hội thoại của mình') },
    }),
  },
  '/me/favorites': {
    get: op('Khách', 'Dịch vụ đã chọn', { auth: 'CUSTOMER', data: arr(ref('Service')) }),
    post: op('Khách', 'Thêm vào dịch vụ đã chọn', { auth: 'CUSTOMER', requestBody: body({ serviceId: { type: 'integer' } }, ['serviceId']) }),
  },
  '/me/favorites/{serviceId}': { delete: op('Khách', 'Bỏ khỏi dịch vụ đã chọn', { auth: 'CUSTOMER', params: [idPath('serviceId', 'Mã dịch vụ')] }) },
  '/me/appointments': {
    get: op('Khách', 'Lịch hẹn của tôi', { auth: 'CUSTOMER', params: [q('petId', 'Thú cưng', { type: 'integer' }), ...APPOINTMENT_FILTERS], data: arr(ref('Appointment')) }),
    post: op('Khách', 'Đặt lịch', {
      auth: 'CUSTOMER',
      description: 'Lần đầu đặt lịch phải gửi số điện thoại và địa chỉ (được lưu vào tài khoản). Trả 409 khi bác sĩ đã có lịch khác, hoặc thú cưng đã có lịch hẹn khác chồng giờ (kể cả với bác sĩ khác).',
      requestBody: body(
        {
          petId: { type: 'integer' }, serviceIds: arr({ type: 'integer' }), date: { type: 'string', format: 'date' },
          startTime: { type: 'string', example: '08:30' }, doctorId: { type: 'integer' }, paymentMethod: { type: 'string', enum: ['ONLINE', 'COUNTER'] },
          phone: { type: 'string' }, address: { type: 'string' }, note: { type: 'string' },
        },
        ['petId', 'serviceIds', 'date', 'startTime', 'doctorId', 'paymentMethod'],
        { petId: 3, serviceIds: [1, 3], date: '2026-10-20', startTime: '08:30', doctorId: 2, paymentMethod: 'ONLINE', phone: '0912345678', address: 'Hà Nội' },
      ),
      data: ref('AppointmentDetail'),
      responses: { 409: err('Bác sĩ vừa có lịch khác trong giờ này, hoặc thú cưng đã có lịch hẹn chồng giờ') },
    }),
  },
  '/me/appointments/{id}': {
    get: op('Khách', 'Chi tiết lịch hẹn (kèm dịch vụ, hồ sơ khám, đánh giá)', { auth: 'CUSTOMER', params: [idPath()], data: ref('AppointmentDetail') }),
    delete: op('Khách', 'Bỏ lịch hẹn chưa thanh toán (khi đóng mã QR)', {
      auth: 'CUSTOMER',
      description: 'Gọi khi khách bấm dấu X đóng mã QR. Chỉ áp dụng lịch ONLINE, đang BOOKED, chưa thanh toán. Lịch hẹn bị xóa hẳn (không lưu), giờ của bác sĩ được trả lại. '
        + 'Trước khi xóa hệ thống hỏi lại nhà cung cấp thanh toán; nếu tiền đã vào thì trả 409 và giữ lịch.',
      params: [idPath()], data: { type: 'object', properties: { id: { type: 'integer' }, discarded: { type: 'boolean' } } },
    }),
  },
  '/me/appointments/{id}/cancel': {
    post: op('Khách', 'Khách tự hủy lịch hẹn', {
      auth: 'CUSTOMER',
      description: 'Dùng ở mục Lịch hẹn của tôi. Lý do bắt buộc (tối đa 400 ký tự), lưu vào cancel_reason dạng "Khách hủy: <lý do>" để admin xem. '
        + 'Đóng mã QR khi chưa trả tiền thì gọi DELETE /me/appointments/{id}, không cần lý do. '
        + 'Chỉ lịch chưa check-in (BOOKED) và chưa tới giờ hẹn. Lịch đã thanh toán vẫn hủy được, phòng khám liên hệ hoàn tiền. '
        + 'Lịch thật sự đã đặt (tại quầy hoặc online đã trả tiền) thì báo bác sĩ và gửi email xác nhận hủy. '
        + 'Lưu ý: lịch chưa check-in quá 15 phút so với giờ hẹn sẽ được hệ thống tự hủy.',
      params: [idPath()],
      requestBody: body({ reason: { type: 'string', maxLength: 400, example: 'Bé đã khỏe, không cần khám nữa' } }, ['reason']),
    }),
  },
  '/me/appointments/{id}/payment-qr': {
    post: op('Khách', 'Tạo mã QR thanh toán online', {
      auth: 'CUSTOMER',
      description: 'Chỉ lịch hẹn chọn ONLINE và chưa thanh toán. Nội dung chuyển khoản `TC<mã lịch hẹn>`; khi tiền vào, hệ thống tự đánh dấu đã thanh toán.',
      params: [idPath()], data: ref('PaymentQr'),
    }),
  },
  '/me/appointments/{id}/payment-status': {
    get: op('Khách', 'Trạng thái thanh toán (gọi lại mỗi vài giây khi đang hiện QR)', {
      auth: 'CUSTOMER', params: [idPath()],
      data: { type: 'object', properties: { paymentStatus: { type: 'string', enum: ['UNPAID', 'PAID'] } } },
    }),
  },
  '/me/appointments/{id}/reviews': {
    put: op('Khách', 'Đánh giá dịch vụ của lịch hẹn', {
      auth: 'CUSTOMER',
      description: 'Chỉ lịch hẹn của chính khách và đã hoàn thành (COMPLETED). Mỗi dịch vụ một đánh giá; gửi lại là sửa. Đánh giá xong thì thông báo mời đánh giá thành đã đọc.',
      params: [idPath()],
      requestBody: body(
        { reviews: arr({ type: 'object', required: ['serviceId', 'rating'], properties: { serviceId: { type: 'integer' }, rating: { type: 'integer', minimum: 1, maximum: 5 }, comment: { type: 'string', maxLength: 1000 } } }) },
        ['reviews'],
        { reviews: [{ serviceId: 1, rating: 5, comment: 'Bác sĩ rất nhẹ nhàng' }, { serviceId: 3, rating: 4 }] },
      ),
      data: arr(ref('Review')),
    }),
  },
  '/me/notifications': {
    get: op('Khách', 'Thông báo (chuông): 20 thông báo mới nhất và số chưa đọc', {
      auth: 'CUSTOMER',
      description: 'Thông báo mới cũng được đẩy qua Socket.IO, sự kiện `notification:new`.',
      data: { type: 'object', properties: { items: arr(ref('Notification')), unread: { type: 'integer' } } },
    }),
  },
  '/me/notifications/read-all': { put: op('Khách', 'Đánh dấu đã đọc tất cả', { auth: 'CUSTOMER' }) },
  '/me/notifications/{id}/read': {
    put: op('Khách', 'Đánh dấu một thông báo đã đọc', { auth: 'CUSTOMER', params: [idPath()], data: { type: 'object', properties: { unread: { type: 'integer' } } } }),
  },

  // ---------- Bác sĩ ----------
  '/doctor/profile': {
    get: op('Bác sĩ', 'Hồ sơ của tôi', { auth: 'DOCTOR', data: ref('AuthUser') }),
    put: op('Bác sĩ', 'Sửa hồ sơ của tôi', {
      auth: 'DOCTOR',
      description: 'Không đổi được email, vai trò, trạng thái (chỉ Admin).',
      requestBody: body({
        fullName: { type: 'string' }, phone: { type: 'string' }, address: { type: 'string' }, avatarUrl: { type: 'string' },
        experienceYears: { type: 'integer', example: 5 }, achievements: { type: 'string' },
      }, ['fullName']),
      data: ref('AuthUser'),
    }),
  },
  '/doctor/schedule': {
    get: op('Bác sĩ', 'Lịch làm việc theo tuần (kèm buổi nghỉ đã duyệt)', {
      auth: 'DOCTOR', params: [q('weekStart', 'Thứ Hai của tuần (YYYY-MM-DD), mặc định tuần này', { type: 'string', format: 'date' })],
    }),
  },
  '/doctor/leaves': {
    post: op('Bác sĩ', 'Đăng ký nghỉ (tuần sau trở đi, quy định 1 buổi/tuần)', {
      auth: 'DOCTOR',
      description: 'Tuần đó đã có buổi nghỉ thì trả 409, `code: EXTRA_LEAVE_NEEDS_CONFIRM`. Bác sĩ xác nhận thì gửi lại với `confirmExtra: true`; Admin sẽ thấy cảnh báo `overWeeklyLimit`.',
      requestBody: body(
        {
          leaveDate: { type: 'string', format: 'date' }, session: { type: 'string', enum: ['MORNING', 'AFTERNOON'] }, reason: { type: 'string', maxLength: 500 },
          note: { type: 'string', maxLength: 500, description: 'Ghi chú thêm: người trực thay, cách liên hệ' }, confirmExtra: { type: 'boolean' },
        },
        ['leaveDate', 'session', 'reason'],
      ),
      responses: { 409: err('Vượt quy định 1 buổi/tuần, cần xác nhận (code EXTRA_LEAVE_NEEDS_CONFIRM)') },
    }),
  },
  '/doctor/appointments': { get: op('Bác sĩ', 'Lịch hẹn được giao', { auth: 'DOCTOR', params: APPOINTMENT_FILTERS, data: arr(ref('Appointment')) }) },
  '/doctor/appointments/{id}': { get: op('Bác sĩ', 'Chi tiết lịch hẹn được giao', { auth: 'DOCTOR', params: [idPath()], data: ref('AppointmentDetail') }) },
  '/doctor/appointments/{id}/record': {
    put: op('Bác sĩ', 'Ghi hồ sơ khám, đánh dấu dịch vụ đã xong, hoàn thành lịch hẹn', {
      auth: 'DOCTOR',
      description: '`doneServiceIds` là `id` trong `services` của lịch hẹn (không phải mã dịch vụ). `complete: true` cần xong hết dịch vụ; khi đó khách nhận email và thông báo mời đánh giá.',
      params: [idPath()],
      requestBody: body(
        { notes: { type: 'string' }, healthStatus: { type: 'string' }, weightKg: { type: 'number' }, doneServiceIds: arr({ type: 'integer' }), complete: { type: 'boolean' } },
        ['notes'],
        { notes: 'Khỏe mạnh', healthStatus: 'Tốt', weightKg: 4.2, doneServiceIds: [124, 125], complete: true },
      ),
      data: ref('AppointmentDetail'),
    }),
  },

  // ---------- Y tá ----------
  '/staff/profile': {
    get: op('Y tá', 'Hồ sơ của tôi', { auth: 'STAFF', data: ref('AuthUser') }),
    put: op('Y tá', 'Sửa hồ sơ của tôi', {
      auth: 'STAFF',
      description: 'Không đổi được email, vai trò, trạng thái (chỉ Admin).',
      requestBody: body({ fullName: { type: 'string' }, phone: { type: 'string' }, address: { type: 'string' }, avatarUrl: { type: 'string' } }, ['fullName']),
      data: ref('AuthUser'),
    }),
  },
  '/staff/appointments': {
    get: op('Y tá', 'Tra cứu lịch hẹn của mọi khách', {
      auth: 'STAFF',
      params: [q('date', 'Ngày', { type: 'string', format: 'date' }), ...APPOINTMENT_FILTERS, q('doctorId', 'Bác sĩ', { type: 'integer' }), q('keyword', 'Tên khách, số điện thoại, tên thú cưng')],
      data: arr(ref('Appointment')),
    }),
  },
  '/staff/appointments/{id}': { get: op('Y tá', 'Chi tiết lịch hẹn', { auth: 'STAFF', params: [idPath()], data: ref('AppointmentDetail') }) },
  '/staff/appointments/{id}/check-in': { post: op('Y tá', 'Check-in khi khách đến', { auth: 'STAFF', params: [idPath()], data: ref('AppointmentDetail') }) },
  '/staff/appointments/{id}/payment-qr': { post: op('Y tá', 'Tạo QR thu tiền tại quầy', { auth: 'STAFF', params: [idPath()], data: ref('PaymentQr') }) },
  '/staff/appointments/{id}/confirm-payment': {
    post: op('Y tá', 'Xác nhận đã nhận tiền (tiền mặt, chuyển sai nội dung...)', { auth: 'STAFF', params: [idPath()], data: ref('AppointmentDetail') }),
  },
  '/staff/doctor-schedules': {
    get: op('Y tá', 'Lịch làm việc và lịch nghỉ của bác sĩ', {
      auth: 'STAFF', params: [q('weekStart', 'Thứ Hai của tuần', { type: 'string', format: 'date' }), q('doctorId', 'Bác sĩ', { type: 'integer' })],
    }),
  },
  '/staff/records': {
    get: op('Y tá', 'Tra cứu hồ sơ bệnh án', {
      auth: 'STAFF',
      params: [q('keyword', 'Tên thú cưng, tên khách'), q('doctorId', 'Bác sĩ', { type: 'integer' }), q('paymentStatus', 'Trạng thái thanh toán', { type: 'string', enum: ['UNPAID', 'PAID'] }), APPOINTMENT_FILTERS[0], APPOINTMENT_FILTERS[1]],
      data: arr(ref('MedicalRecord')),
    }),
  },
  '/staff/chats': {
    get: op('Y tá', 'Danh sách hội thoại', {
      auth: 'STAFF', params: [q('status', 'Trạng thái', { type: 'string', enum: ['BOT', 'WAITING_STAFF', 'WITH_STAFF', 'CLOSED'] })], data: arr(ref('Conversation')),
    }),
  },
  '/staff/chats/history': {
    get: op('Y tá', 'Lịch sử mọi cuộc trò chuyện (lọc, phân trang)', {
      auth: 'STAFF', params: [...CHAT_HISTORY_FILTERS, q('staffId', 'Nhân viên đã nhận hội thoại', { type: 'integer' })], data: ref('ConversationPage'),
    }),
  },
  '/staff/chats/{id}': {
    get: op('Y tá', 'Chi tiết một cuộc trò chuyện (kèm toàn bộ tin nhắn)', { auth: 'STAFF', params: [idPath()], data: ref('ConversationDetail'), responses: { 404: err('Không tìm thấy') } }),
  },
  '/staff/chats/{id}/messages': {
    get: op('Y tá', 'Toàn bộ tin nhắn của hội thoại (cả phần chat với bot)', { auth: 'STAFF', params: [idPath()], data: arr(ref('Message')) }),
    post: op('Y tá', 'Nhân viên gửi tin nhắn', { auth: 'STAFF', params: [idPath()], requestBody: body({ content: { type: 'string' } }, ['content']) }),
  },
  '/staff/chats/{id}/claim': { post: op('Y tá', 'Nhận hội thoại đang chờ', { auth: 'STAFF', params: [idPath()], responses: { 409: err('Đã có người nhận') } }) },
  '/staff/chats/{id}/close': { post: op('Y tá', 'Kết thúc hội thoại', { auth: 'STAFF', params: [idPath()] }) },
  '/staff/chats/{id}/return-bot': { post: op('Y tá', 'Trả hội thoại lại cho chatbot', { auth: 'STAFF', params: [idPath()] }) },

  // ---------- Admin ----------
  '/admin/customers': {
    get: op('Admin', 'Tài khoản khách', { auth: 'ADMIN', params: [q('keyword', 'Tên, email, số điện thoại'), q('status', 'Trạng thái', { type: 'string', enum: ['ACTIVE', 'LOCKED'] })], data: arr(ref('User')) }),
  },
  '/admin/customers/{id}': {
    get: op('Admin', 'Chi tiết khách: thông tin, số liệu, thú cưng, 20 lịch hẹn gần nhất', { auth: 'ADMIN', params: [idPath()] }),
    put: op('Admin', 'Sửa thông tin khách (email là tài khoản Google, không đổi)', {
      auth: 'ADMIN', params: [idPath()],
      requestBody: body({ fullName: { type: 'string' }, phone: { type: 'string' }, address: { type: 'string' }, avatarUrl: { type: 'string' } }, ['fullName']),
      data: ref('User'),
    }),
  },
  '/admin/customers/{id}/status': {
    put: op('Admin', 'Khóa hoặc mở khóa tài khoản khách (khóa thì hủy phiên)', {
      auth: 'ADMIN', params: [idPath()], requestBody: body({ status: { type: 'string', enum: ['ACTIVE', 'LOCKED'] } }, ['status']), data: ref('User'),
    }),
  },
  '/admin/users/lookup': {
    get: op('Admin', 'Tra cứu tài khoản theo email (để điền sẵn form, đổi vai trò)', { auth: 'ADMIN', params: [{ ...q('email', 'Email'), required: true }], data: ref('User') }),
  },
  '/admin/staff': {
    get: op('Admin', 'Tài khoản Admin, bác sĩ, y tá', { auth: 'ADMIN', params: [q('keyword', 'Tên, email'), q('status', 'Trạng thái', { type: 'string', enum: ['ACTIVE', 'LOCKED'] })], data: arr(ref('User')) }),
    post: op('Admin', 'Tạo tài khoản (email đã có thì đổi vai trò tài khoản đó)', {
      auth: 'ADMIN',
      description: 'Người đó đăng nhập bằng Google với đúng email này.',
      requestBody: body(
        { email: { type: 'string' }, fullName: { type: 'string' }, phone: { type: 'string' }, role: ref('Role'), experienceYears: { type: 'integer' }, achievements: { type: 'string' }, avatarUrl: { type: 'string' } },
        ['email', 'fullName', 'role'],
      ),
      data: ref('User'),
    }),
  },
  '/admin/staff/{id}': {
    put: op('Admin', 'Sửa tài khoản, đổi vai trò, vô hiệu hóa', {
      auth: 'ADMIN',
      description: 'Không tự đổi vai trò hay tự khóa mình; hệ thống luôn còn ít nhất một Admin hoạt động.',
      params: [idPath()],
      requestBody: body(
        { fullName: { type: 'string' }, phone: { type: 'string' }, role: ref('Role'), status: { type: 'string', enum: ['ACTIVE', 'LOCKED'] }, experienceYears: { type: 'integer' }, achievements: { type: 'string' }, avatarUrl: { type: 'string' } },
        ['fullName', 'role'],
      ),
      data: ref('User'),
    }),
  },
  '/admin/services': {
    get: op('Admin', 'Tất cả dịch vụ (kể cả ngừng cung cấp)', { auth: 'ADMIN', params: [q('keyword', 'Tên'), q('categoryId', 'Loại', { type: 'integer' })], data: arr(ref('Service')) }),
    post: op('Admin', 'Thêm dịch vụ', { auth: 'ADMIN', requestBody: { $ref: '#/components/requestBodies/ServiceBody' }, data: ref('Service') }),
  },
  '/admin/services/{id}': {
    put: op('Admin', 'Sửa dịch vụ (lịch hẹn đã đặt giữ giá cũ)', { auth: 'ADMIN', params: [idPath()], requestBody: { $ref: '#/components/requestBodies/ServiceBody' }, data: ref('Service') }),
  },
  '/admin/categories': { post: op('Admin', 'Thêm loại dịch vụ', { auth: 'ADMIN', requestBody: body({ name: { type: 'string' } }, ['name']) }) },
  '/admin/categories/{id}': {
    put: op('Admin', 'Đổi tên loại dịch vụ', { auth: 'ADMIN', params: [idPath()], requestBody: body({ name: { type: 'string' } }, ['name']), data: arr(ref('Category')) }),
  },
  '/admin/doctors/{id}/schedule': {
    put: op('Admin', 'Đặt lịch làm việc của bác sĩ', {
      auth: 'ADMIN', params: [idPath()],
      description: 'Trả 409 kèm danh sách nếu lịch hẹn sắp tới của khách nằm ngoài lịch làm mới (bỏ ngày làm hoặc rút ngắn giờ).',
      responses: { 409: err('Còn lịch hẹn của khách nằm ngoài lịch làm mới') },
      requestBody: body(
        { days: arr({ type: 'object', properties: { weekday: { type: 'integer', minimum: 1, maximum: 7, description: '1 = thứ Hai' }, startTime: { type: 'string', example: '08:00' }, endTime: { type: 'string', example: '17:00' } } }) },
        ['days'],
      ),
    }),
  },
  '/admin/leaves': {
    get: op('Admin', 'Yêu cầu nghỉ (cảnh báo: ngày nghỉ đã có lịch hẹn `hasAppointments`, vượt 1 buổi/tuần `overWeeklyLimit`, `week_count`)', {
      auth: 'ADMIN', params: [q('status', 'Trạng thái', { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'] }), q('doctorId', 'Bác sĩ', { type: 'integer' })],
    }),
  },
  '/admin/leaves/{id}': {
    put: op('Admin', 'Duyệt hoặc từ chối yêu cầu nghỉ', {
      auth: 'ADMIN', params: [idPath()],
      requestBody: body({ status: { type: 'string', enum: ['APPROVED', 'REJECTED'] }, rejectReason: { type: 'string', description: 'Bắt buộc khi từ chối' }, adminNote: { type: 'string', maxLength: 500 } }, ['status']),
    }),
  },
  '/admin/appointments': {
    get: op('Admin', 'Tất cả lịch hẹn', {
      auth: 'ADMIN', params: [...APPOINTMENT_FILTERS, q('doctorId', 'Bác sĩ', { type: 'integer' }), q('userId', 'Khách', { type: 'integer' }), q('keyword', 'Tên khách, thú cưng')], data: arr(ref('Appointment')),
    }),
  },
  '/admin/appointments/{id}/status': {
    put: op('Admin', 'Cập nhật trạng thái hoặc hủy lịch hẹn', {
      auth: 'ADMIN', params: [idPath()],
      requestBody: body({ status: { type: 'string', enum: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS', 'CANCELLED'] }, cancelReason: { type: 'string', description: 'Bắt buộc khi hủy' } }, ['status']),
      data: ref('AppointmentDetail'),
    }),
  },
  '/admin/appointments/{id}/schedule': {
    put: op('Admin', 'Đổi ngày giờ, bác sĩ của lịch hẹn chưa bắt đầu khám', {
      auth: 'ADMIN',
      description: 'Kiểm tra lại giờ làm, lịch nghỉ, lịch của bác sĩ và lịch khác của thú cưng. Khách nhận thông báo `APPOINTMENT_CHANGED` ở chuông.',
      params: [idPath()],
      requestBody: body({ date: { type: 'string', format: 'date' }, startTime: { type: 'string', example: '13:30' }, doctorId: { type: 'integer' } }, ['date', 'startTime', 'doctorId']),
      data: ref('AppointmentDetail'),
      responses: { 409: err('Bác sĩ không rảnh hoặc thú cưng đã có lịch khác') },
    }),
  },
  '/admin/appointments/{id}/record': {
    put: op('Admin', 'Sửa hồ sơ khám (ghi chú, cân nặng, tình trạng)', {
      auth: 'ADMIN', params: [idPath()],
      requestBody: body({ notes: { type: 'string' }, healthStatus: { type: 'string' }, weightKg: { type: 'number' } }, ['notes']),
      data: ref('AppointmentDetail'),
    }),
  },
  '/admin/pets': {
    get: op('Admin', 'Tra cứu thú cưng', { auth: 'ADMIN', params: [q('keyword', 'Tên thú cưng, tên chủ')], data: arr(ref('Pet')) }),
    post: op('Admin', 'Thêm thú cưng cho một khách', {
      auth: 'ADMIN',
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [PET_BODY.content['application/json'].schema, { type: 'object', required: ['ownerId'], properties: { ownerId: { type: 'integer', description: 'Mã tài khoản khách' } } }] } } } },
      data: ref('Pet'),
    }),
  },
  '/admin/pets/{id}': {
    get: op('Admin', 'Hồ sơ thú cưng, chủ và hồ sơ khám bệnh', {
      auth: 'ADMIN', params: [idPath()],
      data: { type: 'object', properties: { pet: ref('Pet'), history: arr(ref('PetVisit')), appointments: arr(ref('Appointment')) } },
    }),
    put: op('Admin', 'Sửa thú cưng (gửi ownerId để đổi chủ)', {
      auth: 'ADMIN', params: [idPath()],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [PET_BODY.content['application/json'].schema, { type: 'object', properties: { ownerId: { type: 'integer' } } }] } } } },
      data: ref('Pet'),
    }),
    delete: op('Admin', 'Xóa thú cưng (chỉ khi chưa có lịch hẹn, để giữ hồ sơ khám)', { auth: 'ADMIN', params: [idPath()], responses: { 400: err('Thú cưng đã có lịch hẹn') } }),
  },
  '/admin/contents/{key}': {
    put: op('Admin', 'Sửa nội dung trang chủ', {
      auth: 'ADMIN', params: [{ name: 'key', in: 'path', required: true, schema: { type: 'string', enum: ['intro', 'hotline'] } }],
      requestBody: body({ title: { type: 'string' }, body: { type: 'string' } }),
    }),
  },
  '/admin/reviews': {
    get: op('Admin', 'Tất cả đánh giá', {
      auth: 'ADMIN',
      params: [q('serviceId', 'Dịch vụ', { type: 'integer' }), q('rating', 'Số sao', { type: 'integer', minimum: 1, maximum: 5 }), q('status', 'Trạng thái', { type: 'string', enum: ['VISIBLE', 'HIDDEN'] }), q('replied', '1: đã phản hồi, 0: chưa phản hồi', { type: 'string', enum: ['0', '1'] }), q('keyword', 'Tên, email khách hoặc nội dung')],
      data: arr(ref('Review')),
    }),
  },
  '/admin/reviews/{id}/status': {
    put: op('Admin', 'Ẩn hoặc hiện lại đánh giá', { auth: 'ADMIN', params: [idPath()], requestBody: body({ status: { type: 'string', enum: ['VISIBLE', 'HIDDEN'] } }, ['status']), data: ref('Review') }),
  },
  '/admin/reviews/{id}/reply': {
    put: op('Admin', 'Phản hồi công khai dưới đánh giá (gửi rỗng để xóa phản hồi)', {
      auth: 'ADMIN', params: [idPath()], requestBody: body({ reply: { type: 'string', maxLength: 1000 } }), data: ref('Review'),
    }),
  },
  '/admin/posts': {
    get: op('Admin', 'Tất cả bài viết (kể cả nháp, hẹn giờ, hết hạn)', { auth: 'ADMIN', data: arr(ref('Post')) }),
    post: op('Admin', 'Đăng bài viết', { auth: 'ADMIN', requestBody: POST_BODY, data: ref('Post') }),
  },
  '/admin/posts/{id}': {
    put: op('Admin', 'Sửa bài viết', { auth: 'ADMIN', params: [idPath()], requestBody: POST_BODY, data: ref('Post') }),
    delete: op('Admin', 'Xóa bài viết', { auth: 'ADMIN', params: [idPath()] }),
  },

  // ---------- Webhook thanh toán ----------
  '/payments/sepay-webhook': {
    post: op('Webhook thanh toán', 'SePay báo có tiền vào', {
      description: 'Do SePay gọi, frontend không dùng. Header `Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>`. Nội dung chuyển khoản chứa `TC<mã lịch hẹn>` và đúng số tiền thì đánh dấu đã thanh toán.',
      requestBody: body({ id: { type: 'integer' }, transferType: { type: 'string', example: 'in' }, transferAmount: { type: 'integer' }, content: { type: 'string' }, referenceCode: { type: 'string' } }),
      responses: { 401: err('Sai API key') },
    }),
  },
  '/payments/webhook': { post: op('Webhook thanh toán', 'payOS báo có tiền vào (kiểm tra chữ ký)', { description: 'Do payOS gọi, frontend không dùng.' }) },
};

const datetime = { type: 'string', example: '2026-10-13 10:30:00' };
const schemas = {
  Envelope: { type: 'object', properties: { status: { type: 'boolean', example: true }, message: { type: 'string', example: 'OK' }, data: {} } },
  Error: {
    type: 'object',
    properties: {
      status: { type: 'boolean', example: false }, message: { type: 'string', example: 'Vui lòng đăng nhập' },
      code: { type: 'string', description: 'Mã lỗi riêng, chỉ có ở một số lỗi (ví dụ EXTRA_LEAVE_NEEDS_CONFIRM)' },
    },
  },
  Role: { type: 'string', enum: ['CUSTOMER', 'DOCTOR', 'NURSE', 'ADMIN'] },
  AppointmentStatus: { type: 'string', enum: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
  AuthUser: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, email: { type: 'string' }, fullName: { type: 'string' }, avatarUrl: { type: 'string', nullable: true },
      phone: { type: 'string', nullable: true }, address: { type: 'string', nullable: true }, role: ref('Role'), status: { type: 'string', enum: ['ACTIVE', 'LOCKED'] },
      experienceYears: { type: 'integer', nullable: true, description: 'Bác sĩ' }, achievements: { type: 'string', nullable: true, description: 'Bác sĩ' },
    },
  },
  User: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, email: { type: 'string' }, full_name: { type: 'string' }, avatar_url: { type: 'string' }, phone: { type: 'string' },
      address: { type: 'string' }, role: ref('Role'), status: { type: 'string' }, google_id: { type: 'string', nullable: true, description: 'Có giá trị khi đã đăng nhập Google ít nhất một lần' },
      experience_years: { type: 'integer', nullable: true }, achievements: { type: 'string', nullable: true }, created_at: datetime,
      pet_count: { type: 'integer' }, appointment_count: { type: 'integer' }, last_visit: { ...datetime, nullable: true },
      total_paid: { type: 'string', example: '2800000', description: 'Tổng tiền đã thanh toán (khách)' }, review_count: { type: 'integer' },
      doctor_completed_count: { type: 'integer' }, doctor_upcoming_count: { type: 'integer' }, doctor_rating: { type: 'string', nullable: true },
    },
  },
  Doctor: { type: 'object', properties: { id: { type: 'integer' }, full_name: { type: 'string' }, avatar_url: { type: 'string' }, experience_years: { type: 'integer' }, achievements: { type: 'string' } } },
  Category: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } },
  Service: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, category_id: { type: 'integer' }, category_name: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' },
      process_steps: { type: 'string', nullable: true, description: 'Quy trình thực hiện, mỗi bước một dòng' },
      preparation_notes: { type: 'string', nullable: true, description: 'Lưu ý trước khi đến (nhịn ăn, mang sổ tiêm, sẽ cân, lấy máu...), mỗi ý một dòng' },
      aftercare_notes: { type: 'string', nullable: true, description: 'Chăm sóc tại nhà sau khi làm dịch vụ, mỗi ý một dòng' },
      target_species: { type: 'string', enum: ['ALL', 'Chó', 'Mèo'], description: 'Loài áp dụng' },
      price: { type: 'integer', example: 150000 }, duration_minutes: { type: 'integer', example: 30 }, image_url: { type: 'string' },
      is_featured: { type: 'integer', enum: [0, 1] }, status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
      rating_avg: { type: 'string', nullable: true, example: '4.4', description: 'Điểm trung bình (chuỗi số thập phân)' }, rating_count: { type: 'integer', example: 20 },
      gallery: { type: 'array', items: { type: 'string' }, description: 'Ảnh phụ (chỉ có ở chi tiết dịch vụ và danh sách của Admin)' },
      images: { type: 'array', items: { type: 'string' }, description: 'Chi tiết dịch vụ: ảnh chính đứng đầu, sau đó là ảnh phụ (thường 3–4 ảnh)' },
    },
  },
  Pet: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, owner_id: { type: 'integer' }, name: { type: 'string' }, species: { type: 'string' }, gender: { type: 'string', enum: ['MALE', 'FEMALE'] },
      breed: { type: 'string' }, birth_date: { type: 'string' }, weight_kg: { type: 'string' }, identifying_marks: { type: 'string' }, is_neutered: { type: 'integer' },
      avatar_url: { type: 'string' }, note: { type: 'string' },
    },
  },
  Appointment: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, user_id: { type: 'integer' }, pet_id: { type: 'integer' }, doctor_id: { type: 'integer' }, start_at: datetime, end_at: datetime,
      total_duration: { type: 'integer' }, total_amount: { type: 'integer' }, status: ref('AppointmentStatus'),
      payment_method: { type: 'string', enum: ['ONLINE', 'COUNTER'] }, payment_status: { type: 'string', enum: ['UNPAID', 'PAID'] },
      source: { type: 'string', enum: ['WEB', 'CHAT'], description: 'Đặt từ form web hay chatbot' },
      cancel_reason: { type: 'string', nullable: true }, note: { type: 'string', nullable: true }, pet_name: { type: 'string' }, pet_species: { type: 'string' },
      doctor_name: { type: 'string' }, customer_name: { type: 'string' }, customer_email: { type: 'string' }, customer_phone: { type: 'string' },
      review_count: { type: 'integer', description: 'Số dịch vụ đã được khách đánh giá' },
    },
  },
  AppointmentDetail: {
    allOf: [
      ref('Appointment'),
      {
        type: 'object',
        properties: {
          services: arr({ type: 'object', properties: { id: { type: 'integer' }, service_id: { type: 'integer' }, service_name: { type: 'string' }, price: { type: 'integer' }, duration_minutes: { type: 'integer' }, is_done: { type: 'integer' }, done_at: { type: 'string', nullable: true } } }),
          record: { allOf: [ref('MedicalRecord')], nullable: true },
          reviews: { ...arr(ref('Review')), description: 'Chỉ có ở API của khách' },
        },
      },
    ],
  },
  PetVisit: {
    allOf: [
      ref('Appointment'),
      {
        type: 'object',
        properties: {
          services: arr({ type: 'object', properties: { id: { type: 'integer' }, service_id: { type: 'integer' }, service_name: { type: 'string' }, price: { type: 'integer' }, is_done: { type: 'integer' } } }),
          record: { allOf: [ref('MedicalRecord')], nullable: true, description: 'Ghi chú của bác sĩ; null nếu chưa khám' },
        },
      },
    ],
  },
  MedicalRecord: {
    type: 'object',
    properties: { id: { type: 'integer' }, appointment_id: { type: 'integer' }, pet_id: { type: 'integer' }, doctor_id: { type: 'integer' }, notes: { type: 'string' }, health_status: { type: 'string' }, weight_kg: { type: 'string' }, created_at: datetime },
  },
  PaymentQr: {
    type: 'object',
    properties: {
      orderCode: { type: 'integer' }, amount: { type: 'integer' },
      qrImageUrl: { type: 'string', description: 'SePay: ảnh mã QR, hiện bằng <img>' },
      bank: { type: 'object', description: 'SePay: thông tin để khách tự chuyển khoản', properties: { name: { type: 'string' }, accountNumber: { type: 'string' }, accountName: { type: 'string' }, content: { type: 'string', example: 'TC129' } } },
      qrCode: { type: 'string', description: 'payOS: chuỗi VietQR, tự vẽ thành mã QR' }, checkoutUrl: { type: 'string', description: 'payOS: trang thanh toán' },
    },
  },
  ReviewSummary: {
    type: 'object',
    properties: {
      average: { type: 'number', nullable: true, example: 4.4 }, count: { type: 'integer' }, distribution: { type: 'object', example: { 1: 0, 2: 1, 3: 2, 4: 6, 5: 11 } },
      withComment: { type: 'integer', description: 'Số đánh giá có nhận xét' },
      satisfiedPercent: { type: 'integer', nullable: true, example: 85, description: 'Tỉ lệ đánh giá 4–5 sao (%)' },
    },
  },
  PublicReview: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, service_id: { type: 'integer' }, service_name: { type: 'string' },
      customer_name: { type: 'string', description: 'Công khai: tên rút gọn (Nguyễn T. Hoa)' }, customer_avatar: { type: 'string' },
      pet_name: { type: 'string' }, pet_species: { type: 'string' }, doctor_name: { type: 'string', description: 'Bác sĩ thực hiện lịch hẹn' },
      rating: { type: 'integer', minimum: 1, maximum: 5 }, comment: { type: 'string', nullable: true },
      reply: { type: 'string', nullable: true, description: 'Phản hồi của phòng khám' }, replied_at: { ...datetime, nullable: true },
      created_at: datetime, updated_at: datetime,
    },
  },
  Review: {
    allOf: [ref('PublicReview'), { type: 'object', properties: { appointment_id: { type: 'integer' }, user_id: { type: 'integer' }, customer_email: { type: 'string' }, status: { type: 'string', enum: ['VISIBLE', 'HIDDEN'] }, replied_by: { type: 'integer', nullable: true }, replied_by_name: { type: 'string', nullable: true } } }],
  },
  Post: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, title: { type: 'string' }, summary: { type: 'string', nullable: true }, content: { type: 'string' }, image_url: { type: 'string', nullable: true },
      is_pinned: { type: 'integer', enum: [0, 1] }, status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] }, publish_at: datetime, expire_at: { ...datetime, nullable: true },
      author_name: { type: 'string' }, created_at: datetime, updated_at: datetime,
    },
  },
  Notification: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, type: { type: 'string', example: 'REVIEW_REQUEST' }, title: { type: 'string' }, body: { type: 'string' },
      link: { type: 'string', example: '/lich-hen/97#danh-gia', description: 'Đường dẫn của frontend hiện tại; frontend khác dùng appointment_id' },
      appointment_id: { type: 'integer', nullable: true }, is_read: { type: 'integer', enum: [0, 1] }, created_at: datetime,
    },
  },
  Conversation: {
    type: 'object',
    properties: {
      id: { type: 'integer' }, user_id: { type: 'integer', nullable: true }, status: { type: 'string', enum: ['BOT', 'WAITING_STAFF', 'WITH_STAFF', 'CLOSED'] },
      handover_reason: { type: 'string', nullable: true }, staff_id: { type: 'integer', nullable: true }, guest_name: { type: 'string', nullable: true },
      booking_draft: { type: 'object', nullable: true, description: 'Lịch đang đặt dở qua chatbot: step, serviceIds, petId, date, startTime, doctorId, paymentMethod, appointmentId' },
    },
  },
  Message: {
    type: 'object',
    properties: { id: { type: 'integer' }, conversation_id: { type: 'integer' }, sender_type: { type: 'string', enum: ['USER', 'BOT', 'STAFF', 'SYSTEM'] }, content: { type: 'string' },
      meta: { type: 'object', nullable: true, description: 'Dữ liệu kèm theo. meta.type: loại thẻ đặt lịch cần vẽ (xem API /chat/conversations/{id}/actions)' }, created_at: datetime },
  },
  ConversationHistoryItem: {
    allOf: [
      ref('Conversation'),
      {
        type: 'object',
        properties: {
          customer_name: { type: 'string', nullable: true }, customer_email: { type: 'string', nullable: true }, customer_phone: { type: 'string', nullable: true },
          guest_phone: { type: 'string', nullable: true }, assigned_staff_id: { type: 'integer', nullable: true }, staff_name: { type: 'string', nullable: true },
          message_count: { type: 'integer' }, last_message: { type: 'string', nullable: true }, last_message_at: { ...datetime, nullable: true },
          created_at: datetime, updated_at: datetime, closed_at: { ...datetime, nullable: true },
        },
      },
    ],
  },
  ConversationPage: {
    type: 'object',
    properties: {
      items: arr(ref('ConversationHistoryItem')), page: { type: 'integer' }, pageSize: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' },
    },
  },
  ConversationDetail: {
    type: 'object',
    properties: { conversation: ref('ConversationHistoryItem'), messages: arr(ref('Message')) },
  },
};

export function buildOpenApi() {
  return {
    openapi: '3.0.3',
    info: { title: 'Thú Cưng API', version: '1.0.0', description: DESCRIPTION },
    servers: [{ url: '/api', description: 'Server đang mở trang này' }],
    tags: ['Đăng nhập', 'Công khai', 'Đặt lịch', 'Chat', 'Tải ảnh', 'Khách', 'Bác sĩ', 'Y tá', 'Admin', 'Webhook thanh toán'].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Token từ data.token của POST /auth/google. Dán token, không cần chữ Bearer.' },
      },
      schemas,
      requestBodies: {
        ServiceBody: body(
          {
            name: { type: 'string' }, categoryId: { type: 'integer' }, description: { type: 'string' },
            processSteps: { type: 'string', description: 'Mỗi bước một dòng' }, preparationNotes: { type: 'string', description: 'Mỗi ý một dòng' },
            aftercareNotes: { type: 'string', description: 'Mỗi ý một dòng' }, targetSpecies: { type: 'string', enum: ['ALL', 'Chó', 'Mèo'] },
            price: { type: 'integer' }, durationMinutes: { type: 'integer', maximum: 480 },
            imageUrl: { type: 'string' }, isFeatured: { type: 'boolean' }, status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
            gallery: { type: 'array', items: { type: 'string' }, maxItems: 8, description: 'Ảnh phụ theo thứ tự hiển thị; gửi thì thay toàn bộ, không gửi thì giữ nguyên' },
          },
          ['name', 'categoryId', 'price', 'durationMinutes'],
        ),
      },
    },
  };
}
