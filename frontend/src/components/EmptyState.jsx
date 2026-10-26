import { Paper, Typography } from '@mui/material';

export default function EmptyState({ text, action }) {
  return (
    <Paper className="p-10 text-center">
      <Typography color="text.secondary">{text}</Typography>
      {action && <div className="mt-4">{action}</div>}
    </Paper>
  );
}
