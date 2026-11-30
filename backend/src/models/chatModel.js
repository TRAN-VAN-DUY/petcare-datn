import { query, queryOne } from '../config/db.js';

const CONV_SELECT = `SELECT c.id, c.user_id, c.guest_key, c.guest_name, c.guest_phone, c.status, c.assigned_staff_id,
  s.full_name AS staff_name, c.handover_reason, c.bot_fail_count, c.booking_draft, c.waiting_since, c.created_at, c.updated_at, c.closed_at,
  u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
  FROM conversations c LEFT JOIN users u ON u.id = c.user_id LEFT JOIN users s ON s.id = c.assigned_staff_id`;

export const ChatModel = {
  findConversation: (id) => queryOne(`${CONV_SELECT} WHERE c.id = ?`, [id]),

  findOpenForUser: (userId) =>
    queryOne(`${CONV_SELECT} WHERE c.user_id = ? AND c.status <> 'CLOSED' ORDER BY c.id DESC LIMIT 1`, [userId]),

  findOpenForGuest: (guestKey) =>
    queryOne(`${CONV_SELECT} WHERE c.guest_key = ? AND c.user_id IS NULL AND c.status <> 'CLOSED' ORDER BY c.id DESC LIMIT 1`, [
      guestKey,
    ]),

  async createConversation({ userId, guestKey }) {
    const r = await query('INSERT INTO conversations (user_id, guest_key) VALUES (?, ?)', [userId || null, userId ? null : guestKey]);
    return ChatModel.findConversation(r.insertId);
  },

  update: (id, fields) => {
    const keys = Object.keys(fields);
    return query(`UPDATE conversations SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => fields[k]), id]);
  },

  // Bản nháp đặt lịch qua chatbot (null: không có lịch nào đang đặt dở).
  setBookingDraft: (id, draft) =>
    query('UPDATE conversations SET booking_draft = ? WHERE id = ?', [draft ? JSON.stringify(draft) : null, id]),

  // Nhận hội thoại: chỉ một nhân viên nhận được (cập nhật có điều kiện).
  claim: (id, staffId) =>
    query(
      "UPDATE conversations SET status = 'WITH_STAFF', assigned_staff_id = ? WHERE id = ? AND status = 'WAITING_STAFF'",
      [staffId, id],
    ).then((r) => r.affectedRows === 1),

  listForStaff: ({ status }) =>
    query(
      `${CONV_SELECT.replace(
        'FROM conversations c',
        `, (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message
         FROM conversations c`,
      )} WHERE c.status ${status ? '= ?' : "<> 'BOT'"} ORDER BY c.updated_at DESC LIMIT 100`,
      status ? [status] : [],
    ),

  // Lịch sử hội thoại có lọc và phân trang. userId: chỉ lấy hội thoại của một khách.
  // Trả { items, total }; mỗi dòng kèm số tin nhắn, tin nhắn cuối và thời điểm tin nhắn cuối.
  async listHistory({ userId, status, staffId, keyword, from, to, limit = 20, offset = 0 }) {
    const where = [];
    const params = [];
    const add = (sql, ...v) => {
      where.push(sql);
      params.push(...v);
    };
    if (userId) add('c.user_id = ?', userId);
    if (status) add('c.status = ?', status);
    if (staffId) add('c.assigned_staff_id = ?', staffId);
    if (from) add('c.created_at >= ?', `${from} 00:00:00`);
    if (to) add('c.created_at <= ?', `${to} 23:59:59`);
    if (keyword) {
      const k = `%${keyword}%`;
      add(
        `(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR c.guest_name LIKE ? OR c.guest_phone LIKE ?
          OR EXISTS (SELECT 1 FROM messages mk WHERE mk.conversation_id = c.id AND mk.content LIKE ?))`,
        k, k, k, k, k, k,
      );
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const fromSql = 'FROM conversations c LEFT JOIN users u ON u.id = c.user_id LEFT JOIN users s ON s.id = c.assigned_staff_id';
    const items = await query(
      `${CONV_SELECT.replace(
        'FROM conversations c',
        `, (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
           (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
           (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message_at
         FROM conversations c`,
      )} ${whereSql} ORDER BY c.updated_at DESC, c.id DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)],
    );
    const { total } = await queryOne(`SELECT COUNT(*) AS total ${fromSql} ${whereSql}`, params);
    return { items, total: Number(total) };
  },

  async addMessage({ conversationId, senderType, senderId, content, meta }) {
    const r = await query('INSERT INTO messages (conversation_id, sender_type, sender_id, content, meta) VALUES (?, ?, ?, ?, ?)', [
      conversationId,
      senderType,
      senderId || null,
      content,
      meta ? JSON.stringify(meta) : null,
    ]);
    await query('UPDATE conversations SET updated_at = NOW() WHERE id = ?', [conversationId]);
    return queryOne('SELECT * FROM messages WHERE id = ?', [r.insertId]);
  },

  // Lịch sử chat của một người (tài khoản hoặc mã khách vãng lai), mới nhất trước. Bỏ các cuộc chưa có tin nào.
  // title: câu đầu tiên khách gõ (làm tiêu đề), last_message: tin cuối cùng (xem nhanh).
  listForOwner: ({ userId, guestKey }) =>
    query(
      `SELECT c.id, c.status, c.created_at, c.updated_at, c.closed_at,
         (SELECT content FROM messages m WHERE m.conversation_id = c.id AND m.sender_type = 'USER' ORDER BY m.id LIMIT 1) AS title,
         (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
         (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count
       FROM conversations c
       WHERE ${userId ? 'c.user_id = ?' : 'c.guest_key = ? AND c.user_id IS NULL'}
       HAVING message_count > 0
       ORDER BY c.updated_at DESC, c.id DESC LIMIT 50`,
      [userId || guestKey],
    ),

  // Tin nhắn mới hơn afterId (câu trả lời vừa tạo sau tin của khách)
  messagesAfter: (conversationId, afterId) =>
    query('SELECT * FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id LIMIT 50', [conversationId, afterId]),

  messages: (conversationId, limit = 200) =>
    query('SELECT * FROM (SELECT * FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT ?) t ORDER BY id', [
      conversationId,
      limit,
    ]),
};
