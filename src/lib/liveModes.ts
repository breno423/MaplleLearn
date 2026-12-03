import type { ModeActivityStage } from './telemetry';

/* =====================================================
   PRESENÇA EM TEMPO REAL POR MODO (Supabase Realtime Presence)
   Funções puras usadas pelo App para contar jogadores por modo.
===================================================== */

export const LIVE_MODES_CHANNEL = 'maplle-live-modes';

export const LIVE_GAME_MODE_IDS = ['translation', 'error_hunt', 'context_reply'] as const;

export type LiveGameModeId = (typeof LIVE_GAME_MODE_IDS)[number];

export type ModeUserCounts = Record<LiveGameModeId, number>;

export interface LiveModePresence {
  user_id: string;
  mode: LiveGameModeId | null;
  stage: ModeActivityStage | null;
  updated_at: number;
}

export const EMPTY_MODE_USER_COUNTS: ModeUserCounts = {
  translation: 0,
  error_hunt: 0,
  context_reply: 0,
};

export function isLiveGameModeId(value: unknown): value is LiveGameModeId {
  return (
    typeof value === 'string' &&
    (LIVE_GAME_MODE_IDS as readonly string[]).includes(value)
  );
}

/**
 * Conta jogadores por modo a partir de channel.presenceState().
 * Cada chave de presença é o user_id e agrupa todas as abas/conexões do
 * jogador: ele conta no máximo uma vez por modo, mesmo com várias abas.
 * Jogadores sem modo/etapa (ex.: navegando em perfil) não são contados.
 */
export function countPlayersByMode(state: Record<string, unknown[]>): ModeUserCounts {
  const counts: ModeUserCounts = { ...EMPTY_MODE_USER_COUNTS };

  for (const metas of Object.values(state)) {
    const modesOfPlayer = new Set<LiveGameModeId>();

    for (const meta of metas as Partial<LiveModePresence>[]) {
      if (meta && meta.stage && isLiveGameModeId(meta.mode)) {
        modesOfPlayer.add(meta.mode);
      }
    }

    for (const mode of modesOfPlayer) {
      counts[mode] += 1;
    }
  }

  return counts;
}

export function formatActivePlayers(count: number): string {
  return count === 1 ? '1 jogador ativo' : `${count} jogadores ativos`;
}
