import { AwsRum, type AwsRumConfig } from 'aws-rum-web';

/**
 * Módulo centralizado de telemetria (AWS CloudWatch RUM).
 *
 * - Lê a configuração de variáveis de ambiente do Vite.
 * - Se APP_ID ou IDENTITY_POOL_ID estiverem ausentes, a telemetria fica
 *   desabilitada silenciosamente (todas as funções viram no-op).
 * - Nenhuma função deste módulo lança exceção para quem a chama.
 */

export type ModeActivityStage = 'selected' | 'lobby' | 'match';

const DEFAULT_REGION = 'sa-east-1';
const APPLICATION_VERSION = '1.0.0';

let awsRum: AwsRum | null = null;
let initialized = false;
let lastScreenView: string | null = null;

function readEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Inicializa o CloudWatch RUM uma única vez. Chamadas repetidas são ignoradas
 * (inclusive em StrictMode / HMR). Retorna true se a telemetria está ativa.
 */
export function initTelemetry(): boolean {
  if (initialized) return awsRum !== null;
  initialized = true;

  if (typeof window === 'undefined') return false;

  const applicationId = readEnv(import.meta.env.VITE_AWS_RUM_APP_ID);
  const identityPoolId = readEnv(import.meta.env.VITE_AWS_RUM_IDENTITY_POOL_ID);
  const region = readEnv(import.meta.env.VITE_AWS_RUM_REGION) || DEFAULT_REGION;

  if (!applicationId || !identityPoolId) {
    if (import.meta.env.DEV) {
      console.info('[telemetry] CloudWatch RUM desabilitado: variáveis VITE_AWS_RUM_* ausentes.');
    }
    return false;
  }

  try {
    const config: AwsRumConfig = {
      sessionSampleRate: 1,
      identityPoolId,
      endpoint: `https://dataplane.rum.${region}.amazonaws.com`,
      telemetries: ['performance', 'errors', 'http'],
      allowCookies: true,
      enableXRay: false,
      signing: true,
      // As visualizações de tela são registradas manualmente (SPA sem rotas).
      disableAutoPageView: true,
    };

    awsRum = new AwsRum(applicationId, APPLICATION_VERSION, region, config);
    return true;
  } catch (error) {
    awsRum = null;
    console.warn('[telemetry] Falha ao inicializar o CloudWatch RUM:', error);
    return false;
  }
}

export function isTelemetryEnabled(): boolean {
  return awsRum !== null;
}

/** Registra a visualização de uma tela. Ignora repetições consecutivas da mesma tela. */
export function trackScreenView(screenName: string): void {
  if (!awsRum || !screenName || screenName === lastScreenView) return;

  try {
    awsRum.recordPageView(`/${screenName}`);
    lastScreenView = screenName;
  } catch (error) {
    console.warn('[telemetry] Erro ao registrar tela:', error);
  }
}

/** Registra a atividade do jogador em um modo de jogo (evento customizado). */
export function trackModeActivity(mode: string, stage: ModeActivityStage): void {
  if (!awsRum) return;

  try {
    awsRum.recordEvent('game_mode_activity', { mode, stage });
    // Envia imediatamente em vez de aguardar o intervalo da fila do SDK.
    awsRum.dispatch();
  } catch (error) {
    console.warn('[telemetry] Erro ao registrar atividade de modo:', error);
  }
}

/** Registra manualmente um erro capturado pela aplicação. */
export function trackError(error: unknown): void {
  if (!awsRum) return;

  try {
    awsRum.recordError(error);
  } catch (recordError) {
    console.warn('[telemetry] Erro ao registrar erro:', recordError);
  }
}
