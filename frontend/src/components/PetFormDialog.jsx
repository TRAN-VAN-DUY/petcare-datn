import { useEffect, useState } from 'react';
import {
  Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, TextField,
} from '@mui/material';
import { api } from '../api/client.js';
import { useNotify } from '../context/NotifyContext.jsx';
import ImageUpload from './ImageUpload.jsx';

const EMPTY = {
  name: '', species: '', gender: 'MALE', breed: '', birthDate: '', weightKg: '',
  identifyingMarks: '', isNeutered: false, avatarUrl: '', note: '',
};

const fromPet = (p) => ({
  name: p.name, species: p.species, gender: p.gender, breed: p.breed || '', birthDate: p.birth_date || '',
  weightKg: p.weight_kg ?? '', identifyingMarks: p.identifying_marks || '', isNeutered: Boolean(p.is_neutered),
  avatarUrl: p.avatar_url || '', note: p.note || '',
});

// Thêm hoặc sửa thú cưng. pet = null là thêm mới.
export default function PetFormDialog({ open, pet, onClose, onSaved }) {
  const notify = useNotify();
  const [form, setForm] = useState(EMPTY);
  useEffect(() => {
    if (open) setForm(pet ? fromPet(pet) : EMPTY);
  }, [open, pet]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async () => {
    try {
      const saved = pet ? await api.put(`/me/pets/${pet.id}`, form) : await api.post('/me/pets', form);
      notify(pet ? 'Đã lưu thú cưng' : 'Đã thêm thú cưng');
      onSaved(saved);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{pet ? 'Sửa thông tin thú cưng' : 'Thêm thú cưng'}</DialogTitle>
      <DialogContent className="grid gap-3 !pt-2 sm:grid-cols-2">
        <TextField label="Tên" required value={form.name} onChange={set('name')} />
        <TextField label="Loài (chó, mèo…)" required value={form.species} onChange={set('species')} />
        <TextField select label="Giới tính" required value={form.gender} onChange={set('gender')}>
          <MenuItem value="MALE">Đực</MenuItem>
          <MenuItem value="FEMALE">Cái</MenuItem>
        </TextField>
        <TextField label="Giống" value={form.breed} onChange={set('breed')} />
        <TextField label="Ngày sinh" type="date" value={form.birthDate} onChange={set('birthDate')} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField label="Cân nặng (kg)" type="number" value={form.weightKg} onChange={set('weightKg')} />
        <TextField label="Đặc điểm nhận dạng" value={form.identifyingMarks} onChange={set('identifyingMarks')} className="sm:col-span-2" />
        <Box className="sm:col-span-2">
          <ImageUpload label="Ảnh thú cưng" folder="pets" value={form.avatarUrl} onChange={(url) => setForm((f) => ({ ...f, avatarUrl: url }))} fallback={form.name[0]} />
        </Box>
        <TextField label="Ghi chú" multiline minRows={2} value={form.note} onChange={set('note')} className="sm:col-span-2" />
        <FormControlLabel control={<Checkbox checked={form.isNeutered} onChange={set('isNeutered')} />} label="Đã triệt sản" />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" onClick={save}>
          Lưu
        </Button>
      </DialogActions>
    </Dialog>
  );
}
