import { useRef, useState } from 'react';
import { Avatar, Box, Button, CircularProgress, IconButton, TextField, Tooltip } from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteIcon from '@mui/icons-material/Delete';
import { uploadImage } from '../api/client.js';
import { useNotify } from '../context/NotifyContext.jsx';

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp';

// Chọn ảnh từ máy hoặc kéo thả ảnh vào (JPG/PNG/WebP, tối đa 2 MB), hoặc dán link. value/onChange là URL ảnh.
// variant="avatar": ảnh tròn (người, thú cưng); variant="cover": ảnh chữ nhật (dịch vụ).
export default function ImageUpload({ value, onChange, folder, label = 'Ảnh', variant = 'avatar', fallback }) {
  const notify = useNotify();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [dragging, setDragging] = useState(false);

  const upload = async (file) => {
    if (!file || busy) return;
    if (!ACCEPT.split(',').includes(file.type)) return notify('Chỉ chấp nhận ảnh JPG, PNG hoặc WebP', 'error');
    if (file.size > MAX_BYTES) return notify('Ảnh vượt quá 2 MB', 'error');
    setBusy(true);
    try {
      const { url } = await uploadImage(file, folder);
      onChange(url);
      notify('Đã tải ảnh lên');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // cho phép chọn lại cùng một file
    upload(file);
  };

  // Kéo thả: chỉ phản ứng khi kéo file (không phải kéo chữ, link trong trang).
  const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
  const dragProps = {
    onDragEnter: (e) => { if (hasFiles(e)) { e.preventDefault(); setDragging(true); } },
    onDragOver: (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); },
    onDrop: (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(false);
      upload(e.dataTransfer.files[0]);
    },
  };

  const preview =
    variant === 'cover' ? (
      <Box className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 text-xs text-gray-400">
        {value ? <img src={value} alt={label} className="h-full w-full object-cover" /> : 'Kéo ảnh vào đây'}
      </Box>
    ) : (
      <Avatar src={value || undefined} sx={{ width: 72, height: 72 }}>
        {fallback}
      </Avatar>
    );

  return (
    <Box className="flex flex-col gap-2">
      <Box
        {...dragProps}
        className={`flex items-center gap-3 rounded-lg border-2 border-dashed p-1 transition-colors ${dragging ? 'border-teal-600 bg-teal-50' : 'border-transparent'}`}
      >
        <Box className="relative cursor-pointer" onClick={() => !busy && inputRef.current?.click()}>
          {preview}
          {busy && (
            <Box className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
              <CircularProgress size={24} />
            </Box>
          )}
        </Box>
        <Box className="flex flex-wrap items-center gap-1">
          <Button size="small" variant="outlined" startIcon={<PhotoCameraIcon />} disabled={busy} onClick={() => inputRef.current?.click()}>
            {value ? 'Đổi ảnh' : 'Chọn ảnh'}
          </Button>
          {value && (
            <Tooltip title="Bỏ ảnh">
              <IconButton size="small" onClick={() => onChange('')}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <Button size="small" onClick={() => setShowLink((v) => !v)}>
            {showLink ? 'Ẩn link' : 'Dán link'}
          </Button>
        </Box>
        <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={pick} />
      </Box>
      <Box className="text-xs text-gray-500">{label} · Bấm chọn hoặc kéo thả ảnh vào · JPG, PNG, WebP, tối đa 2 MB</Box>
      {showLink && <TextField size="small" label="Link ảnh" value={value || ''} onChange={(e) => onChange(e.target.value)} />}
    </Box>
  );
}
