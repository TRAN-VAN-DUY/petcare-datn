import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { CssBaseline, GlobalStyles, ThemeProvider } from '@mui/material';
import { StyledEngineProvider } from '@mui/material/styles';
import { theme } from './theme.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { NotifyProvider } from './context/NotifyContext.jsx';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StyledEngineProvider enableCssLayer>
      {/* Thứ tự layer: MUI (mui) đè được preflight của Tailwind (base), còn class Tailwind (utilities) đè được MUI */}
      <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <NotifyProvider>
            <AuthProvider>
              <App />
            </AuthProvider>
          </NotifyProvider>
        </BrowserRouter>
      </ThemeProvider>
    </StyledEngineProvider>
  </StrictMode>,
);
