import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initInstall, registerPwa } from './lib/pwa';
import { initKeyboardAware } from './lib/keyboard';
import { initColorScheme } from './lib/colorScheme';

initInstall();
initKeyboardAware();
initColorScheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

registerPwa();
