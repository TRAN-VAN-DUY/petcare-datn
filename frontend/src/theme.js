import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#0f766e' },
    secondary: { main: '#f59e0b' },
    background: { default: '#f6f8f8' },
  },
  shape: { borderRadius: 10 },
  typography: { fontFamily: "'Be Vietnam Pro', system-ui, sans-serif", button: { textTransform: 'none', fontWeight: 600 } },
  components: {
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: '1px solid #e5e7eb' } } },
    MuiAppBar: { styleOverrides: { root: { border: 'none' } } },
  },
});
