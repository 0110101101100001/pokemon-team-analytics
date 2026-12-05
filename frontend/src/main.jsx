import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary, { reloadForNewVersion } from './components/ErrorBoundary';
import './fonts.css';
import './index.css';

// Pacote de uma versão anterior do site (a aba ficou aberta durante um deploy): recarrega uma vez em vez de quebrar.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Promessa rejeitada sem tratamento:', event.reason);
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary name="o site" className="my-16">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
