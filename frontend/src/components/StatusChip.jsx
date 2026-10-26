import { Chip } from '@mui/material';

// map: { KEY: { label, color } }
export default function StatusChip({ map, value, size = 'small' }) {
  const item = map[value] || { label: value, color: 'default' };
  return <Chip size={size} label={item.label} color={item.color} variant={item.color === 'default' ? 'outlined' : 'filled'} />;
}
