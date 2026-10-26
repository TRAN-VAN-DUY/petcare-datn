import { useEffect, useRef, useState } from 'react';
import { Badge, Box, Button, Chip, IconButton, List, ListItemButton, ListItemText, Paper, Tab, Tabs, TextField, Typography } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { api } from '../../api/client.js';
import { getSocket } from '../../socket.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotify } from '../../context/NotifyContext.jsx';
import { CHAT_STATUS, dateTime } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import StatusChip from '../../components/StatusChip.jsx';

const TABS = [
  { value: 'WAITING_STAFF', label: 'Chờ nhân viên' },
  { value: 'WITH_STAFF', label: 'Đang tư vấn' },
  { value: 'CLOSED', label: 'Đã đóng' },
];

const customerName = (c) => c.customer_name || c.guest_name || 'Khách vãng lai';
const SENDER = { USER: 'Khách', BOT: 'Chatbot', STAFF: 'Nhân viên', SYSTEM: 'Hệ thống' };

export default function StaffChat() {
  const { user } = useAuth();
  const notify = useNotify();
  const [tab, setTab] = useState('WAITING_STAFF');
  const [list, setList] = useState([]);
  const [current, setCurrent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [waitingCount, setWaitingCount] = useState(0);
  const currentRef = useRef(null);
  currentRef.current = current;
  const listRef = useRef(null);

  const loadList = () => api.get('/staff/chats', { status: tab }).then(setList).catch(() => {});
  const loadWaiting = () => api.get('/staff/chats', { status: 'WAITING_STAFF' }).then((l) => setWaitingCount(l.length)).catch(() => {});

  useEffect(() => {
    loadList();
    loadWaiting();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nhận hội thoại mới và tin nhắn theo thời gian thực
  useEffect(() => {
    const socket = getSocket();
    const onConversation = (c) => {
      if (c.status === 'WAITING_STAFF') notify(`Có hội thoại mới cần nhân viên: ${customerName(c)}`, 'info');
      if (currentRef.current?.id === c.id) setCurrent(c);
      loadList();
      loadWaiting();
    };
    const onMessage = (m) => {
      if (currentRef.current?.id === m.conversation_id) setMessages((l) => (l.some((x) => x.id === m.id) ? l : [...l, m]));
    };
    socket.on('chat:conversation', onConversation);
    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:conversation', onConversation);
      socket.off('chat:message', onMessage);
    };
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  const open = async (c) => {
    setCurrent(c);
    setMessages(await api.get(`/staff/chats/${c.id}/messages`));
  };

  const act = async (path, msg) => {
    try {
      setCurrent(await api.post(`/staff/chats/${current.id}/${path}`));
      notify(msg);
      loadList();
      loadWaiting();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const send = async () => {
    if (!text.trim()) return;
    try {
      const m = await api.post(`/staff/chats/${current.id}/messages`, { content: text });
      setMessages((l) => (l.some((x) => x.id === m.id) ? l : [...l, m]));
      setText('');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const mine = current?.status === 'WITH_STAFF' && current.assigned_staff_id === user.id;

  return (
    <div>
      <PageHeader title="Tư vấn chat" subtitle="Hội thoại chatbot chuyển sang nhân viên" />
      <Box className="grid gap-4 md:grid-cols-[320px_1fr]">
        <Paper className="overflow-hidden">
          <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="fullWidth">
            {TABS.map((t) => (
              <Tab key={t.value} value={t.value} label={t.value === 'WAITING_STAFF' ? <Badge color="error" badgeContent={waitingCount}>{t.label}</Badge> : t.label} sx={{ minWidth: 0, px: 1 }} />
            ))}
          </Tabs>
          <List dense className="max-h-[560px] overflow-y-auto">
            {list.length === 0 && <Typography className="p-4 text-center" color="text.secondary">Không có hội thoại.</Typography>}
            {list.map((c) => (
              <ListItemButton key={c.id} selected={current?.id === c.id} onClick={() => open(c)}>
                <ListItemText
                  primary={<span className="font-semibold">{customerName(c)}</span>}
                  secondary={<><span className="block text-xs">{c.handover_reason}</span><span className="block truncate">{c.last_message}</span></>}
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>

        <Paper className="flex h-[620px] flex-col">
          {!current ? (
            <Box className="m-auto text-gray-500">Chọn một hội thoại để xem</Box>
          ) : (
            <>
              <Box className="flex flex-wrap items-center gap-2 border-b border-gray-200 p-3">
                <div className="flex-1">
                  <Typography fontWeight={700}>{customerName(current)}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {current.customer_email || ''} {current.customer_phone || current.guest_phone || ''} · Lý do: {current.handover_reason || '—'}
                  </Typography>
                </div>
                <StatusChip map={CHAT_STATUS} value={current.status} />
                {current.status === 'WAITING_STAFF' && <Button variant="contained" onClick={() => act('claim', 'Đã nhận hội thoại')}>Nhận hội thoại</Button>}
                {mine && <Button onClick={() => act('return-bot', 'Đã trả lại cho chatbot')}>Trả lại cho chatbot</Button>}
                {mine && <Button color="error" onClick={() => act('close', 'Đã kết thúc hội thoại')}>Kết thúc</Button>}
              </Box>
              <Box ref={listRef} className="flex-1 overflow-y-auto p-3">
                {messages.map((m) => (
                  <Box key={m.id} className={`my-1 flex ${m.sender_type === 'STAFF' ? 'justify-end' : 'justify-start'}`}>
                    {m.sender_type === 'SYSTEM' ? (
                      <Chip size="small" label={m.content} className="mx-auto" />
                    ) : (
                      <Box className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line ${m.sender_type === 'STAFF' ? 'bg-teal-700 text-white' : m.sender_type === 'BOT' ? 'bg-indigo-50' : 'bg-gray-100'}`}>
                        <div className="mb-1 text-xs opacity-70">{SENDER[m.sender_type]} · {dateTime(m.created_at)}</div>
                        {m.content}
                      </Box>
                    )}
                  </Box>
                ))}
              </Box>
              <Box className="flex gap-1 border-t border-gray-200 p-2">
                <TextField size="small" fullWidth disabled={!mine} placeholder={mine ? 'Nhập tin nhắn…' : 'Nhận hội thoại để trả lời'} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())} />
                <IconButton color="primary" disabled={!mine || !text.trim()} onClick={send}><SendIcon /></IconButton>
              </Box>
            </>
          )}
        </Paper>
      </Box>
    </div>
  );
}
