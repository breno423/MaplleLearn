import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    try {
      if (req.method !== "POST") {
        return Response.json(
          { error: "Método não permitido." },
          { status: 405 }
        );
      }

      const userId = ctx.userClaims?.id;

      if (!userId) {
        return Response.json(
          { error: "Usuário não autenticado." },
          { status: 401 }
        );
      }

      const { match_id } = await req.json();

      if (typeof match_id !== "string") {
        return Response.json(
          { error: "ID da partida inválido." },
          { status: 400 }
        );
      }

      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

      if (!supabaseUrl || !serviceRoleKey) {
        throw new Error("Configuração do servidor incompleta.");
      }

      // 1. Consulta a partida.
      const { data: match, error: matchError } = await ctx.supabase
        .from("matches")
        .select(`
          id,
          player_one_id,
          player_two_id,
          current_round,
          response_deadline_at,
          status
        `)
        .eq("id", match_id)
        .maybeSingle();

      if (matchError || !match) {
        return Response.json(
          { error: "Partida não encontrada." },
          { status: 404 }
        );
      }

      // 2. Valida participação.
      if (
        match.player_one_id !== userId &&
        match.player_two_id !== userId
      ) {
        return Response.json(
          { error: "Você não participa desta partida." },
          { status: 403 }
        );
      }

      if (match.status !== "in_progress") {
        return Response.json({
          success: true,
          processed_count: 0,
          skipped_count: 0,
          awaiting_evaluation_count: 0,
        });
      }

      // 3. Verifica o prazo no servidor (tolera até 1s de diferença).
      if (!match.response_deadline_at) {
        return Response.json(
          { error: "O cronômetro ainda não foi iniciado.", retryable: true },
          { status: 409 }
        );
      }

      const deadlineMs = Date.parse(match.response_deadline_at);
      if (Date.now() < deadlineMs) {
        return Response.json(
          {
            error: "O tempo de resposta ainda não terminou no servidor.",
            retryable: true,
            retry_after_ms: Math.min(3000, Math.max(500, deadlineMs - Date.now())),
          },
          { status: 409 }
        );
      }

      // 4. Busca perguntas pendentes e seus registros de envio.
      const roundsUrl = new URL(`${supabaseUrl}/rest/v1/match_rounds`);
      roundsUrl.search = new URLSearchParams({
        match_id: `eq.${match_id}`,
        round_number: `eq.${match.current_round}`,
        status: "eq.pending",
        select: "id,player_id,answer_submitted_at,submitted_answer",
      }).toString();

      const roundsResponse = await fetch(roundsUrl, {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      });

      if (!roundsResponse.ok) {
        throw new Error("Não foi possível consultar as perguntas pendentes.");
      }

      const pendingRounds = await roundsResponse.json();

      const processed = [];
      const skipped = [];
      const awaitingEvaluation = [];

      // 5. Processa individualmente cada jogador.
      for (const round of pendingRounds) {
        if (round.answer_submitted_at) {
          awaitingEvaluation.push({
            round_id: round.id,
            player_id: round.player_id,
          });
          continue;
        }

        const timeoutResponse = await fetch(
          `${supabaseUrl}/rest/v1/rpc/save_match_timeout`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
            },
            body: JSON.stringify({
              p_match_id: match_id,
              p_round_id: round.id,
              p_player_id: round.player_id,
            }),
          }
        );

        if (timeoutResponse.ok) {
          const result = await timeoutResponse.json();
          processed.push(result);
          continue;
        }

        const details = await timeoutResponse.text();

        // Verifica se outra requisição (adversário ou envio no último segundo) alterou a rodada.
        const checkRoundUrl = new URL(`${supabaseUrl}/rest/v1/match_rounds`);
        checkRoundUrl.search = new URLSearchParams({
          id: `eq.${round.id}`,
          select: "status,answer_submitted_at",
        }).toString();

        const checkRoundRes = await fetch(checkRoundUrl, {
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        });

        if (checkRoundRes.ok) {
          const latestRounds = await checkRoundRes.json();
          const latestRound = latestRounds?.[0];

          if (!latestRound || latestRound.status !== "pending") {
            skipped.push(round.id);
            continue;
          }

          if (latestRound.answer_submitted_at) {
            awaitingEvaluation.push({
              round_id: round.id,
              player_id: round.player_id,
            });
            continue;
          }
        }

        // Se o relógio do banco ainda não atingiu o deadline, pede nova tentativa ao cliente.
        if (
          details.includes("não terminou") ||
          details.includes("nao terminou") ||
          details.includes("deadline")
        ) {
          return Response.json(
            {
              error: "Aguardando encerramento do prazo no banco.",
              retryable: true,
              retry_after_ms: 1500,
            },
            { status: 409 }
          );
        }

        console.error(
          "[process-timeouts] Erro real do Postgres em save_match_timeout:",
          timeoutResponse.status,
          details
        );

        return Response.json(
          {
            error: "Não foi possível registrar o timeout.",
            details,
          },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        processed_count: processed.length,
        skipped_count: skipped.length,
        awaiting_evaluation_count: awaitingEvaluation.length,
        processed,
        skipped,
        awaiting_evaluation: awaitingEvaluation,
      });
    } catch (error) {
      console.error("[process-timeouts] Erro:", error);

      return Response.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Erro ao processar os timeouts.",
        },
        { status: 500 }
      );
    }
  }),
};