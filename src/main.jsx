import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './forge.css';
import './play.css';

// Keep online modules outside the offline build.
const Root = import.meta.env.MODE === 'online' ? lazy(() => import('./Spaces.jsx')) :
  import.meta.env.MODE === 'event' ? lazy(() => import('./EventApp.jsx')) : App;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={null}><Root /></Suspense>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.MODE === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
