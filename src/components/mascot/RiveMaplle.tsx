import React, { useEffect, useRef } from 'react';
import {
  useRive,
  useStateMachineInput,
  Layout,
  Fit,
  Alignment,
} from '@rive-app/react-canvas';

export type MaplleReaction = 'idle' | 'typing' | 'blink' | 'good' | 'miss' | 'win';

export interface RiveMaplleProps {
  /** Valor manual de -1 (esquerda) a +1 (direita). Se omitido, acompanha o mouse automaticamente. */
  lookX?: number;
  /** Valor manual de 0 (frente) a +1 (baixo). Se omitido, acompanha o mouse automaticamente. */
  lookY?: number;
  /** Incrementa para disparar piscada manual (ex: ao enviar tentativa no Wordle). */
  blinkTrigger?: number;
  /** Reação atual do mascote ('win', 'miss', 'idle', etc.) */
  reaction?: MaplleReaction;
  /** Ativa piscada automática periódica (padrão: true) */
  autoBlink?: boolean;
  /** Classe CSS extra (mantém compatibilidade com .maplle) */
  className?: string;
}

const STATE_MACHINE_NAME = 'MaplleStateMachine';

export function RiveMaplle({
  lookX,
  lookY,
  blinkTrigger = 0,
  reaction = 'idle',
  autoBlink = true,
  className = 'maplle',
}: RiveMaplleProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { rive, RiveComponent } = useRive({
    src: '/animations/maplle.riv',
    stateMachines: STATE_MACHINE_NAME,
    autoplay: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.Center,
    }),
  });

  // Inputs exatamente com os nomes configurados na sua MaplleStateMachine
  const lookXInput = useStateMachineInput(rive, STATE_MACHINE_NAME, 'LookX', 0);
  const lookYInput = useStateMachineInput(rive, STATE_MACHINE_NAME, 'LookY', 0);
  const blinkInput = useStateMachineInput(rive, STATE_MACHINE_NAME, 'blink');
  const winInput = useStateMachineInput(rive, STATE_MACHINE_NAME, 'win');
  const missInput = useStateMachineInput(rive, STATE_MACHINE_NAME, 'miss');

  // 1. Controle manual do olhar (ex: Wordle) OU eye-tracking seguindo o mouse na tela
  useEffect(() => {
    if (!lookXInput || !lookYInput) return;

    if (typeof lookX === 'number' || typeof lookY === 'number') {
      lookXInput.value = Math.max(-1, Math.min(1, lookX ?? 0)) * 100;
      lookYInput.value = Math.max(0, Math.min(1, lookY ?? 0)) * 100;
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const deltaX = (event.clientX - centerX) / (window.innerWidth * 0.45);
      const deltaY = (event.clientY - centerY) / (window.innerHeight * 0.45);

      lookXInput.value = Math.max(-1, Math.min(1, deltaX)) * 100;
      lookYInput.value = Math.max(0, Math.min(1, deltaY)) * 100;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [lookX, lookY, lookXInput, lookYInput]);

  // 2. Piscada disparada por evento externo
  useEffect(() => {
    if (blinkTrigger > 0 && blinkInput) {
      blinkInput.fire();
    }
  }, [blinkTrigger, blinkInput]);

  // 3. Piscada automática natural a cada 3.5s ~ 6.5s
  useEffect(() => {
    if (!autoBlink || !blinkInput) return;

    let timeoutId: number;

    const scheduleBlink = () => {
      const delay = 3500 + Math.random() * 3000;
      timeoutId = window.setTimeout(() => {
        blinkInput.fire();
        scheduleBlink();
      }, delay);
    };

    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, [autoBlink, blinkInput]);

  // 4. Reações emocionais (win / miss)
  useEffect(() => {
    if (reaction === 'win' && winInput) {
      winInput.fire();
    } else if (reaction === 'miss' && missInput) {
      missInput.fire();
    }
  }, [reaction, winInput, missInput]);

  return (
    <div
      ref={containerRef}
      className={className}
      role="img"
      aria-label="Maplle, mascote do Maplle Learn"
      onClick={() => blinkInput?.fire()}
    >
      <RiveComponent />
    </div>
  );
}