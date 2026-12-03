import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';
import { initTelemetry } from './lib/telemetry';
import './index.css';

// Inicializa o CloudWatch RUM antes de renderizar (no-op se não configurado).
initTelemetry();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
