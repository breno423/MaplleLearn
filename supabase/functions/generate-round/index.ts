import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

type GameMode = "translation" | "error_hunt" | "context_reply";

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

      if (!match_id || typeof match_id !== "string") {
        return Response.json(
          { error: "ID da partida inválido." },
          { status: 400 }
        );
      }

      const { data: match, error } = await ctx.supabase
        .from("matches")
        .select(`
          id,
          player_one_id,
          player_two_id,
          player_one_language,
          player_two_language,
          game_mode,
          current_round,
          current_difficulty,
          status
        `)
        .eq("id", match_id)
        .maybeSingle();

      if (error) {
        console.error("[generate-round] Erro ao consultar partida:", error);
        return Response.json(
          { error: "Não foi possível consultar a partida." },
          { status: 500 }
        );
      }

      if (!match) {
        return Response.json(
          { error: "Partida não encontrada." },
          { status: 404 }
        );
      }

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
        return Response.json(
          { error: "Esta partida não está em andamento." },
          { status: 400 }
        );
      }

      const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

      if (!geminiApiKey) {
        throw new Error("GEMINI_API_KEY não configurada.");
      }

      const targetLanguage =
        match.player_one_id === userId
          ? match.player_one_language
          : match.player_two_language;

      if (!targetLanguage) {
        return Response.json(
          { error: "Você ainda não escolheu seu idioma." },
          { status: 400 }
        );
      }

      const languageName =
        targetLanguage === "fr" ? "francês" : "inglês";

      const difficulty = match.current_difficulty;
      const gameMode: GameMode =
        match.game_mode === "error_hunt" || match.game_mode === "context_reply"
          ? match.game_mode
          : "translation";

      const { data: previousRounds } = await ctx.supabase
        .from("match_rounds")
        .select("original_text")
        .eq("match_id", match_id)
        .order("round_number", { ascending: false })
        .limit(8);

      const recentPhrases = (previousRounds ?? [])
        .map((round) => round.original_text)
        .filter(Boolean);

      const topics = [
        "tecnologia, inteligência artificial e inovação",
        "trabalho, carreira e ambiente profissional",
        "faculdade, estudos e desenvolvimento pessoal",
        "viagens, turismo e experiências culturais",
        "amizade, relacionamentos e situações sociais",
        "esportes, saúde e qualidade de vida",
        "negócios, dinheiro e empreendedorismo",
        "cinema, música, livros e entretenimento",
        "meio ambiente e sustentabilidade",
        "problemas cotidianos e tomada de decisões",
        "planos para o futuro e experiências passadas",
        "opiniões, debates e situações hipotéticas",
        "restaurantes, alimentação e vida cotidiana",
        "internet, redes sociais e comunicação",
      ];

      const selectedTopic = topics[
        Math.floor(Math.random() * topics.length)
      ];

      const difficultyInstructions = {
        beginner: `
- Use vocabulário frequente e estruturas fundamentais.
- Explore presente simples, perguntas básicas, negativas, verbos comuns, adjetivos e preposições.
- As frases devem ter aproximadamente 5 a 12 palavras.
        `,
        intermediate: `
- Utilize vocabulário mais diversificado e expressões naturais.
- Explore passado, futuro, comparações, conectores, verbos modais e orações subordinadas.
- As frases devem ter aproximadamente 9 a 18 palavras.
        `,
        advanced: `
- Utilize vocabulário rico, expressões idiomáticas e nuances.
- Explore condicionais, voz passiva, tempos compostos, discurso indireto e estruturas subordinadas.
- As frases devem ter aproximadamente 12 a 25 palavras.
        `,
      };

      const historyBlock = `
HISTÓRICO RECENTE DA PARTIDA:
${
  recentPhrases.length > 0
    ? recentPhrases.map((phrase, index) => `${index + 1}. ${phrase}`).join("\n")
    : "Nenhuma rodada anterior."
}
- Não repita nenhuma situação, tema ou frase do histórico.
      `;

      let prompt = "";

      if (gameMode === "error_hunt") {
        prompt = `
Você é o professor responsável por criar desafios de "Caça-Erros Gramatical"
para uma plataforma profissional de aprendizagem de idiomas.

MISSÃO:
Crie exatamente UMA frase escrita em ${languageName} que contenha de 1 a 3 erros propositais
realistas (como erros de conjugação, auxiliar errado, concordância de gênero/número,
preposição incorreta, artigo errado ou falso cognato comum entre brasileiros).

TEMA DESTA RODADA: ${selectedTopic}
NÍVEL DO ESTUDANTE: ${difficulty}
${difficultyInstructions[difficulty as keyof typeof difficultyInstructions]}
${historyBlock}

REGRAS OBRIGATÓRIAS:
- "original_text": A frase em ${languageName} CONTENDO os erros propositais. NÃO marque, sublinhe ou aponte onde estão os erros no texto.
- "reference_answer": A mesma frase reescrita de forma 100% correta e natural em ${languageName}.
- "evaluation_guide": Liste objetivamente em português brasileiro (máx. 2 frases) quais eram os erros inseridos e o que o aluno precisa corrigir.

Retorne somente um objeto JSON válido, sem Markdown:
{
  "original_text": "Frase com erros em ${languageName}",
  "reference_answer": "Frase corrigida em ${languageName}",
  "evaluation_guide": "Lista dos erros inseridos"
}
        `;
      } else if (gameMode === "context_reply") {
        prompt = `
Você é o professor responsável por criar desafios de "Resposta em Contexto" (conversação situacional)
para uma plataforma profissional de aprendizagem de idiomas.

MISSÃO:
Crie uma situação realista do cotidiano e a fala de um interlocutor em ${languageName}
para o estudante responder de forma natural e adequada em ${languageName}.

TEMA DESTA RODADA: ${selectedTopic}
NÍVEL DO ESTUDANTE: ${difficulty}
${difficultyInstructions[difficulty as keyof typeof difficultyInstructions]}
${historyBlock}

REGRAS OBRIGATÓRIAS:
- "original_text": Escreva exatamente neste formato de duas linhas:
Cenário: [descrição curta da situação em português brasileiro]
Interlocutor: "[fala natural em ${languageName}]"
- "reference_answer": Um exemplo de resposta natural, educada e coerente em ${languageName} que o estudante poderia dar.
- "evaluation_guide": Critérios objetivos em português brasileiro (máx. 2 frases) indicando qual intenção comunicativa torna a resposta válida.

Retorne somente um objeto JSON válido, sem Markdown:
{
  "original_text": "Cenário: ...\nInterlocutor: \"...\"",
  "reference_answer": "Resposta natural em ${languageName}",
  "evaluation_guide": "Critérios de adequação ao contexto"
}
        `;
      } else {
        prompt = `
Você é o professor responsável por criar desafios de tradução
para uma plataforma profissional de aprendizagem de idiomas.

MISSÃO:
Crie exatamente uma frase original em português brasileiro
para o estudante traduzir para ${languageName}.

TEMA DESTA RODADA: ${selectedTopic}
NÍVEL DO ESTUDANTE: ${difficulty}
${difficultyInstructions[difficulty as keyof typeof difficultyInstructions]}
${historyBlock}

REGRAS DE QUALIDADE:
- "original_text": uma única frase natural em português brasileiro, sem explicações.
- "reference_answer": somente a tradução natural em ${languageName}.
- "evaluation_guide": no máximo 2 frases curtas em português com critérios essenciais de avaliação.

Retorne somente um objeto JSON válido, sem Markdown:
{
  "original_text": "Frase em português brasileiro",
  "reference_answer": "Tradução natural",
  "evaluation_guide": "Critérios específicos de avaliação"
}
        `;
      }

      const geminiResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiApiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.7,
              maxOutputTokens: 1200,
              thinkingConfig: {
                thinkingLevel: "low",
              },
            },
          }),
        }
      );

      if (!geminiResponse.ok) {
        const errorDetails = await geminiResponse.text();
        console.error("[generate-round] Erro Gemini:", errorDetails);
        return Response.json(
          { error: "Não foi possível gerar o desafio." },
          { status: 502 }
        );
      }

      const geminiData = await geminiResponse.json();
      const candidate = geminiData.candidates?.[0];

      if (candidate?.finishReason === "MAX_TOKENS") {
        throw new Error(
          "O Gemini atingiu o limite de tokens antes de concluir a resposta."
        );
      }

      const generatedText = candidate?.content?.parts
        ?.map((part: { text?: string }) => part.text ?? "")
        .join("")
        .trim();

      if (!generatedText) {
        throw new Error("O Gemini não retornou um texto válido.");
      }

      const cleanedText = generatedText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      const generatedRound = JSON.parse(cleanedText);

      if (
        typeof generatedRound.original_text !== "string" ||
        !generatedRound.original_text.trim() ||
        typeof generatedRound.reference_answer !== "string" ||
        !generatedRound.reference_answer.trim() ||
        typeof generatedRound.evaluation_guide !== "string" ||
        !generatedRound.evaluation_guide.trim()
      ) {
        throw new Error("O formato da resposta do Gemini é inválido.");
      }

      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

      if (!supabaseUrl || !serviceRoleKey) {
        throw new Error("Configuração do Supabase não encontrada.");
      }

      const saveResponse = await fetch(
        `${supabaseUrl}/rest/v1/rpc/save_generated_round`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({
            p_match_id: match.id,
            p_player_id: userId,
            p_original_text: generatedRound.original_text,
            p_target_language: targetLanguage,
            p_difficulty: difficulty,
            p_reference_answer: generatedRound.reference_answer,
            p_evaluation_guide: generatedRound.evaluation_guide,
          }),
        }
      );

      if (!saveResponse.ok) {
        const saveError = await saveResponse.text();
        console.error("[generate-round] Erro ao salvar rodada:", saveError);
        throw new Error("Não foi possível salvar a rodada no banco.");
      }

      const savedRound = await saveResponse.json();

      return Response.json({
        success: true,
        round_id: savedRound.round_id,
        round_number: savedRound.round_number,
        original_text: generatedRound.original_text,
        target_language: targetLanguage,
        difficulty,
        game_mode: gameMode,
        round_ready: savedRound.round_ready,
        response_deadline_at: savedRound.response_deadline_at,
      });
    } catch (error) {
      console.error("[generate-round] ERRO INTERNO:", error);
      return Response.json(
        { error: "Erro interno ao processar a solicitação." },
        { status: 500 }
      );
    }
  }),
};