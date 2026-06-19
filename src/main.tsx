import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerServiceWorker, generatePwaIcons } from './pwa';

// Register service worker and generate high-res companion PWA assets
registerServiceWorker();
generatePwaIcons();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
