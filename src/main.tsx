import React from 'react';
import ReactDOM from 'react-dom/client';
import { AwsRum, type AwsRumConfig } from 'aws-rum-web';

import App from './App';
import './index.css';

let awsRum: AwsRum | null = null;

try {
  const config: AwsRumConfig = {
    sessionSampleRate: 1, // 100% das sessões (antes estava 0.2 e descartava 80% dos testes)
    identityPoolId: 'sa-east-1:0d310714-ba61-464f-b1b7-c3d814282c4c',
    endpoint: 'https://dataplane.rum.sa-east-1.amazonaws.com',
    telemetries: ['performance', 'errors', 'http'],
    allowCookies: true,
    enableXRay: false,
    signing: true,
  };

  const APPLICATION_ID = '72c2cb49-8cd2-481f-9d6c-091e7484cd56';
  const APPLICATION_VERSION = '1.0.0';
  const APPLICATION_REGION = 'sa-east-1';

  awsRum = new AwsRum(
    APPLICATION_ID,
    APPLICATION_VERSION,
    APPLICATION_REGION,
    config
  );
} catch (error) {
  console.error('Erro ao inicializar CloudWatch RUM:', error);
}

export function trackScreenView(screenName: string) {
  if (!awsRum) return;
  try {
    awsRum.recordPageView(`/${screenName}`);
  } catch (error) {
    console.warn('Erro ao registrar tela no CloudWatch RUM:', error);
  }
}

export function trackModeActivity(
  mode: string,
  stage: 'selected' | 'lobby' | 'match'
) {
  if (!awsRum) return;
  try {
    awsRum.recordEvent('game_mode_activity', { mode, stage });
    // Força o envio imediato sem aguardar o intervalo de 5s da fila do SDK
    (awsRum as unknown as { dispatch?: () => void }).dispatch?.();
  } catch (error) {
    console.warn('Erro ao registrar modo no CloudWatch RUM:', error);
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);