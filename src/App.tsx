import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  Sparkles,
  Lightbulb,
  Globe2,
  Plus,
  Clock,
  Users,
  DoorOpen,
  Copy,
  Crown,
  Gamepad2,
  UserRound,
  Github,
  Camera,
  ChevronDown,
  LogOut,
  Save,
  Layers,
  SearchCheck,
  MessageSquareQuote,
  CheckCircle2,
  Volume2,
  VolumeX,
  Send,
  Check,
  X,
  Search,
} from 'lucide-react';
import {
  trackScreenView,
  trackModeActivity,
  type ModeActivityStage,
} from './lib/telemetry';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  LIVE_MODES_CHANNEL,
  EMPTY_MODE_USER_COUNTS,
  countPlayersByMode,
  formatActivePlayers,
  type LiveModePresence,
  type ModeUserCounts,
} from './lib/liveModes';
import { supabase } from './lib/supabase';
import { soundEffects } from './lib/sound';
import './App.css';
import FriendsPanel from './components/friends/FriendsPanel';
import VictoryScreen from './components/match/VictoryScreen';
import { RiveMaplle, type RiveMaplleProps } from './components/mascot/RiveMaplle';

const ASSETS_BASE_URL = (import.meta.env.VITE_ASSETS_BASE_URL || '').replace(/\/$/, '');

export type GameModeId = 'translation' | 'error_hunt' | 'context_reply';

interface GameModeConfig {
  id: GameModeId;
  title: string;
  badge: string;
  accent: 'violet' | 'gold' | 'green';
  imageUrl: string;
  tagline: string;
  description: string;
  roundsLabel: string;
  scoringLabel: string;
  examplePrompt: string;
  exampleAnswer: string;
  challengeEyebrow: string;
  challengeHeading: string;
  challengeSubheading?: string;
  inputPlaceholder: string;
  answerLabel: string;
  correctionLabel: string;
  explanationLabel: string;
  alternativesLabel: string;
}

const GAME_MODES: GameModeConfig[] = [
  {
    id: 'translation',
    title: 'Duelo de Tradução',
    badge: 'CLÁSSICO • 1V1',
    accent: 'violet',
    imageUrl: `${ASSETS_BASE_URL}/modes/duelo.jpeg`,
    tagline: 'Precisão e vocabulário sob pressão.',
    description:
      'Receba frases reais em português e traduza com naturalidade para o francês ou inglês antes que o cronômetro zere.',
    roundsLabel: '5 rodadas simultâneas',
    scoringLabel: 'Até 10 pts/rodada',
    examplePrompt: 'Nós decidimos adiar a reunião para amanhã à tarde.',
    exampleAnswer: 'Nous avons décidé de reporter la réunion à demain après-midi.',
    challengeEyebrow: 'DESAFIO DE TRADUÇÃO',
    challengeHeading: 'Traduza a frase abaixo:',
    inputPlaceholder: 'Digite sua tradução e pressione Enter...',
    answerLabel: 'Sua resposta:',
    correctionLabel: 'Tradução corrigida:',
    explanationLabel: 'Explicação gramatical:',
    alternativesLabel: 'Outras traduções possíveis:',
  },
  {
    id: 'error_hunt',
    title: 'Caça-Erros Gramatical',
    badge: 'NOVO • DETETIVE',
    accent: 'gold',
    imageUrl: `${ASSETS_BASE_URL}/modes/caca-erros.jpeg`,
    tagline: 'Encontre e corrija armadilhas reais do idioma.',
    description:
      'A IA apresenta uma frase no idioma escolhido com erros ocultos de conjugação, concordância ou falsos cognatos. Reescreva-a sem falhas.',
    roundsLabel: '5 rodadas simultâneas',
    scoringLabel: 'Até 10 pts/rodada',
    examplePrompt: 'Elle a allé au marché hier et a acheté des pommes rouge.',
    exampleAnswer: 'Elle est allée au marché hier et a acheté des pommes rouges.',
    challengeEyebrow: 'CAÇA-ERROS GRAMATICAL',
    challengeHeading: 'Encontre e corrija os erros da frase:',
    challengeSubheading:
      'A frase contém erros propositais de gramática ou vocabulário. Reescreva-a corretamente.',
    inputPlaceholder: 'Reescreva a frase corrigida e pressione Enter...',
    answerLabel: 'Sua correção:',
    correctionLabel: 'Frase corrigida:',
    explanationLabel: 'Erros encontrados e explicação:',
    alternativesLabel: 'Outras formas corretas:',
  },
  {
    id: 'context_reply',
    title: 'Resposta em Contexto',
    badge: 'NOVO • CONVERSAÇÃO',
    accent: 'green',
    imageUrl: `${ASSETS_BASE_URL}/modes/contexto.jpeg`,
    tagline: 'Pense e responda como em uma conversa real.',
    description:
      'Enfrente situações do cotidiano — entrevistas, viagens, cafés ou trabalho — respondendo à fala de um interlocutor no idioma escolhido.',
    roundsLabel: '5 rodadas simultâneas',
    scoringLabel: 'Até 10 pts/rodada',
    examplePrompt:
      'Cenário: Você chegou atrasado a uma reunião.\nInterlocutor: "Bonjour ! On vient juste de commencer, tout va bien ?"',
    exampleAnswer:
      'Bonjour ! Désolé pour le retard, il y avait beaucoup de circulation. Je suis prêt.',
    challengeEyebrow: 'RESPOSTA EM CONTEXTO',
    challengeHeading: 'Responda à situação abaixo:',
    challengeSubheading:
      'Leia o cenário e responda de forma natural no idioma escolhido.',
    inputPlaceholder: 'Escreva sua resposta e pressione Enter...',
    answerLabel: 'Sua resposta:',
    correctionLabel: 'Sugestão de resposta natural:',
    explanationLabel: 'Análise de contexto e gramática:',
    alternativesLabel: 'Outras respostas naturais:',
  },
];

const GAME_MODES_MAP: Record<GameModeId, GameModeConfig> = {
  translation: GAME_MODES[0],
  error_hunt: GAME_MODES[1],
  context_reply: GAME_MODES[2],
};

// Remoção pendente do canal anterior: garante que um novo canal com o mesmo
// tópico só seja criado depois que o antigo saiu da lista do cliente Realtime
// (evita reaproveitar um canal em "leaving" no StrictMode ou na troca de conta).
let pendingLiveModesRemoval: Promise<unknown> = Promise.resolve();

function renderModeIcon(modeId: GameModeId, size = 18) {
  if (modeId === 'error_hunt') return <SearchCheck size={size} />;
  if (modeId === 'context_reply') return <MessageSquareQuote size={size} />;
  return <Globe2 size={size} />;
}

export function Maplle(props: RiveMaplleProps) {
  return <RiveMaplle {...props} />;
}

function RoundTimer({
  remaining,
  total,
  compact = false,
}: {
  remaining: number;
  total: number;
  compact?: boolean;
}) {
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, '0');

  const progress = Math.min(1, Math.max(0, remaining / total));
  const state =
    remaining <= 10 ? 'danger' : progress <= 0.4 ? 'warning' : 'safe';

  const radius = 26;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className={`round-timer is-${state} ${compact ? 'is-compact' : ''}`}
      role="timer"
      aria-label={`Tempo restante: ${minutes} minutos e ${seconds} segundos`}
    >
      <div className="timer-clock">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle className="timer-ring-track" cx="32" cy="32" r={radius} />
          <circle
            className="timer-ring-progress"
            cx="32"
            cy="32"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <Clock size={compact ? 18 : 22} />
      </div>

      <div className="timer-text">
        <span>TEMPO</span>
        <strong>
          {minutes}:{seconds}
        </strong>
      </div>
    </div>
  );
}

export default function App() {
  const [isMuted, setIsMuted] = useState(() => soundEffects.isMuted());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'recovery'>(
    'login'
  );
  const isRecoveryFlowRef = useRef(
    typeof window !== 'undefined' &&
      (window.location.hash.includes('type=recovery') ||
        new URLSearchParams(window.location.search).get('type') === 'recovery')
  );
  const [screen, setScreen] = useState<
    'login' | 'modes' | 'rooms' | 'lobby' | 'profile' | 'match' | 'friends'
  >('login');
  const [modesReturnScreen, setModesReturnScreen] = useState<'rooms' | 'lobby' | null>(null);
  const [friendsReturnScreen, setFriendsReturnScreen] = useState<'modes' | 'rooms'>('modes');
  const [selectedGameMode, setSelectedGameMode] = useState<GameModeId>('translation');
  const activeModeConfig = GAME_MODES_MAP[selectedGameMode] ?? GAME_MODES[0];

  const [profileReturnScreen, setProfileReturnScreen] = useState<
    'modes' | 'rooms' | 'lobby' | 'match'
  >('modes');
  const [profile, setProfile] = useState<{
    display_name: string;
    avatar_url: string | null;
    username: string;
  }>({
    display_name: 'Jogador',
    avatar_url: null,
    username: '',
  });

  const [profileName, setProfileName] = useState('Jogador');
  const [profileUsername, setProfileUsername] = useState('');
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const profilePreviewUrl = useMemo(
    () => (profileFile ? URL.createObjectURL(profileFile) : null),
    [profileFile]
  );

  useEffect(() => {
    return () => {
      if (profilePreviewUrl) {
        URL.revokeObjectURL(profilePreviewUrl);
      }
    };
  }, [profilePreviewUrl]);

  const [roomCode, setRoomCode] = useState('');
  const [activeCode, setActiveCode] = useState('');
  const [activeMatchId, setActiveMatchId] = useState('');
  const [matchLanguage, setMatchLanguage] = useState<'fr' | 'en' | null>(null);
  const [opponentLanguage, setOpponentLanguage] = useState<'fr' | 'en' | null>(null);
  const [languagesReady, setLanguagesReady] = useState(false);
  const [languageLoading, setLanguageLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [hostId, setHostId] = useState('');
  const [members, setMembers] = useState<
    {
      user_id: string;
      display_name: string;
      is_ready: boolean;
      joined_at: string;
      avatar_url: string | null;
    }[]
  >([]);
  const [roomStatus, setRoomStatus] = useState<'waiting' | 'playing' | 'finished'>('waiting');
  const [isReady, setIsReady] = useState(false);
  const [activeRoundId, setActiveRoundId] = useState('');
  const [roundNumber, setRoundNumber] = useState(0);
  const timeoutTriggeredRef = useRef<string | null>(null);
  const ignoredRoundRef = useRef<number | null>(null);
  const playedEvaluationRef = useRef<string | null>(null);
  const [originalText, setOriginalText] = useState('');
  const [currentRound, setCurrentRound] = useState(0);
  const timerTotalRef = useRef<{ key: string | null; total: number }>({
    key: null,
    total: 1,
  });
  const [totalRounds, setTotalRounds] = useState(5);
  const [responseDeadlineAt, setResponseDeadlineAt] = useState<string | null>(null);
  const [roundReady, setRoundReady] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  const [userAnswer, setUserAnswer] = useState('');
  const [roundLoading, setRoundLoading] = useState(false);
  const [answerLoading, setAnswerLoading] = useState(false);
  const [hintPanelOpen, setHintPanelOpen] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintData, setHintData] = useState<{
    level: 'simple' | 'medium' | 'extreme';
    penalty_points: number;
    hint_text: string;
  } | null>(null);
  const [myScore, setMyScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [roundCompleted, setRoundCompleted] = useState(false);

  const [roundEvaluation, setRoundEvaluation] = useState<{
    is_correct: boolean;
    score: number;
    corrected_answer: string;
    feedback: string;
    grammar_explanation: string;
    alternative_translations: string[];
    was_timeout?: boolean;
  } | null>(null);

  const [matchFinished, setMatchFinished] = useState(false);

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteFriendsList, setInviteFriendsList] = useState<
    {
      id: string;
      display_name: string;
      username: string;
      avatar_url: string | null;
    }[]
  >([]);
  const [inviteFriendsLoading, setInviteFriendsLoading] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [sentInviteIds, setSentInviteIds] = useState<Record<string, boolean>>({});
  const [sendingInviteTo, setSendingInviteTo] = useState<string | null>(null);
  const [incomingInvite, setIncomingInvite] = useState<{
    id: string;
    room_id: string;
    room_code: string;
    game_mode: GameModeId;
    sender_id: string;
    sender_name: string;
    sender_avatar: string | null;
  } | null>(null);
  const [acceptingInvite, setAcceptingInvite] = useState(false);

  useEffect(() => {
    if (!roundEvaluation) return;

    const evalKey = `${activeMatchId}:${currentRound}:${roundEvaluation.score}:${roundEvaluation.was_timeout}`;
    if (playedEvaluationRef.current === evalKey) return;
    playedEvaluationRef.current = evalKey;

    if (roundEvaluation.was_timeout) {
      soundEffects.play('roundTimeout');
    } else if (roundEvaluation.is_correct) {
      soundEffects.play('roundWin');
    } else {
      soundEffects.play('roundNeutral');
    }
  }, [roundEvaluation, activeMatchId, currentRound]);

  useEffect(() => {
    if (!currentUserId || screen === 'login') {
      setIncomingInvite(null);
      return;
    }

    let cancelled = false;

    async function showInviteFromRow(row: {
      id: string;
      room_id: string;
      room_code: string;
      game_mode: string;
      sender_id: string;
    }) {
      if (row.room_id === activeRoomId) return;

      const { data: senderProfile } = await supabase
        .from('profiles')
        .select('display_name, avatar_url')
        .eq('id', row.sender_id)
        .maybeSingle();

      if (cancelled) return;

      soundEffects.play('joinRoom');
      setIncomingInvite({
        id: row.id,
        room_id: row.room_id,
        room_code: row.room_code,
        game_mode:
          row.game_mode in GAME_MODES_MAP
            ? (row.game_mode as GameModeId)
            : 'translation',
        sender_id: row.sender_id,
        sender_name: senderProfile?.display_name || 'Um amigo',
        sender_avatar: senderProfile?.avatar_url ?? null,
      });
    }

    const channel = supabase
      .channel(`room-invites-${currentUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'room_invites',
          filter: `receiver_id=eq.${currentUserId}`,
        },
        (payload) => {
          const newInvite = payload.new as {
            id: string;
            room_id: string;
            room_code: string;
            game_mode: string;
            sender_id: string;
            status: string;
          };
          if (newInvite.status === 'pending') {
            void showInviteFromRow(newInvite);
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, screen, activeRoomId]);

  async function openInviteModal() {
    if (!currentUserId || !activeRoomId) return;

    soundEffects.play('click');
    setInviteSearch('');
    setSentInviteIds({});
    setInviteModalOpen(true);
    setInviteFriendsLoading(true);

    try {
      let friendIds: string[] = [];

      const { data: friendships, error: friendshipsError } = await supabase
        .from('friendships')
        .select('requester_id, addressee_id')
        .or(`requester_id.eq.${currentUserId},addressee_id.eq.${currentUserId}`)
        .eq('status', 'accepted');

      if (!friendshipsError && friendships) {
        friendIds = friendships.map((row) =>
          row.requester_id === currentUserId ? row.addressee_id : row.requester_id
        );
      } else {
        const { data: friendsAlt } = await supabase
          .from('friends')
          .select('user_id, friend_id')
          .or(`user_id.eq.${currentUserId},friend_id.eq.${currentUserId}`)
          .eq('status', 'accepted');

        if (friendsAlt) {
          friendIds = friendsAlt.map((row) =>
            row.user_id === currentUserId ? row.friend_id : row.user_id
          );
        }
      }

      const uniqueIds = Array.from(new Set(friendIds)).filter(
        (id) => id && !members.some((m) => m.user_id === id)
      );

      if (uniqueIds.length === 0) {
        setInviteFriendsList([]);
        return;
      }

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, display_name, username, avatar_url')
        .in('id', uniqueIds);

      if (profilesError) throw profilesError;

      setInviteFriendsList(
        (profilesData || []).map((item) => ({
          id: item.id,
          display_name: item.display_name || 'Jogador',
          username: item.username || '',
          avatar_url: item.avatar_url ?? null,
        }))
      );
    } catch (error) {
      console.error('Erro ao carregar amigos para convite:', error);
      setInviteFriendsList([]);
    } finally {
      setInviteFriendsLoading(false);
    }
  }

  async function sendRoomInvite(friendId: string) {
    if (!currentUserId || !activeRoomId || !activeCode || sendingInviteTo) return;

    soundEffects.play('click');
    setSendingInviteTo(friendId);

    try {
      const { error } = await supabase.from('room_invites').insert({
        room_id: activeRoomId,
        room_code: activeCode,
        game_mode: selectedGameMode,
        sender_id: currentUserId,
        receiver_id: friendId,
        status: 'pending',
      });

      if (error) throw error;

      soundEffects.play('success');
      setSentInviteIds((prev) => ({ ...prev, [friendId]: true }));
    } catch (error) {
      soundEffects.play('error');
      console.error('Erro ao enviar convite:', error);
      setNotice('Não foi possível enviar o convite para este amigo.');
    } finally {
      setSendingInviteTo(null);
    }
  }

  async function declineIncomingInvite() {
    if (!incomingInvite) return;
    soundEffects.play('click');
    const inviteId = incomingInvite.id;
    setIncomingInvite(null);
    await supabase
      .from('room_invites')
      .update({ status: 'declined' })
      .eq('id', inviteId);
  }

  async function acceptIncomingInvite() {
    if (!incomingInvite || acceptingInvite) return;
    soundEffects.play('joinRoom');
    setAcceptingInvite(true);
    setNotice('');

    const invite = incomingInvite;

    try {
      await supabase
        .from('room_invites')
        .update({ status: 'accepted' })
        .eq('id', invite.id);

      if (activeRoomId && activeRoomId !== invite.room_id) {
        await supabase.rpc('leave_room', { p_room_id: activeRoomId });
      }

      const { data, error } = await supabase.rpc('join_room', {
        p_code: invite.room_code,
      });

      if (error) throw error;

      const room = data as { room_id: string; code: string };
      setIncomingInvite(null);
      setActiveRoomId(room.room_id);
      setActiveCode(room.code);
      setSelectedGameMode(invite.game_mode);
      setIsReady(false);
      setMembers([]);
      setRoomStatus('waiting');
      setScreen('lobby');
      await refreshLobby(room.room_id);
    } catch (error) {
      soundEffects.play('error');
      setIncomingInvite(null);
      setNotice(
        error instanceof Error
          ? error.message
          : 'A sala não está mais disponível.'
      );
    } finally {
      setAcceptingInvite(false);
    }
  }

  async function loadUserProfile(user: {
    id: string;
    email?: string;
    user_metadata?: Record<string, any>;
  }) {
    const metadata = user.user_metadata ?? {};

    const providerName = String(
      metadata.full_name ??
        metadata.name ??
        metadata.user_name ??
        metadata.preferred_username ??
        ''
    ).trim();

    const providerAvatar = String(
      metadata.avatar_url ??
        metadata.picture ??
        metadata.avatar ??
        ''
    ).trim();

    const { data: existing, error } = await supabase
      .from('profiles')
      .select('display_name, avatar_url, username')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      setNotice('Não foi possível carregar seu perfil.');
      return;
    }

    if (!existing) {
      const initialProfile = {
        id: user.id,
        display_name: providerName || 'Jogador',
        avatar_url: providerAvatar || null,
        username: null,
      };

      const { error: insertError } = await supabase
        .from('profiles')
        .insert(initialProfile);

      if (insertError) {
        setNotice('Não foi possível criar seu perfil.');
        return;
      }

      setProfile({
        display_name: initialProfile.display_name,
        avatar_url: initialProfile.avatar_url,
        username: '',
      });

      setProfileName(initialProfile.display_name);
      setProfileUsername('');
      return;
    }

    const currentProfile = {
      display_name: existing.display_name || providerName || 'Jogador',
      avatar_url: existing.avatar_url || providerAvatar || null,
      username: existing.username || '',
    };

    if (!existing.display_name || (!existing.avatar_url && providerAvatar)) {
      const { error: updateError } = await supabase
        .from('profiles')
        .update(currentProfile)
        .eq('id', user.id);

      if (updateError) {
        setNotice('Não foi possível atualizar seu perfil.');
        return;
      }
    }

    setProfile(currentProfile);
    setProfileName(currentProfile.display_name);
    setProfileUsername(currentProfile.username);
  }

  /* ---------------------------------------------------
     TELEMETRIA + PRESENÇA POR MODO
  --------------------------------------------------- */

  const [modeUserCounts, setModeUserCounts] =
    useState<ModeUserCounts>(EMPTY_MODE_USER_COUNTS);
  const [liveModesReady, setLiveModesReady] = useState(false);
  const liveModesChannelRef = useRef<RealtimeChannel | null>(null);
  const livePresenceRef = useRef<LiveModePresence | null>(null);
  const lastModeActivityRef = useRef<string | null>(null);

  // Em qual modo/etapa o jogador está agora:
  // - dentro de uma sala: 'lobby' ou 'match' (mesmo abrindo perfil/amigos);
  // - na Central de Partidas com um modo escolhido: 'selected';
  // - demais telas: fora de modo (não entra na contagem).
  const liveStage: ModeActivityStage | null = !currentUserId
    ? null
    : activeRoomId
      ? screen === 'match' || roomStatus === 'playing'
        ? 'match'
        : 'lobby'
      : screen === 'rooms'
        ? 'selected'
        : null;
  const liveMode: GameModeId | null = liveStage ? selectedGameMode : null;

  // Registra cada mudança de tela no CloudWatch RUM (repetições são ignoradas no módulo).
  useEffect(() => {
    trackScreenView(screen);
  }, [screen]);

  // Evento customizado game_mode_activity a cada mudança real de modo/etapa.
  useEffect(() => {
    if (!liveMode || !liveStage) {
      lastModeActivityRef.current = null;
      return;
    }

    const key = `${liveMode}:${liveStage}`;
    if (lastModeActivityRef.current === key) return;
    lastModeActivityRef.current = key;

    trackModeActivity(liveMode, liveStage);
  }, [liveMode, liveStage]);

  // Canal de presença: um por usuário autenticado, recriado só quando o usuário muda.
  useEffect(() => {
    if (!currentUserId) {
      setModeUserCounts(EMPTY_MODE_USER_COUNTS);
      return;
    }

    let disposed = false;
    let channel: RealtimeChannel | null = null;

    const syncCounts = () => {
      if (disposed || !channel) return;
      setModeUserCounts(countPlayersByMode(channel.presenceState()));
    };

    const untrackOnExit = () => {
      if (channel) void channel.untrack();
    };

    void pendingLiveModesRemoval.then(() => {
      if (disposed) return;

      channel = supabase.channel(LIVE_MODES_CHANNEL, {
        config: { presence: { key: currentUserId } },
      });
      liveModesChannelRef.current = channel;

      channel
        // 'sync' dispara a cada entrada/saída/atualização de presença.
        .on('presence', { event: 'sync' }, syncCounts)
        .subscribe((status) => {
          if (disposed || !channel) return;

          if (status === 'SUBSCRIBED') {
            setLiveModesReady(true);
            // Reenvia o estado atual (primeira conexão ou reconexão).
            if (livePresenceRef.current) {
              void channel.track(livePresenceRef.current);
            }
          } else {
            setLiveModesReady(false);
          }
        });
    });

    window.addEventListener('pagehide', untrackOnExit);

    return () => {
      disposed = true;
      window.removeEventListener('pagehide', untrackOnExit);
      setLiveModesReady(false);
      setModeUserCounts(EMPTY_MODE_USER_COUNTS);

      if (channel) {
        const closing = channel;
        if (liveModesChannelRef.current === closing) {
          liveModesChannelRef.current = null;
        }
        // Sair do canal remove a presença deste cliente para todos os demais.
        pendingLiveModesRemoval = supabase
          .removeChannel(closing)
          .catch(() => undefined);
      }
    };
  }, [currentUserId]);

  // Atualiza a presença do jogador quando muda de tela, modo ou etapa.
  useEffect(() => {
    if (!currentUserId) {
      livePresenceRef.current = null;
      return;
    }

    const presence: LiveModePresence = {
      user_id: currentUserId,
      mode: liveMode,
      stage: liveStage,
      updated_at: Date.now(),
    };
    livePresenceRef.current = presence;

    const channel = liveModesChannelRef.current;
    if (liveModesReady && channel) {
      void channel.track(presence);
    }
  }, [currentUserId, liveMode, liveStage, liveModesReady]);

  useEffect(() => {
    if (
      (screen !== 'lobby' && screen !== 'match') ||
      !activeRoomId ||
      !currentUserId
    ) {
      return;
    }

    void refreshLobby(activeRoomId);

    const interval = window.setInterval(() => {
      void refreshLobby(activeRoomId);
    }, 2000);

    return () => window.clearInterval(interval);
  }, [screen, activeRoomId, currentUserId]);

  useEffect(() => {
    if (screen !== 'match' || !activeRoomId || !currentUserId) {
      return;
    }

    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function loadActiveMatch() {
      const { data: match, error } = await supabase
        .from('matches')
        .select(`
          id,
          player_one_id,
          player_two_id,
          player_one_language,
          player_two_language,
          game_mode,
          current_round,
          total_rounds,
          response_deadline_at,
          status
        `)
        .eq('room_id', activeRoomId)
        .maybeSingle();

      if (cancelled) return;

      if (error || !match) {
        if (error) {
          console.error('Erro ao recuperar partida:', error);
        }
        return;
      }

      setActiveMatchId(match.id);

      if (match.game_mode && match.game_mode in GAME_MODES_MAP) {
        setSelectedGameMode(match.game_mode as GameModeId);
      }

      const isPlayerOne = match.player_one_id === currentUserId;

      setMatchLanguage(
        isPlayerOne
          ? match.player_one_language
          : match.player_two_language
      );

      setOpponentLanguage(
        isPlayerOne
          ? match.player_two_language
          : match.player_one_language
      );

      setLanguagesReady(
        Boolean(match.player_one_language && match.player_two_language)
      );

      setCurrentRound(match.current_round);
      setTotalRounds(match.total_rounds);
      setResponseDeadlineAt(match.response_deadline_at);
      setRoundReady(Boolean(match.response_deadline_at));
      setMatchFinished(match.status === 'completed');

      if (!channel) {
        channel = supabase
          .channel(`match-state-${match.id}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'matches',
              filter: `id=eq.${match.id}`,
            },
            () => {
              void loadActiveMatch();
            }
          )
          .subscribe();
      }
    }

    void loadActiveMatch();

    const interval = window.setInterval(() => {
      void loadActiveMatch();
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(interval);

      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [screen, activeRoomId, currentUserId]);

  useEffect(() => {
    if (
      screen !== 'match' ||
      !activeMatchId ||
      !currentUserId ||
      currentRound <= 0
    ) {
      return;
    }

    let cancelled = false;

    async function loadRoundProgress() {
      const { data, error } = await supabase
        .from('match_answers')
        .select(`
          player_id,
          user_answer,
          is_correct,
          score,
          corrected_answer,
          feedback,
          grammar_explanation,
          alternative_translations,
          was_timeout,
          match_rounds!inner (
            match_id,
            round_number
          )
        `)
        .eq('match_rounds.match_id', activeMatchId)
        .eq('match_rounds.round_number', currentRound);

      if (error) {
        console.error('Erro ao carregar progresso da rodada:', error);
        return;
      }

      if (cancelled || !data) return;

      const { data: scores, error: scoreError } = await supabase.rpc(
        'get_match_scores',
        { p_match_id: activeMatchId }
      );

      if (scoreError) {
        console.error('Erro ao atualizar pontuação com dicas:', scoreError);
      } else if (!cancelled && scores) {
        const isPlayerOne = scores.player_one_id === currentUserId;
        setMyScore(Number(isPlayerOne ? scores.player_one_score : scores.player_two_score));
        setOpponentScore(Number(isPlayerOne ? scores.player_two_score : scores.player_one_score));
      }

      if (cancelled) return;

      if (ignoredRoundRef.current === currentRound) return;

      setRoundCompleted(data.length >= 2);

      const ownAnswer = data.find(
        (answer) => answer.player_id === currentUserId
      );

      if (ownAnswer) {
        setAnswerLoading(false);
        setRoundEvaluation({
          is_correct: ownAnswer.is_correct,
          score: ownAnswer.score,
          corrected_answer: ownAnswer.corrected_answer ?? '',
          feedback: ownAnswer.feedback ?? '',
          grammar_explanation: ownAnswer.grammar_explanation ?? '',
          alternative_translations:
            ownAnswer.alternative_translations ?? [],
          was_timeout: ownAnswer.was_timeout,
        });

        if (ownAnswer.was_timeout) {
          setUserAnswer('');
        } else if (ownAnswer.user_answer) {
          setUserAnswer((prev) => prev || ownAnswer.user_answer);
        }
      }
    }

    void loadRoundProgress();

    const progressInterval = window.setInterval(() => {
      void loadRoundProgress();
    }, 1500);

    const channel = supabase
      .channel(`match-progress-${activeMatchId}-${currentRound}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'match_answers',
        },
        () => {
          void loadRoundProgress();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${activeMatchId}`,
        },
        () => {
          void loadRoundProgress();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      window.clearInterval(progressInterval);
      void supabase.removeChannel(channel);
    };
  }, [screen, activeMatchId, currentUserId, currentRound]);

  useEffect(() => {
    if (
      screen !== 'match' ||
      !activeMatchId ||
      !responseDeadlineAt
    ) {
      setRemainingSeconds(null);
      return;
    }

    const deadline = new Date(responseDeadlineAt).getTime();

    if (!Number.isFinite(deadline)) {
      console.error('Prazo da rodada inválido:', responseDeadlineAt);
      return;
    }

    if (timerTotalRef.current.key !== responseDeadlineAt) {
      timerTotalRef.current = {
        key: responseDeadlineAt,
        total: Math.max(1, Math.ceil((deadline - Date.now()) / 1000)),
      };
    }

    const timeoutKey = `${activeMatchId}:${currentRound}:${responseDeadlineAt}`;

    const updateCountdown = () => {
      const seconds = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );

      setRemainingSeconds(seconds);

      if (
        seconds === 0 &&
        !answerLoading &&
        !roundEvaluation &&
        timeoutTriggeredRef.current !== timeoutKey
      ) {
        timeoutTriggeredRef.current = timeoutKey;

        void (async () => {
          const { error } = await supabase.functions.invoke(
            'process-timeouts',
            {
              body: {
                match_id: activeMatchId,
              },
            }
          );

          if (error) {
            const response = (error as any).context;
            const status = response instanceof Response ? response.status : 0;

            if (status === 409) {
              window.setTimeout(() => {
                if (timeoutTriggeredRef.current === timeoutKey) {
                  timeoutTriggeredRef.current = null;
                }
              }, 1200);
              return;
            }

            console.error('[match] Erro ao processar timeouts:', error);
            setNotice('Não foi possível processar o encerramento do tempo.');
          }
        })();
      }
    };

    updateCountdown();

    const interval = window.setInterval(updateCountdown, 1000);

    return () => window.clearInterval(interval);
  }, [
    screen,
    activeMatchId,
    currentRound,
    responseDeadlineAt,
    answerLoading,
    roundEvaluation,
  ]);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setNotice('Não foi possível verificar sua sessão.');
        return;
      }

      if (!data.session) return;

      const user = data.session.user;

      setCurrentUserId(user.id);
      await loadUserProfile(user);

      if (!mounted) return;

      if (isRecoveryFlowRef.current) {
        setMode('recovery');
        setScreen('login');
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from('room_members')
        .select('room_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!mounted) return;

      if (membershipError) {
        console.error('Erro ao recuperar sala:', membershipError);
        setModesReturnScreen(null);
        setScreen('modes');
        return;
      }

      if (membership?.room_id) {
        const { data: room, error: roomError } = await supabase
          .from('rooms')
          .select('id, code, status, host_id, game_mode')
          .eq('id', membership.room_id)
          .maybeSingle();

        if (!mounted) return;

        if (!roomError && room && room.status !== 'finished') {
          setActiveRoomId(room.id);
          setActiveCode(room.code);
          setHostId(room.host_id);
          setRoomStatus(room.status);
          if (room.game_mode && room.game_mode in GAME_MODES_MAP) {
            setSelectedGameMode(room.game_mode as GameModeId);
          }

          setScreen(room.status === 'playing' ? 'match' : 'lobby');
          return;
        }
      }

      setModesReturnScreen(null);
      setScreen('modes');
    }

    void checkSession();

    let authTimeout: number | undefined;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        window.clearTimeout(authTimeout);
        isRecoveryFlowRef.current = true;
        if (session?.user) {
          setCurrentUserId(session.user.id);
          void loadUserProfile(session.user);
        }
        setPassword('');
        setConfirmPassword('');
        setNotice('');
        setMode('recovery');
        setScreen('login');
        return;
      }

      if (event === 'SIGNED_IN' && session?.user) {
        if (isRecoveryFlowRef.current) {
          return;
        }

        window.clearTimeout(authTimeout);

        authTimeout = window.setTimeout(() => {
          if (!mounted || isRecoveryFlowRef.current) return;

          const user = session.user;
          setCurrentUserId(user.id);
          void loadUserProfile(user);
          setScreen((prev) => (prev === 'login' ? 'modes' : prev));
        }, 0);

        return;
      }

      if (event === 'SIGNED_OUT') {
        window.clearTimeout(authTimeout);
        isRecoveryFlowRef.current = false;

        setCurrentUserId('');
        setActiveRoomId('');
        setActiveCode('');
        setHostId('');
        setMembers([]);
        setIsReady(false);
        setRoomStatus('waiting');
        setSelectedGameMode('translation');
        setModesReturnScreen(null);

        setProfile({
          display_name: 'Jogador',
          avatar_url: null,
          username: '',
        });

        setProfileName('Jogador');
        setProfileUsername('');
        setProfileMenuOpen(false);
        setScreen('login');
        setMode('login');
      }
    });

    return () => {
      mounted = false;
      window.clearTimeout(authTimeout);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    function resetLoading() {
      if (document.visibilityState === 'visible') {
        setLoading(false);
      }
    }

    window.addEventListener('pageshow', resetLoading);
    window.addEventListener('focus', resetLoading);
    document.addEventListener('visibilitychange', resetLoading);

    return () => {
      window.removeEventListener('pageshow', resetLoading);
      window.removeEventListener('focus', resetLoading);
      document.removeEventListener('visibilitychange', resetLoading);
    };
  }, []);

  async function continueAfterEvaluation() {
    if (roundLoading || matchFinished) return;
    soundEffects.play('click');
    ignoredRoundRef.current = currentRound;
    await generateRound();
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice('');

    if (mode === 'forgot') {
      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        soundEffects.play('error');
        setNotice('Digite um e-mail válido para continuar.');
        return;
      }

      soundEffects.play('click');
      setLoading(true);

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(
          normalizedEmail,
          {
            redirectTo: window.location.origin,
          }
        );

        if (error) throw error;

        soundEffects.play('success');
        setNotice(
          'Enviamos um link de recuperação para o seu e-mail! Verifique sua caixa de entrada e a pasta de spam.'
        );
      } catch (error) {
        soundEffects.play('error');
        const message =
          error instanceof Error
            ? error.message
            : 'Não foi possível enviar o e-mail de recuperação.';
        setNotice(message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'recovery') {
      if (password.length < 6) {
        soundEffects.play('error');
        setNotice('Sua nova senha precisa ter pelo menos 6 caracteres.');
        return;
      }

      if (password !== confirmPassword) {
        soundEffects.play('error');
        setNotice('As senhas não coincidem.');
        return;
      }

      soundEffects.play('click');
      setLoading(true);

      try {
        const { data, error } = await supabase.auth.updateUser({ password });

        if (error) throw error;

        isRecoveryFlowRef.current = false;
        window.history.replaceState(null, '', window.location.pathname);

        if (data.user) {
          setCurrentUserId(data.user.id);
          void loadUserProfile(data.user);
        }

        soundEffects.play('success');
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        setModesReturnScreen(null);
        setScreen('modes');
        setNotice('');
      } catch (error) {
        soundEffects.play('error');
        const message =
          error instanceof Error
            ? error.message
            : 'Não foi possível atualizar sua senha.';
        setNotice(message);
      } finally {
        setLoading(false);
      }
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      soundEffects.play('error');
      setNotice('Digite um e-mail válido para continuar.');
      return;
    }

    if (password.length < 6) {
      soundEffects.play('error');
      setNotice('Sua senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        soundEffects.play('error');
        setNotice('Digite seu nome para continuar.');
        return;
      }

      if (password !== confirmPassword) {
        soundEffects.play('error');
        setNotice('As senhas não coincidem.');
        return;
      }
    }

    soundEffects.play('click');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              display_name: name.trim(),
            },
          },
        });

        if (error) throw error;

        soundEffects.play('success');
        if (data.session) {
          setModesReturnScreen(null);
          setScreen('modes');
          setNotice('');
        } else {
          setNotice(
            'Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) throw error;

        soundEffects.play('success');
        setModesReturnScreen(null);
        setScreen('modes');
        setNotice('');
      }
    } catch (error) {
      soundEffects.play('error');
      const message =
        error instanceof Error ? error.message : 'Ocorreu um erro na autenticação.';
      setNotice(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    setHintData(null);
    setHintPanelOpen(false);
    if (screen !== 'match' || !activeRoundId || !currentUserId) return;

    async function restoreHint() {
      const { data, error } = await supabase
        .from('match_round_hints')
        .select('level, penalty_points, hint_text')
        .eq('round_id', activeRoundId)
        .eq('player_id', currentUserId)
        .maybeSingle();
      if (error) console.error('Erro ao restaurar dica:', error);
      if (!cancelled && data) setHintData(data);
    }
    void restoreHint();
    return () => {
      cancelled = true;
    };
  }, [screen, activeRoundId, currentUserId]);

  async function generateRound() {
    if (!activeMatchId || roundLoading || matchFinished) return;

    soundEffects.play('submit');
    setRoundLoading(true);
    setNotice('');
    setRoundCompleted(false);
    setRoundEvaluation(null);
    setHintData(null);
    setHintPanelOpen(false);
    setUserAnswer('');
    setActiveRoundId('');
    setOriginalText('');
    setRoundReady(false);
    setResponseDeadlineAt(null);
    setRemainingSeconds(null);

    try {
      const { data, error } = await supabase.functions.invoke(
        'generate-round',
        {
          body: { match_id: activeMatchId },
        }
      );

      if (error) {
        let details = null;
        if (error.context instanceof Response) {
          details = await error.context.clone().text();
        }
        console.error('Erro detalhado ao gerar rodada:', {
          message: error.message,
          details,
        });
        throw error;
      }

      if (!data?.success || !data?.round_id || !data?.original_text) {
        throw new Error('Não foi possível carregar a rodada.');
      }

      setActiveRoundId(data.round_id);
      setRoundNumber(data.round_number);
      setCurrentRound(data.round_number);
      setOriginalText(data.original_text);
      setRoundReady(Boolean(data.round_ready));
      setResponseDeadlineAt(data.response_deadline_at ?? null);
    } catch (error) {
      soundEffects.play('error');
      console.error('Erro ao gerar rodada:', error);
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível gerar o desafio.'
      );
    } finally {
      setRoundLoading(false);
    }
  }

  async function submitAnswer() {
    if (
      !activeMatchId ||
      !activeRoundId ||
      !userAnswer.trim() ||
      answerLoading ||
      roundEvaluation
    ) {
      return;
    }

    soundEffects.play('submit');
    setAnswerLoading(true);
    setNotice('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'evaluate-answer',
        {
          body: {
            match_id: activeMatchId,
            round_id: activeRoundId,
            user_answer: userAnswer.trim(),
          },
        }
      );

      if (error) {
        const context = (error as any).context;
        if (context instanceof Response) {
          const details = await context.clone().json().catch(() => null);
          throw new Error(
            details?.error || 'Não foi possível avaliar sua resposta.'
          );
        }
        throw error;
      }

      if (!data?.success || !data?.evaluation) {
        throw new Error('A avaliação retornou um resultado inválido.');
      }

      setRoundEvaluation(data.evaluation);
      setRoundCompleted(Boolean(data.round_completed));
      setMatchFinished(Boolean(data.match_finished));
    } catch (error) {
      soundEffects.play('error');
      console.error('Erro ao enviar resposta:', error);
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível enviar sua resposta.'
      );
    } finally {
      setAnswerLoading(false);
    }
  }

  async function requestHint(level: 'simple' | 'medium' | 'extreme') {
    if (
      !activeMatchId ||
      !activeRoundId ||
      !roundReady ||
      roundEvaluation ||
      hintData ||
      hintLoading ||
      answerLoading ||
      remainingSeconds === null ||
      remainingSeconds <= 0
    ) {
      return;
    }

    soundEffects.play('click');
    setHintLoading(true);
    setNotice('');
    try {
      const { data, error } = await supabase.functions.invoke('generate-hint', {
        body: { match_id: activeMatchId, round_id: activeRoundId, level },
      });
      if (error) {
        const response = (error as any).context;
        const details =
          response instanceof Response
            ? await response.clone().json().catch(() => null)
            : null;
        throw new Error(details?.error || 'Não foi possível gerar a dica.');
      }
      if (!data?.success || !data.hint_text || !data.penalty_points) {
        throw new Error('Resposta de dica inválida.');
      }
      soundEffects.play('hint');
      setHintData({
        level: data.level,
        penalty_points: data.penalty_points,
        hint_text: data.hint_text,
      });
      setHintPanelOpen(false);
    } catch (error) {
      soundEffects.play('error');
      setNotice(error instanceof Error ? error.message : 'Erro ao solicitar dica.');
    } finally {
      setHintLoading(false);
    }
  }

  async function saveProfile() {
    if (!currentUserId) return;

    const trimmedName = profileName.trim();

    if (!trimmedName) {
      soundEffects.play('error');
      setProfileNotice('Digite um nome para continuar.');
      return;
    }

    if (trimmedName.length > 30) {
      soundEffects.play('error');
      setProfileNotice('O nome deve ter no máximo 30 caracteres.');
      return;
    }

    const normalizedUsername = profileUsername.trim().toLowerCase();

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(normalizedUsername)) {
      soundEffects.play('error');
      setProfileNotice(
        'O username deve ter entre 3 e 20 caracteres, usando apenas letras, números e _.'
      );
      return;
    }

    if (profileFile && !profileFile.type.startsWith('image/')) {
      soundEffects.play('error');
      setProfileNotice('Selecione um arquivo de imagem válido.');
      return;
    }

    if (profileFile && profileFile.size > 5 * 1024 * 1024) {
      soundEffects.play('error');
      setProfileNotice('A imagem deve ter no máximo 5 MB.');
      return;
    }

    soundEffects.play('click');
    setProfileSaving(true);
    setProfileNotice('');

    try {
      let avatarUrl = profile.avatar_url;

      if (profileFile) {
        const extension = profileFile.name.split('.').pop() || 'jpg';
        const filePath = `${currentUserId}/${Date.now()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, profileFile, {
            upsert: true,
            contentType: profileFile.type,
          });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        avatarUrl = data.publicUrl;
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: trimmedName,
          avatar_url: avatarUrl,
          username: normalizedUsername,
        })
        .eq('id', currentUserId);

      if (error) throw error;

      setProfile({
        display_name: trimmedName,
        avatar_url: avatarUrl,
        username: normalizedUsername,
      });

      soundEffects.play('success');
      setProfileFile(null);
      setProfileNotice('Perfil atualizado com sucesso!');
    } catch (error) {
      soundEffects.play('error');
      if (error instanceof Error && error.message.includes('23505')) {
        setProfileNotice('Esse username já está sendo utilizado.');
      } else if (
        error instanceof Error &&
        error.message.includes('profiles_username_format')
      ) {
        setProfileNotice('Formato de username inválido.');
      } else {
        setProfileNotice(
          error instanceof Error
            ? error.message
            : 'Não foi possível salvar seu perfil.'
        );
      }
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSignOut() {
    soundEffects.play('click');
    setProfileMenuOpen(false);
    const { error } = await supabase.auth.signOut();
    if (error) {
      soundEffects.play('error');
      setNotice('Não foi possível sair da conta.');
    }
  }

  async function createRoom(modeOverride?: GameModeId) {
    const modeToUse = modeOverride ?? selectedGameMode;
    setLoading(true);
    setNotice('');

    try {
      const { data, error } = await supabase.rpc('create_room', {
        p_game_mode: modeToUse,
      });

      if (error) throw error;

      const room = data as { room_id: string; code: string; game_mode?: GameModeId };

      soundEffects.play('createRoom');
      setActiveRoomId(room.room_id);
      setActiveCode(room.code);
      setSelectedGameMode(room.game_mode ?? modeToUse);
      setHostId(currentUserId);
      setIsReady(false);
      setMembers([]);
      setRoomStatus('waiting');

      setScreen('lobby');
      await refreshLobby(room.room_id);
    } catch (error) {
      soundEffects.play('error');
      console.error('Erro ao criar sala:', error);
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível criar a sala.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectModeFromScreen(chosenMode: GameModeId) {
    soundEffects.play('selectMode');
    setSelectedGameMode(chosenMode);
    setNotice('');

    if (modesReturnScreen === 'lobby' && activeRoomId && hostId === currentUserId) {
      setLoading(true);
      try {
        const { error } = await supabase.rpc('set_room_game_mode', {
          p_room_id: activeRoomId,
          p_game_mode: chosenMode,
        });
        if (error) throw error;
        await refreshLobby(activeRoomId);
        setModesReturnScreen(null);
        setScreen('lobby');
      } catch (error) {
        soundEffects.play('error');
        setNotice(
          error instanceof Error
            ? error.message
            : 'Não foi possível atualizar o modo da sala.'
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    await createRoom(chosenMode);
  }

  async function joinRoom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const code = roomCode.trim().toUpperCase();

    if (!/^FR-[A-Z0-9]{4}$/.test(code)) {
      soundEffects.play('error');
      setNotice('Digite um código válido. Exemplo: FR-8K29');
      return;
    }

    setLoading(true);
    setNotice('');

    try {
      const { data, error } = await supabase.rpc('join_room', {
        p_code: code,
      });

      if (error) throw error;

      const room = data as { room_id: string; code: string };

      soundEffects.play('joinRoom');
      setActiveRoomId(room.room_id);
      setActiveCode(room.code);
      setIsReady(false);
      setMembers([]);
      setRoomStatus('waiting');
      setScreen('lobby');

      await refreshLobby(room.room_id);
    } catch (error) {
      soundEffects.play('error');
      setNotice(
        error instanceof Error ? error.message : 'Não foi possível entrar na sala.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshLobby(roomId?: string) {
    const targetRoomId = roomId || activeRoomId;
    if (!targetRoomId) return;

    const { data: players, error } = await supabase.rpc(
      'get_room_members',
      { p_room_id: targetRoomId }
    );

    if (error) {
      console.error('Erro ao carregar jogadores:', error.message);
      return;
    }

    const playerIds = (players || []).map(
      (player: { user_id: string }) => player.user_id
    );

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .in('id', playerIds);

    if (profilesError) {
      console.error('Erro ao carregar perfis dos jogadores:', profilesError);
    }

    const updatedPlayers = (players || []).map((player: any) => {
      const playerProfile = profiles?.find(
        (profileItem) => profileItem.id === player.user_id
      );

      return {
        ...player,
        display_name:
          playerProfile?.display_name || player.display_name || 'Jogador',
        avatar_url:
          playerProfile?.avatar_url ?? player.avatar_url ?? null,
      };
    });

    setMembers(updatedPlayers);

    const myMembership = (players || []).find(
      (player: { user_id: string; is_ready: boolean }) =>
        player.user_id === currentUserId
    );

    setIsReady(myMembership?.is_ready ?? false);

    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('status, game_mode')
      .eq('id', targetRoomId)
      .maybeSingle();

    if (roomError) {
      console.error('Erro ao consultar status da sala:', roomError.message);
      return;
    }

    if (room) {
      setRoomStatus(room.status);
      if (room.game_mode && room.game_mode in GAME_MODES_MAP) {
        setSelectedGameMode(room.game_mode as GameModeId);
      }

      if (room.status === 'playing') {
        setScreen('match');
      }
    }
  }

  async function toggleReady() {
    if (!activeRoomId) return;

    const nextReady = !isReady;
    soundEffects.play(nextReady ? 'ready' : 'click');

    const { error } = await supabase.rpc('set_room_ready', {
      p_room_id: activeRoomId,
      p_is_ready: nextReady,
    });

    if (error) {
      soundEffects.play('error');
      console.error('Erro ao definir pronto:', error.message);
      setNotice(error.message);
      return;
    }

    await refreshLobby(activeRoomId);
  }

  async function startRoom() {
    if (!activeRoomId) return;

    setLoading(true);
    setNotice('');

    try {
      const { data, error } = await supabase.rpc('start_room', {
        p_room_id: activeRoomId,
      });

      if (error) throw error;

      if (!data?.match_id) {
        throw new Error('A partida foi iniciada, mas não recebemos seu ID.');
      }

      soundEffects.play('matchStart');
      setActiveMatchId(data.match_id);
      if (data.game_mode && data.game_mode in GAME_MODES_MAP) {
        setSelectedGameMode(data.game_mode as GameModeId);
      }
      setRoomStatus('playing');
      setScreen('match');
    } catch (error) {
      soundEffects.play('error');
      console.error('Erro ao iniciar partida:', error);
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível iniciar a partida.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function leaveRoom() {
    if (!activeRoomId) return;

    soundEffects.play('click');
    setLoading(true);

    try {
      const { error } = await supabase.rpc('leave_room', {
        p_room_id: activeRoomId,
      });

      if (error) throw error;

      setHostId('');
      setActiveRoomId('');
      setActiveCode('');
      setMembers([]);
      setIsReady(false);
      setRoomStatus('waiting');
      setModesReturnScreen(null);
      setScreen('modes');
      setNotice('');
    } catch (error) {
      soundEffects.play('error');
      setNotice(
        error instanceof Error ? error.message : 'Não foi possível sair da sala.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function chooseMatchLanguage(language: 'fr' | 'en') {
    if (!activeMatchId || languageLoading) return;

    soundEffects.play('selectLanguage');
    setLanguageLoading(true);
    setNotice('');

    try {
      const { data, error } = await supabase.rpc(
        'choose_match_language',
        {
          p_match_id: activeMatchId,
          p_language: language,
        }
      );

      if (error) throw error;

      setMatchLanguage(language);
      setLanguagesReady(Boolean(data?.both_selected));
    } catch (error) {
      soundEffects.play('error');
      console.error('Erro ao escolher idioma:', error);
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar seu idioma.'
      );
    } finally {
      setLanguageLoading(false);
    }
  }

  async function copyRoomCode() {
    try {
      await navigator.clipboard.writeText(activeCode);
      soundEffects.play('success');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      soundEffects.play('error');
      setNotice('Não foi possível copiar o código.');
    }
  }

  async function handleOAuthLogin(provider: 'google' | 'github') {
    soundEffects.play('click');
    setNotice('');
    setLoading(true);

    try {
      const options =
        provider === 'github'
          ? {
              redirectTo: window.location.origin,
              scopes: 'read:user user:email',
            }
          : {
              redirectTo: window.location.origin,
            };

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options,
      });

      if (error) {
        throw error;
      }
    } catch (error) {
      soundEffects.play('error');
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível iniciar a autenticação.';

      setNotice(message);
      setLoading(false);
    }
  }

  const opponentMember = members.find(
    (member) => member.user_id !== currentUserId
  );

  const evaluationTone = roundEvaluation
    ? roundEvaluation.was_timeout || roundEvaluation.score === 0
      ? 'is-wrong'
      : roundEvaluation.is_correct && roundEvaluation.score >= 8
        ? 'is-correct'
        : 'is-partial'
    : '';

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      {/* Topbar */}
      <header className="topbar">
        <a
          className="brand"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (currentUserId && screen !== 'match' && mode !== 'recovery') {
              soundEffects.play('click');
              setModesReturnScreen(null);
              setNotice('');
              setScreen('modes');
            }
          }}
        >
          <span className="brand-mark">
            <Globe2 size={19} />
          </span>
          <span>
            Maplle<span className="brand-accent">LR</span>
          </span>
        </a>

        <div className="topbar-actions">
          <button
            type="button"
            className="sound-toggle-button"
            onClick={() => setIsMuted(soundEffects.toggleMute())}
            aria-label={isMuted ? 'Ativar sons do site' : 'Silenciar sons do site'}
            title={isMuted ? 'Ativar sons' : 'Silenciar sons'}
          >
            {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          {currentUserId && screen !== 'login' && (
            <div className="profile-menu-container">
              <button
                className="profile-trigger"
                onClick={() => {
                  soundEffects.play('openProfile');
                  setProfileMenuOpen((open) => !open);
                }}
                type="button"
              >
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Foto de perfil" />
                ) : (
                  <UserRound size={20} />
                )}

                <span>{profile.display_name || 'Jogador'}</span>
                <ChevronDown size={16} />
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-info">
                    <strong>{profile.display_name || 'Jogador'}</strong>
                    <span>Minha conta</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.play('openProfile');
                      setProfileName(profile.display_name);
                      setProfileUsername(profile.username);
                      setProfileFile(null);
                      setProfileNotice('');
                      setProfileMenuOpen(false);

                      setProfileReturnScreen(
                        screen === 'match'
                          ? 'match'
                          : screen === 'lobby'
                            ? 'lobby'
                            : screen === 'rooms'
                              ? 'rooms'
                              : 'modes'
                      );

                      setScreen('profile');
                    }}
                  >
                    <UserRound size={17} />
                    Meu perfil
                  </button>

                  <button type="button" onClick={handleSignOut}>
                    <LogOut size={17} />
                    Sair da conta
                  </button>
                </div>
              )}
            </div>
          )}

          {screen === 'login' && (
            <div className="topbar-note">
              <i /> SUA PRÓXIMA FASE COMEÇA AQUI
            </div>
          )}
        </div>
      </header>

      {/* Seção Principal */}
      {screen === 'login' && (
        <section className="hero">
          <div className="intro">
            <div className="eyebrow">
              <Sparkles size={15} /> APRENDER PODE SER UMA AVENTURA
            </div>
            <h1>
              Seu próximo idioma.
              <br />
              <span>Sua próxima conquista.</span>
            </h1>
            <p className="intro-copy">
              Entre no MaplleLR e transforme cada aprendizado em um desafio. Pratique,
              evolua e descubra até onde você consegue chegar.
            </p>

            <div className="feature-row">
              <div className="feature-icon">
                <Globe2 size={19} />
              </div>
              <div>
                <strong>Aprenda no seu ritmo</strong>
                <span>Avance etapa por etapa, sem perder a diversão.</span>
              </div>
            </div>

            <div className="feature-row">
              <div className="feature-icon gold">
                <Sparkles size={19} />
              </div>
              <div>
                <strong>Jogue para evoluir</strong>
                <span>Desafios que transformam prática em progresso.</span>
              </div>
            </div>

            <div className="mascot-wrap">
              <div className="mascot-halo" />
              <Maplle reaction={notice ? 'miss' : 'idle'} />
              <span className="mascot-caption">
                Maplle <i>✦</i> seu guia nessa jornada
              </span>
            </div>
          </div>

          <div className="login-side">
            <div className="login-card">
              <div className="card-kicker">BEM-VINDO AO MAPPLLR</div>
              <h2>
                {mode === 'login'
                  ? 'Vamos começar?'
                  : mode === 'signup'
                    ? 'Crie sua conta'
                    : mode === 'forgot'
                      ? 'Recuperar senha'
                      : 'Definir nova senha'}
              </h2>
              <p className="card-subtitle">
                {mode === 'login'
                  ? 'Entre na sua conta e continue de onde parou.'
                  : mode === 'signup'
                    ? 'Dê o primeiro passo na sua jornada.'
                    : mode === 'forgot'
                      ? 'Digite seu e-mail para receber o link de redefinição.'
                      : 'Escolha uma nova senha para acessar sua conta.'}
              </p>

              {(mode === 'login' || mode === 'signup') && (
                <>
                  <div className="social-buttons">
                    <button
                      className="google-button"
                      type="button"
                      onClick={() => handleOAuthLogin('google')}
                      disabled={loading}
                    >
                      <b className="google-g">G</b>
                      <span>Google</span>
                    </button>

                    <button
                      className="google-button github-button"
                      type="button"
                      onClick={() => handleOAuthLogin('github')}
                      disabled={loading}
                    >
                      <Github size={17} />
                      <span>GitHub</span>
                    </button>
                  </div>
                  <div className="separator">
                    <span />
                    ou entre com seu e-mail
                    <span />
                  </div>
                </>
              )}

              <form onSubmit={submit}>
                {mode === 'signup' && (
                  <>
                    <label htmlFor="name">Nome</label>
                    <div className="input-wrap">
                      <UserRound size={18} />
                      <input
                        id="name"
                        type="text"
                        placeholder="Como devemos chamar você?"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                  </>
                )}

                {mode !== 'recovery' && (
                  <>
                    <label htmlFor="email">E-mail</label>
                    <div className="input-wrap">
                      <Mail size={18} />
                      <input
                        id="email"
                        type="email"
                        placeholder="voce@exemplo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </>
                )}

                {mode !== 'forgot' && (
                  <>
                    <div className="password-label">
                      <label htmlFor="password">
                        {mode === 'recovery' ? 'Nova senha' : 'Senha'}
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          className="forgot"
                          onClick={() => {
                            soundEffects.play('click');
                            setMode('forgot');
                            setNotice('');
                            setPassword('');
                            setConfirmPassword('');
                          }}
                        >
                          Esqueceu a senha?
                        </button>
                      )}
                    </div>

                    <div className="input-wrap">
                      <LockKeyhole size={18} />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Pelo menos 6 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        className="eye-button"
                        type="button"
                        aria-label="Mostrar ou ocultar senha"
                        onClick={() => {
                          soundEffects.play('click');
                          setShowPassword((prev) => !prev);
                        }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </>
                )}

                {(mode === 'signup' || mode === 'recovery') && (
                  <>
                    <label htmlFor="confirm-password">
                      {mode === 'recovery'
                        ? 'Confirmar nova senha'
                        : 'Confirmar senha'}
                    </label>
                    <div className="input-wrap">
                      <LockKeyhole size={18} />
                      <input
                        id="confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Digite sua senha novamente"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </>
                )}

                <button
                  className="submit-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? 'Aguarde...'
                    : mode === 'login'
                      ? 'Entrar na minha conta'
                      : mode === 'signup'
                        ? 'Criar minha conta'
                        : mode === 'forgot'
                          ? 'Enviar link de recuperação'
                          : 'Salvar nova senha'}
                  {!loading && <ArrowRight size={18} />}
                </button>
              </form>

              {notice && (
                <div className="notice" role="status">
                  {notice}
                </div>
              )}

              <p className="switch-mode">
                {mode === 'forgot' || mode === 'recovery' ? (
                  <>
                    Lembrou sua senha?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.play('click');
                        isRecoveryFlowRef.current = false;
                        setMode('login');
                        setNotice('');
                        setPassword('');
                        setConfirmPassword('');
                      }}
                    >
                      Voltar para o login
                    </button>
                  </>
                ) : (
                  <>
                    {mode === 'login'
                      ? 'Ainda não tem uma conta?'
                      : 'Já tem uma conta?'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.play('click');
                        setMode(mode === 'login' ? 'signup' : 'login');
                        setNotice('');
                        setName('');
                        setConfirmPassword('');
                        setPassword('');
                      }}
                    >
                      {mode === 'login' ? 'Criar conta' : 'Fazer login'}
                    </button>
                  </>
                )}
              </p>

              <p className="terms">
                Ao continuar, você concorda com nossos{' '}
                <a href="#termos">Termos de uso</a> e{' '}
                <a href="#privacidade">Política de privacidade</a>.
              </p>
            </div>

            <div className="bottom-note">
              <span>✦</span> Aprender. Competir. Evoluir.
              <span className="beyond-note">Feito para quem quer ir além.</span>
            </div>
          </div>
        </section>
      )}

      {screen === 'modes' && (
        <section className="workspace modes-workspace">
          <header className="modes-compact-header">
            <div className="modes-compact-title">
              {modesReturnScreen && (
                <button
                  type="button"
                  className="back-link modes-back-link"
                  onClick={() => {
                    soundEffects.play('click');
                    const target = modesReturnScreen;
                    setModesReturnScreen(null);
                    setNotice('');
                    setScreen(target);
                  }}
                >
                  <ArrowLeft size={15} />
                  {modesReturnScreen === 'lobby'
                    ? 'Voltar para a sala'
                    : 'Voltar para Central de Partidas'}
                </button>
              )}

              <div className="eyebrow">
                <Layers size={14} />
                MODOS DE JOGO • MAPLLE LEARN
              </div>

              <h1>
                Escolha seu <span>desafio.</span>
              </h1>
            </div>

            {modesReturnScreen !== 'lobby' && (
              <div className="modes-header-actions">
                <button
                  type="button"
                  className="modes-nav-button"
                  onClick={() => {
                    soundEffects.play('click');
                    setNotice('');
                    setScreen('rooms');
                  }}
                >
                  <DoorOpen size={16} />
                  Entrar / Criar sala
                </button>

                <button
                  type="button"
                  className="friends-open-button"
                  onClick={() => {
                    soundEffects.play('click');
                    setFriendsReturnScreen('modes');
                    setScreen('friends');
                  }}
                >
                  <Users size={16} />
                  Meus amigos
                </button>
              </div>
            )}
          </header>

          {notice && (
            <div className="notice modes-notice" role="status">
              {notice}
            </div>
          )}

          <div className="modes-grid">
            {GAME_MODES.map((gameMode) => {
              const isSelected = selectedGameMode === gameMode.id;

              return (
                <article
                  key={gameMode.id}
                  className={`mode-card is-${gameMode.accent} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  onMouseEnter={() => soundEffects.play('hover')}
                  onClick={() => {
                    if (selectedGameMode !== gameMode.id) {
                      soundEffects.play('selectMode');
                      setSelectedGameMode(gameMode.id);
                    }
                  }}
                >
                  <div className="mode-card-banner">
                    <div className="mode-card-media">
                      <img
                        src={gameMode.imageUrl}
                        alt={gameMode.title}
                        loading="lazy"
                      />
                      <div className="mode-card-banner-fade" />
                    </div>

                    <span className={`mode-badge is-${gameMode.accent}`}>
                      {gameMode.badge}
                    </span>

                    <div className={`mode-card-icon is-${gameMode.accent}`}>
                      {renderModeIcon(gameMode.id, 18)}
                    </div>
                  </div>

                  <div className="mode-card-body">
                    <h2>{gameMode.title}</h2>
                    <p className="mode-tagline">{gameMode.tagline}</p>
                    <p className="mode-description">{gameMode.description}</p>

                    <div className="mode-example">
                      <span>EXEMPLO DE RODADA</span>
                      <p className="mode-example-prompt">
                        {gameMode.examplePrompt}
                      </p>
                      <small>
                        <strong>Resposta:</strong> {gameMode.exampleAnswer}
                      </small>
                    </div>

                    <div className="mode-specs-inline">
                      <span>
                        <Clock size={13} /> {gameMode.roundsLabel}
                      </span>
                      <span>•</span>
                      <span>
                        <Sparkles size={13} /> {gameMode.scoringLabel}
                      </span>
                    </div>

                    <div
                      className={`mode-live-users ${
                        modeUserCounts[gameMode.id] > 0 ? 'has-players' : 'is-empty'
                      }`}
                      role="status"
                      aria-live="polite"
                    >
                      <span className="mode-live-dot" aria-hidden="true" />
                      {formatActivePlayers(modeUserCounts[gameMode.id] ?? 0)}
                    </div>

                    <button
                      type="button"
                      className={`submit-button mode-select-button ${
                        gameMode.accent === 'gold'
                          ? 'secondary-submit'
                          : gameMode.accent === 'green'
                            ? 'green-submit'
                            : ''
                      }`}
                      disabled={loading}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleSelectModeFromScreen(gameMode.id);
                      }}
                    >
                      {isSelected ? <CheckCircle2 size={16} /> : null}
                      {loading && isSelected
                        ? 'Preparando...'
                        : modesReturnScreen === 'lobby'
                          ? 'Aplicar modo na sala'
                          : 'Jogar este modo'}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {screen === 'profile' && (
        <section className="workspace profile-workspace">
          <button
            className="back-link"
            onClick={() => {
              soundEffects.play('click');
              setScreen(profileReturnScreen);
              setProfileNotice('');
            }}
          >
            <ArrowLeft size={16} />
            {profileReturnScreen === 'match'
              ? 'Voltar à partida'
              : profileReturnScreen === 'lobby'
                ? 'Voltar à sala'
                : profileReturnScreen === 'rooms'
                  ? 'Voltar às salas'
                  : 'Voltar aos modos'}
          </button>

          <div className="profile-card">
            <div className="eyebrow">
              <UserRound size={16} />
              SUA CONTA
            </div>

            <h1>
              Meu <span>perfil.</span>
            </h1>

            <p className="intro-copy">
              Personalize sua identidade no Maplle Learn.
            </p>

            <div className="profile-avatar-editor">
              {profilePreviewUrl ? (
                <img src={profilePreviewUrl} alt="Prévia da nova foto" />
              ) : profile.avatar_url ? (
                <img src={profile.avatar_url} alt="Foto atual" />
              ) : (
                <UserRound size={48} />
              )}

              <label
                className="avatar-upload-button"
                onClick={() => soundEffects.play('click')}
              >
                <Camera size={17} />
                Alterar foto
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setProfileFile(e.target.files?.[0] || null)}
                  hidden
                />
              </label>
            </div>

            <div className="profile-field">
              <label htmlFor="profile-name">Nome de exibição</label>
              <input
                id="profile-name"
                value={profileName}
                maxLength={30}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Como deseja aparecer no jogo?"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-username">Username</label>
              <input
                id="profile-username"
                value={profileUsername}
                maxLength={20}
                onChange={(e) =>
                  setProfileUsername(
                    e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase()
                  )
                }
                placeholder="Ex: breno_123"
              />
              <small>Seu identificador para encontrar e adicionar amigos.</small>
            </div>

            <button
              className="submit-button"
              onClick={saveProfile}
              disabled={profileSaving}
            >
              <Save size={17} />
              {profileSaving ? 'Salvando...' : 'Salvar alterações'}
            </button>

            {profileNotice && (
              <div className="notice" role="status">
                {profileNotice}
              </div>
            )}
          </div>
        </section>
      )}

      {screen === 'rooms' && (
        <section className="workspace">
          <div className="rooms-toolbar">
            {activeRoomId ? (
              <button
                className="back-link"
                onClick={leaveRoom}
                disabled={loading}
              >
                <ArrowLeft size={16} />
                Sair da sala
              </button>
            ) : (
              <button
                className="back-link"
                onClick={() => {
                  soundEffects.play('click');
                  setModesReturnScreen(null);
                  setNotice('');
                  setScreen('modes');
                }}
              >
                <ArrowLeft size={16} />
                Voltar aos modos
              </button>
            )}

            <div className="rooms-toolbar-actions">
              <button
                type="button"
                className="modes-open-button"
                onClick={() => {
                  soundEffects.play('click');
                  setModesReturnScreen('rooms');
                  setNotice('');
                  setScreen('modes');
                }}
              >
                <Layers size={17} />
                Modos de jogo ({GAME_MODES.length})
              </button>

              <button
                type="button"
                className="friends-open-button"
                onClick={() => {
                  soundEffects.play('click');
                  setFriendsReturnScreen('rooms');
                  setScreen('friends');
                }}
              >
                <Users size={17} />
                Meus amigos
              </button>
            </div>
          </div>

          <div className="workspace-heading">
            <div className="eyebrow">
              <Gamepad2 size={15} />
              CENTRAL DE PARTIDAS
            </div>

            <h1>
              Hora de <span>jogar.</span>
            </h1>

            <p className="intro-copy">
              Escolha entre os 3 modos de duelo, crie uma sala privada ou entre
              em uma partida com código.
            </p>
          </div>

          <div className="room-options">
            <article className="option-card">
              <div className="option-icon">
                <Plus size={24} />
              </div>

              <span className="card-kicker">VOCÊ É O ANFITRIÃO</span>

              <h2>Criar uma sala</h2>

              <p>
                Gere um código exclusivo no modo selecionado e espere seu
                adversário entrar para duelar.
              </p>

              <div className="selected-mode-banner">
                <div className="selected-mode-preview">
                  <img
                    src={activeModeConfig.imageUrl}
                    alt={activeModeConfig.title}
                  />
                  <div className="selected-mode-info">
                    <span>MODO SELECIONADO</span>
                    <strong>{activeModeConfig.title}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="change-mode-link"
                  onClick={() => {
                    soundEffects.play('click');
                    setModesReturnScreen('rooms');
                    setNotice('');
                    setScreen('modes');
                  }}
                >
                  Ver todos os modos
                </button>
              </div>

              <div className="option-meta">
                <Users size={16} />
                Até 2 jogadores • Sala privada
              </div>

              <button
                className="submit-button"
                onClick={() => void createRoom()}
                disabled={loading}
              >
                {loading ? 'Criando sala...' : 'Criar sala'}
                <ArrowRight size={18} />
              </button>
            </article>

            <article className="option-card join-card">
              <div className="option-icon join-icon">
                <DoorOpen size={24} />
              </div>

              <span className="card-kicker">JÁ TEM UM CONVITE?</span>

              <h2>Entrar em uma sala</h2>

              <p>
                Insira o código que seu amigo compartilhou com você. O modo da
                partida segue a escolha do anfitrião.
              </p>

              <form onSubmit={joinRoom}>
                <label htmlFor="room-code">Código da sala</label>

                <div className="input-wrap">
                  <input
                    id="room-code"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="FR-8K29"
                    maxLength={7}
                  />
                </div>

                <button
                  className="submit-button secondary-submit"
                  type="submit"
                  disabled={loading}
                >
                  Entrar na sala
                  <ArrowRight size={18} />
                </button>
              </form>

              {notice && (
                <div className="notice" role="status">
                  {notice}
                </div>
              )}
            </article>
          </div>
        </section>
      )}

      {screen === 'friends' && (
        <FriendsPanel
          currentUserId={currentUserId}
          onBack={() => {
            soundEffects.play('click');
            setScreen(friendsReturnScreen);
          }}
        />
      )}

      {screen === 'lobby' && (
        <section className="workspace lobby-workspace">
          <button
            className="back-link"
            onClick={leaveRoom}
            disabled={loading}
          >
            <ArrowLeft size={16} />
            {loading ? 'Saindo da sala...' : 'Sair da sala'}
          </button>

          <div className="lobby-title">
            <div className="eyebrow">
              <Sparkles size={15} />
              SALA DE DUELO
            </div>

            <h1>
              Prepare-se para o <span>desafio.</span>
            </h1>

            <p className="intro-copy">
              A partida começa quando os dois jogadores estiverem na sala.
            </p>
          </div>

          <div className="lobby-card">
            {notice && (
              <div className="notice" role="status">
                {notice}
              </div>
            )}

            <div className="lobby-topline">
              <span className="live-dot" />
              SALA PRIVADA

              <span className="waiting-label">
                {roomStatus === 'playing'
                  ? 'PARTIDA INICIADA'
                  : members.length === 2
                    ? 'DOIS JOGADORES'
                    : 'AGUARDANDO JOGADOR'}
              </span>
            </div>

            <div className="players">
              {[0, 1].map((index) => {
                const player = members[index];
                const isMe = player?.user_id === currentUserId;
                const isHost = player?.user_id === hostId;

                return (
                  <React.Fragment key={index}>
                    {index === 1 && <div className="versus">VS</div>}

                    <div
                      className={`player-slot ${
                        player?.is_ready ? 'player-ready' : ''
                      }`}
                    >
                      {!player ? (
                        <button
                          type="button"
                          className="avatar-circle empty-avatar invitable-avatar"
                          onClick={() => void openInviteModal()}
                          title="Convidar amigo para a sala"
                          aria-label="Convidar amigo para a sala"
                        >
                          <UserRound size={27} />
                          <span className="avatar-plus-badge">
                            <Plus size={13} strokeWidth={3} />
                          </span>
                        </button>
                      ) : (
                        <div className="avatar-circle">
                          {player.avatar_url ? (
                            <img
                              src={player.avatar_url}
                              alt={`Foto de ${player.display_name}`}
                              className="player-avatar-image"
                            />
                          ) : isHost ? (
                            <Crown size={29} />
                          ) : (
                            <UserRound size={27} />
                          )}
                        </div>
                      )}

                      <strong>
                        {player ? player.display_name : 'Aguardando...'}
                      </strong>

                      <span>
                        {!player
                          ? 'Compartilhe o código'
                          : isMe
                            ? 'Você'
                            : isHost
                              ? 'Anfitrião'
                              : 'Adversário'}
                      </span>

                      <em className={!player ? 'waiting-pill' : ''}>
                        {!player
                          ? 'Vaga disponível'
                          : player.is_ready
                            ? 'Pronto'
                            : 'Aguardando'}
                      </em>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="room-code-panel">
              <div>
                <span className="card-kicker">CÓDIGO DA SALA</span>
                <div className="room-code">{activeCode}</div>
              </div>

              <button className="copy-button" onClick={copyRoomCode}>
                <Copy size={17} />
                {copied ? 'Copiado!' : 'Copiar código'}
              </button>
            </div>

            <div className="match-settings">
              <div>
                <span>IDIOMA</span>
                <strong>Francês | Inglês</strong>
              </div>

              <div>
                <span>MODO</span>
                <strong>{activeModeConfig.title}</strong>
                {hostId === currentUserId && roomStatus === 'waiting' && (
                  <button
                    type="button"
                    className="lobby-change-mode"
                    onClick={() => {
                      soundEffects.play('click');
                      setModesReturnScreen('lobby');
                      setScreen('modes');
                    }}
                  >
                    Alterar modo
                  </button>
                )}
              </div>

              <div>
                <span>JOGADORES</span>
                <strong>2 participantes</strong>
              </div>
            </div>

            {roomStatus === 'waiting' && (
              <>
                <button
                  className="start-button"
                  onClick={toggleReady}
                  disabled={loading || members.length === 0}
                  style={{
                    background: isReady ? '#397c63' : undefined,
                    cursor: loading ? 'wait' : 'pointer',
                  }}
                >
                  <Sparkles size={17} />
                  {loading
                    ? 'Aguarde...'
                    : isReady
                      ? 'Cancelar pronto'
                      : 'Estou pronto'}
                </button>

                {hostId === currentUserId && (
                  <button
                    className="submit-button"
                    onClick={startRoom}
                    disabled={
                      loading ||
                      members.length !== 2 ||
                      !members.every((member) => member.is_ready)
                    }
                  >
                    <Gamepad2 size={17} />
                    Iniciar partida
                  </button>
                )}

                <p className="lobby-footnote">
                  {members.length !== 2
                    ? 'Aguardando o segundo jogador.'
                    : members.every((member) => member.is_ready)
                      ? 'Os dois jogadores estão prontos!'
                      : 'Aguardando os jogadores ficarem prontos.'}
                </p>
              </>
            )}

            {roomStatus === 'playing' && (
              <div className="notice">
                <Sparkles size={16} />
                Partida iniciada! Entrando na arena...
              </div>
            )}
          </div>
        </section>
      )}

      {screen === 'match' && (
        <section className="workspace match-workspace">
          {/* Barra superior compacta da Arena */}
          <div className="match-arena-topbar">
            <div className="eyebrow">
              <Gamepad2 size={14} />
              PARTIDA EM ANDAMENTO • {activeModeConfig.title.toUpperCase()}
            </div>

            {(activeRoundId || roundEvaluation) && (
              <span className="arena-round-pill">
                RODADA {roundNumber} / {totalRounds}
              </span>
            )}
          </div>

          <div className="match-card">
            {/* HUD Competitivo Horizontal: Jogador 1 vs Cronômetro vs Jogador 2 */}
            <div className="match-hud">
              <div className="match-hud-player is-me">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Seu avatar" />
                ) : (
                  <UserRound size={22} />
                )}

                <div className="match-hud-identity">
                  <strong>{profile.display_name}</strong>
                  <span>
                    Você
                    {matchLanguage
                      ? ` • ${matchLanguage === 'fr' ? '🇫🇷 FR' : '🇬🇧 EN'}`
                      : ''}
                  </span>
                </div>

                <div className="match-hud-score">
                  <span>PTS</span>
                  <strong>{myScore}</strong>
                </div>
              </div>

              <div className="match-hud-center">
                {remainingSeconds !== null && roundReady && !roundEvaluation ? (
                  <RoundTimer
                    remaining={remainingSeconds}
                    total={timerTotalRef.current.total}
                    compact
                  />
                ) : (
                  <span className="match-hud-vs">VS</span>
                )}
              </div>

              <div className="match-hud-player is-opponent">
                <div className="match-hud-score">
                  <span>PTS</span>
                  <strong>{opponentScore}</strong>
                </div>

                <div className="match-hud-identity">
                  <strong>{opponentMember?.display_name || 'Adversário'}</strong>
                  <span>
                    Adversário
                    {opponentLanguage
                      ? ` • ${opponentLanguage === 'fr' ? '🇫🇷 FR' : '🇬🇧 EN'}`
                      : ''}
                  </span>
                </div>

                {opponentMember?.avatar_url ? (
                  <img
                    src={opponentMember.avatar_url}
                    alt="Avatar do adversário"
                  />
                ) : (
                  <UserRound size={22} />
                )}
              </div>
            </div>

            {/* Área Principal do Desafio */}
            <div className="match-challenge">
              {!languagesReady ? (
                <div className="match-setup-stage">
                  <div className="eyebrow">
                    <Sparkles size={15} />
                    CONFIGURAÇÃO DO DUELO • {activeModeConfig.title.toUpperCase()}
                  </div>

                  <h2>Qual idioma você quer praticar?</h2>

                  <p>
                    Escolha seu idioma. Seu adversário pode escolher francês ou
                    inglês livremente.
                  </p>

                  <div className="language-options">
                    <button
                      type="button"
                      className={`language-option ${
                        matchLanguage === 'en' ? 'selected' : ''
                      }`}
                      onClick={() => chooseMatchLanguage('en')}
                      disabled={languageLoading}
                    >
                      <span>🇬🇧</span>
                      <strong>Inglês</strong>
                      <small>English</small>
                    </button>

                    <button
                      type="button"
                      className={`language-option ${
                        matchLanguage === 'fr' ? 'selected' : ''
                      }`}
                      onClick={() => chooseMatchLanguage('fr')}
                      disabled={languageLoading}
                    >
                      <span>🇫🇷</span>
                      <strong>Francês</strong>
                      <small>Français</small>
                    </button>
                  </div>

                  {languageLoading && (
                    <p className="language-status">Salvando sua escolha...</p>
                  )}

                  {matchLanguage && !opponentLanguage && (
                    <div className="match-waiting">
                      <span className="waiting-indicator" />
                      Aguardando seu adversário escolher o idioma...
                    </div>
                  )}

                  <div className="match-mascot compact-mascot">
                    <Maplle reaction={matchLanguage ? 'win' : 'idle'} />
                  </div>
                </div>
              ) : (
                <>
                  {!activeRoundId && !roundEvaluation && (
                    <div className="match-ready-stage">
                      <div className="eyebrow">
                        <Sparkles size={15} />
                        {activeModeConfig.challengeEyebrow}
                      </div>

                      <h2>Prepare-se para jogar! 🎯</h2>

                      <p>
                        Modo ativo: <strong>{activeModeConfig.title}</strong>.
                        Cada jogador recebe seu próprio desafio e as respostas
                        acontecem simultaneamente!
                      </p>

                      <button
                        type="button"
                        className="match-action-button"
                        onClick={generateRound}
                        disabled={roundLoading || matchFinished}
                      >
                        {roundLoading
                          ? 'Preparando desafio...'
                          : currentRound === 0
                            ? 'Começar desafio'
                            : 'Começar próxima rodada'}
                        <ArrowRight size={17} />
                      </button>

                      <div className="match-mascot compact-mascot">
                        <Maplle reaction={roundLoading ? 'win' : 'idle'} />
                      </div>
                    </div>
                  )}

                  {(activeRoundId || roundEvaluation) && (
                    <div className="match-active-stage">
                      <div className="challenge-head-row">
                        <div>
                          <div className="eyebrow">
                            <Sparkles size={14} />
                            {activeModeConfig.challengeEyebrow}
                          </div>
                          <h2>{activeModeConfig.challengeHeading}</h2>
                        </div>

                        {roundReady && !roundEvaluation && (
                          <button
                            type="button"
                            className="hint-trigger"
                            aria-expanded={hintPanelOpen}
                            onClick={() => {
                              soundEffects.play('click');
                              setHintPanelOpen((open) => !open);
                            }}
                            disabled={
                              hintLoading ||
                              answerLoading ||
                              remainingSeconds === 0 ||
                              Boolean(hintData)
                            }
                          >
                            <Lightbulb size={16} />
                            {hintLoading
                              ? 'Gerando dica...'
                              : hintData
                                ? 'Dica utilizada'
                                : 'Dica da IA'}
                            {!hintData && <ChevronDown size={15} />}
                          </button>
                        )}
                      </div>

                      {activeModeConfig.challengeSubheading && !roundEvaluation && (
                        <p className="mode-challenge-helper">
                          {activeModeConfig.challengeSubheading}
                        </p>
                      )}

                      <div className="round-original-text">{originalText}</div>

                      {roundReady && !roundEvaluation && hintData && (
                        <div className="hint-message" role="status">
                          <div className="hint-message-head">
                            <strong>💡 Dica da IA</strong>
                            <small>
                              −{hintData.penalty_points}{' '}
                              {hintData.penalty_points === 1 ? 'ponto' : 'pontos'}
                            </small>
                          </div>
                          <p>{hintData.hint_text}</p>
                        </div>
                      )}

                      {roundReady &&
                        !roundEvaluation &&
                        !hintData &&
                        hintPanelOpen && (
                          <div className="hint-options">
                            <button
                              type="button"
                              onClick={() => void requestHint('simple')}
                              disabled={hintLoading}
                            >
                              <strong>💡 Simples</strong>
                              <span>Orientação leve</span>
                              <small>−1 pt</small>
                            </button>
                            <button
                              type="button"
                              onClick={() => void requestHint('medium')}
                              disabled={hintLoading}
                            >
                              <strong>🧠 Média</strong>
                              <span>Vocabulário / gramática</span>
                              <small>−3 pts</small>
                            </button>
                            <button
                              type="button"
                              onClick={() => void requestHint('extreme')}
                              disabled={hintLoading}
                            >
                              <strong>✨ Extrema</strong>
                              <span>Ajuda detalhada</span>
                              <small>−5 pts</small>
                            </button>
                          </div>
                        )}

                      {!roundReady && !roundEvaluation && (
                        <div className="match-waiting">
                          <span className="waiting-indicator" />
                          <p>
                            Aguardando seu adversário gerar o desafio. O
                            cronômetro começará quando os dois estiverem
                            prontos.
                          </p>
                        </div>
                      )}

                      {roundReady && !roundEvaluation && (
                        <div className="answer-composer">
                          <textarea
                            className="translation-input"
                            value={userAnswer}
                            onChange={(event) =>
                              setUserAnswer(event.target.value)
                            }
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault();
                                void submitAnswer();
                              }
                            }}
                            placeholder={activeModeConfig.inputPlaceholder}
                            disabled={
                              answerLoading ||
                              hintLoading ||
                              remainingSeconds === 0
                            }
                            rows={2}
                          />

                          <div className="answer-composer-footer">
                            <span className="composer-shortcut-hint">
                              Pressione <strong>Enter</strong> para enviar •{' '}
                              <strong>Shift + Enter</strong> para quebrar linha
                            </span>

                            <button
                              type="button"
                              className="match-action-button"
                              onClick={submitAnswer}
                              disabled={
                                answerLoading ||
                                hintLoading ||
                                !userAnswer.trim() ||
                                remainingSeconds === 0
                              }
                            >
                              {answerLoading
                                ? 'Avaliando...'
                                : 'Enviar resposta'}
                              {!answerLoading && <ArrowRight size={17} />}
                            </button>
                          </div>
                        </div>
                      )}

                      {roundEvaluation && (
                        <div className={`round-result ${evaluationTone}`}>
                          <div className="round-result-header">
                            <div className="round-result-title-group">
                              <h2>
                                {roundEvaluation.was_timeout
                                  ? 'Tempo esgotado! ⏱️'
                                  : roundEvaluation.is_correct
                                    ? 'Muito bem! 🎉'
                                    : 'Vamos aprender juntos!'}
                              </h2>
                              <p>{roundEvaluation.feedback}</p>
                            </div>

                            <div className="round-result-score-box">
                              <div className="round-result-score">
                                {roundEvaluation.score}/10
                              </div>
                              {hintData && (
                                <small className="hint-penalty-note">
                                  Dica: −{hintData.penalty_points} pts
                                </small>
                              )}
                            </div>
                          </div>

                          <div className="result-comparison-grid">
                            <div className="result-block is-answer">
                              <strong>{activeModeConfig.answerLabel}</strong>
                              <p>
                                {roundEvaluation.was_timeout
                                  ? 'Você não enviou uma resposta a tempo.'
                                  : userAnswer}
                              </p>
                            </div>

                            <div className="result-block is-correction">
                              <strong>{activeModeConfig.correctionLabel}</strong>
                              <p>{roundEvaluation.corrected_answer}</p>
                            </div>
                          </div>

                          <div className="result-block is-explanation">
                            <strong>{activeModeConfig.explanationLabel}</strong>
                            <p>{roundEvaluation.grammar_explanation}</p>
                          </div>

                          {roundEvaluation.alternative_translations.length >
                            0 && (
                            <div className="result-block is-alternatives">
                              <strong>
                                {activeModeConfig.alternativesLabel}
                              </strong>
                              <ul>
                                {roundEvaluation.alternative_translations.map(
                                  (translation, index) => (
                                    <li key={index}>{translation}</li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}

                          {matchFinished ? (
                            <div className="match-waiting">
                              <Sparkles size={18} />
                              Calculando resultados finais...
                            </div>
                          ) : roundCompleted ? (
                            <div className="match-next-turn">
                              <span>
                                Os dois jogadores concluíram a rodada!
                              </span>

                              <button
                                type="button"
                                className="match-action-button"
                                onClick={continueAfterEvaluation}
                              >
                                Próxima rodada
                                <ArrowRight size={17} />
                              </button>
                            </div>
                          ) : (
                            <div className="match-waiting">
                              <span className="waiting-indicator" />
                              Aguardando o adversário concluir a rodada...
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {notice && <p className="error-message">{notice}</p>}
            </div>
          </div>

          {matchFinished && (
            <VictoryScreen
              myScore={myScore}
              opponentScore={opponentScore}
              opponentName={opponentMember?.display_name || 'Adversário'}
              onLeave={leaveRoom}
            />
          )}
        </section>
      )}

      {/* Modal de Convite de Amigos na Sala */}
      {inviteModalOpen && screen === 'lobby' && (
        <div
          className="invite-modal-backdrop"
          onClick={() => setInviteModalOpen(false)}
        >
          <div
            className="invite-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-modal-title"
          >
            <div className="invite-modal-header">
              <div>
                <span className="card-kicker">
                  SALA {activeCode} • {activeModeConfig.title.toUpperCase()}
                </span>
                <h2 id="invite-modal-title">Convidar amigo</h2>
              </div>

              <button
                type="button"
                className="invite-modal-close"
                onClick={() => setInviteModalOpen(false)}
                aria-label="Fechar janela de convite"
              >
                <X size={18} />
              </button>
            </div>

            <div className="input-wrap invite-search-wrap">
              <Search size={16} />
              <input
                type="text"
                value={inviteSearch}
                onChange={(e) => setInviteSearch(e.target.value)}
                placeholder="Buscar amigo por nome ou @username..."
              />
            </div>

            <div className="invite-friends-list">
              {inviteFriendsLoading ? (
                <p className="invite-empty-state">Carregando seus amigos...</p>
              ) : (
                (() => {
                  const query = inviteSearch.trim().toLowerCase();
                  const filtered = inviteFriendsList.filter(
                    (f) =>
                      !query ||
                      f.display_name.toLowerCase().includes(query) ||
                      f.username.toLowerCase().includes(query)
                  );

                  if (filtered.length === 0) {
                    return (
                      <div className="invite-empty-state">
                        <p>
                          {inviteFriendsList.length === 0
                            ? 'Você ainda não tem amigos disponíveis para convidar.'
                            : 'Nenhum amigo encontrado com esse termo.'}
                        </p>
                        <button
                          type="button"
                          className="friends-open-button"
                          onClick={() => {
                            setInviteModalOpen(false);
                            setFriendsReturnScreen('rooms');
                            setScreen('friends');
                          }}
                        >
                          <Users size={15} />
                          Gerenciar amigos
                        </button>
                      </div>
                    );
                  }

                  return filtered.map((friend) => {
                    const alreadySent = Boolean(sentInviteIds[friend.id]);
                    const isSending = sendingInviteTo === friend.id;

                    return (
                      <div key={friend.id} className="invite-friend-row">
                        <div className="invite-friend-info">
                          {friend.avatar_url ? (
                            <img
                              src={friend.avatar_url}
                              alt={friend.display_name}
                            />
                          ) : (
                            <div className="invite-friend-fallback">
                              <UserRound size={18} />
                            </div>
                          )}

                          <div>
                            <strong>{friend.display_name}</strong>
                            {friend.username && <span>@{friend.username}</span>}
                          </div>
                        </div>

                        <button
                          type="button"
                          className={`invite-send-btn ${
                            alreadySent ? 'is-sent' : ''
                          }`}
                          disabled={alreadySent || isSending}
                          onClick={() => void sendRoomInvite(friend.id)}
                        >
                          {alreadySent ? (
                            <>
                              <Check size={14} />
                              Enviado
                            </>
                          ) : isSending ? (
                            'Enviando...'
                          ) : (
                            <>
                              <Send size={14} />
                              Convidar
                            </>
                          )}
                        </button>
                      </div>
                    );
                  });
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notificação flutuante quando um amigo convida você */}
      {incomingInvite && screen !== 'match' && (
        <aside className="room-invite-toast" role="alert">
          <div className="room-invite-toast-top">
            {incomingInvite.sender_avatar ? (
              <img
                src={incomingInvite.sender_avatar}
                alt={incomingInvite.sender_name}
              />
            ) : (
              <div className="invite-friend-fallback">
                <UserRound size={18} />
              </div>
            )}

            <div className="room-invite-toast-text">
              <span className="card-kicker">CONVITE PARA DUELO 1V1</span>
              <strong>{incomingInvite.sender_name}</strong>
              <small>
                Modo: {GAME_MODES_MAP[incomingInvite.game_mode].title} • Sala{' '}
                {incomingInvite.room_code}
              </small>
            </div>
          </div>

          <div className="room-invite-toast-actions">
            <button
              type="button"
              className="invite-decline-btn"
              onClick={() => void declineIncomingInvite()}
              disabled={acceptingInvite}
            >
              Recusar
            </button>

            <button
              type="button"
              className="invite-accept-btn"
              onClick={() => void acceptIncomingInvite()}
              disabled={acceptingInvite}
            >
              <Gamepad2 size={15} />
              {acceptingInvite ? 'Entrando...' : 'Aceitar e jogar'}
            </button>
          </div>
        </aside>
      )}

      {/* Footer */}
      <footer>
        <span>© 2026 Mapple Learn</span>
      </footer>
    </main>
  );
}