import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({ immediate: true });
  } catch {
    // Ignorar si el navegador restringe Service Workers (p. ej. iframe o modo privado)
  }
}

createRoot(document.getElementById('root')!).render(<App />);
