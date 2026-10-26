import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import {
  Badge, Box, Button, Chip, CircularProgress, Fab, IconButton, Paper, TextField, Tooltip, Typography,
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import { api } from '../api/client.js';
import { getSocket } from '../socket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotify } from '../context/NotifyContext.jsx';
import { CHAT_STATUS } from '../utils/format.js';
import StatusChip from './StatusChip.jsx';

const SUGGESTIONS = ['Phòng khám có những dịch vụ gì?', 'Giá tiêm phòng dại bao nhiêu?', 'Giờ làm việc của phòng khám?', 'Lịch hẹn sắp tới của tôi'];

const mergeMessage = (list, msg) => (list.some((m) => m.id === msg.id) ? list : [...list, msg]);

function Bubble({ m, onLogin }) {
  const mine = m.sender_type === 'USER';
  if (m.sender_type === 'SYSTEM') {
    return <Typography className="my-2 px-4 text-center !text-xs text-gray-500">{m.content}</Typography>;
  }
  return (
    <Box className={`my-1 flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <Box className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line ${mine ? 'bg-teal-700 text-white' : 'bg-gray-100 text-gray-900'}`}>
        {m.sender_type === 'STAFF' && <div className="mb-1 text-xs font-semibold text-teal-700">{m.meta?.staffName || 'Nhân viên'}</div>}
        {m.content}
        {m.meta?.serviceIds?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {m.meta.serviceIds.map((id) => (
              <Chip key={id} size="small" clickable component={RouterLink} to={`/dich-vu/${id}`} label={`Xem dịch vụ #${id}`} />
            ))}
          </div>
        )}
        {m.meta?.requireLogin && (
          <Button size="small" className="!mt-2" variant="outlined" onClick={onLogin}>
            Đăng nhập
          </Button>
        )}
      </Box>
    </Box>
  );
}

export default function ChatWidget() {
  const { user } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get('chat') === '1');
  const [conv, setConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const [guestForm, setGuestForm] = useState(null); // { name, phone } khi khách vãng lai cần nhập thông tin
  const listRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;

  const start = useCallback(async () => {
    try {
      const d = await api.post('/chat/conversations');
      setConv(d.conversation);
      setMessages(d.messages);
    } catch (e) {
      notify(e.message, 'error');
    }
  }, [notify]);

  // Mở hội thoại khi bật khung chat hoặc khi đổi tài khoản
  useEffect(() => {
    if (open) start();
  }, [open, user?.id, start]);

  // Nhận tin nhắn thời gian thực
  useEffect(() => {
    if (!conv) return undefined;
    const socket = getSocket();
    const join = () => socket.emit('conversation:join', conv.id);
    join();
    socket.on('connect', join);
    const onMessage = (msg) => {
      if (msg.conversation_id !== conv.id) return;
      setMessages((list) => mergeMessage(list, msg));
      if (!openRef.current) setUnread((n) => n + 1);
    };
    const onConversation = (c) => c.id === conv.id && setConv(c);
    socket.on('chat:message', onMessage);
    socket.on('chat:conversation', onConversation);
    return () => {
      socket.off('connect', join);
      socket.off('chat:message', onMessage);
      socket.off('chat:conversation', onConversation);
      socket.emit('conversation:leave', conv.id);
    };
  }, [conv?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  // Khách vãng lai bị chuyển sang nhân viên tự động mà chưa để lại thông tin: hỏi tên và số điện thoại.
  const needGuestInfo = !user && conv && conv.status !== 'BOT' && conv.status !== 'CLOSED' && !conv.guest_name;

  const send = async (content) => {
    const value = (content ?? text).trim();
    if (!value || !conv) return;
    setText('');
    setSending(true);
    try {
      const msg = await api.post(`/chat/conversations/${conv.id}/messages`, { content: value });
      setMessages((list) => mergeMessage(list, msg));
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const requestStaff = async (info) => {
    if (!user && !conv.guest_name && !info) {
      setGuestForm({ name: '', phone: '' });
      return;
    }
    try {
      const c = await api.post(`/chat/conversations/${conv.id}/request-staff`, info ? { guestName: info.name, guestPhone: info.phone } : {});
      setConv(c);
      setGuestForm(null);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const closeConversation = async () => {
    await api.post(`/chat/conversations/${conv.id}/close`).catch(() => {});
    setConv(null);
    setMessages([]);
    start();
  };

  if (!open) {
    return (
      <Tooltip title="Chat tư vấn">
        <Fab color="primary" className="!fixed bottom-6 right-6" onClick={() => { setOpen(true); setUnread(0); }}>
          <Badge color="error" badgeContent={unread}>
            <ChatIcon />
          </Badge>
        </Fab>
      </Tooltip>
    );
  }

  const showForm = guestForm || (needGuestInfo ? { name: '', phone: '' } : null);

  return (
    <Paper elevation={8} className="!fixed bottom-4 right-4 z-[1300] flex h-[560px] max-h-[85vh] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden">
      <Box className="flex items-center gap-2 bg-teal-700 px-3 py-2 text-white">
        <SupportAgentIcon />
        <div className="flex-1">
          <div className="font-semibold">Tư vấn Thú Cưng</div>
          <div className="text-xs opacity-80">{conv?.status === 'WITH_STAFF' ? `Nhân viên ${conv.staff_name || ''}` : 'Trợ lý AI · có nhân viên hỗ trợ'}</div>
        </div>
        {conv && <StatusChip map={CHAT_STATUS} value={conv.status} />}
        <IconButton size="small" sx={{ color: 'white' }} onClick={() => setOpen(false)}>
          <CloseIcon />
        </IconButton>
      </Box>

      <Box ref={listRef} className="flex-1 overflow-y-auto px-3 py-2">
        {!conv && <Box className="flex justify-center py-10"><CircularProgress size={28} /></Box>}
        {conv && messages.length === 0 && (
          <Box className="py-4">
            <Typography variant="body2" className="mb-3 text-gray-600">
              Xin chào! Mình là trợ lý ảo của phòng khám. Bạn có thể hỏi về dịch vụ, giá, giờ làm việc…
            </Typography>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <Chip key={s} label={s} clickable variant="outlined" onClick={() => send(s)} />
              ))}
            </div>
          </Box>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} m={m} onLogin={() => navigate('/dang-nhap')} />
        ))}
        {sending && conv?.status === 'BOT' && <Typography className="px-2 !text-xs text-gray-500">Trợ lý đang trả lời…</Typography>}
      </Box>

      {showForm && (
        <GuestInfoForm initial={showForm} onSubmit={(info) => requestStaff(info)} onCancel={guestForm ? () => setGuestForm(null) : undefined} />
      )}

      <Box className="border-t border-gray-200 p-2">
        {conv?.status === 'BOT' && (
          <Button size="small" startIcon={<SupportAgentIcon />} onClick={() => requestStaff()} className="!mb-1">
            Gặp nhân viên tư vấn
          </Button>
        )}
        {conv && conv.status !== 'BOT' && (
          <Button size="small" color="inherit" onClick={closeConversation} className="!mb-1">
            Kết thúc hội thoại
          </Button>
        )}
        <Box className="flex gap-1">
          <TextField
            size="small"
            fullWidth
            placeholder="Nhập câu hỏi…"
            value={text}
            disabled={!conv || sending}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
          />
          <IconButton color="primary" disabled={!text.trim() || sending} onClick={() => send()}>
            <SendIcon />
          </IconButton>
        </Box>
      </Box>
    </Paper>
  );
}

function GuestInfoForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial);
  return (
    <Box className="border-t border-amber-200 bg-amber-50 p-3">
      <Typography variant="body2" className="mb-2">
        Để nhân viên liên hệ lại, vui lòng để lại họ tên và số điện thoại:
      </Typography>
      <Box className="flex flex-col gap-2">
        <TextField size="small" label="Họ tên" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <TextField size="small" label="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Box className="flex justify-end gap-1">
          {onCancel && <Button size="small" onClick={onCancel}>Hủy</Button>}
          <Button size="small" variant="contained" onClick={() => onSubmit(form)}>
            Gửi
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
