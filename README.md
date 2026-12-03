<div align="center">

# 🔮 Maplle Learn

### Aprenda francês e inglês. Conecte-se. Evolua jogando.

Uma plataforma **multiplayer** de aprendizagem de idiomas que transforma a prática de tradução em duelos sociais, competitivos e gamificados, com **IA** gerando desafios e corrigindo respostas em tempo real.

<br />

[![Ver aplicação](https://img.shields.io/badge/▶_Ver_aplicação-maplle--learn.vercel.app-8B5CF6?style=for-the-badge&logo=vercel&logoColor=white)](https://maplle-learn.vercel.app/)
[![Arquitetura](https://img.shields.io/badge/🏗️_Arquitetura-draw.io-F08705?style=for-the-badge&logo=diagramsdotnet&logoColor=white)](docs/maplle-architecture.drawio.jpeg)

<br />

[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![AWS CloudWatch RUM](https://img.shields.io/badge/AWS-CloudWatch_RUM-FF9900?style=flat-square&logo=amazonaws&logoColor=white)](https://aws.amazon.com/cloudwatch/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## 📑 Sumário

- [✨ Sobre o projeto](#-sobre-o-projeto)
- [🚀 Funcionalidades](#-funcionalidades)
- [🏗️ Arquitetura](#️-arquitetura)
- [🧰 Tecnologias](#-tecnologias)
- [📊 Observabilidade com AWS](#-observabilidade-com-aws)
- [💰 Custos e escalonamento](#-custos-e-escalonamento)
- [🗃️ Dados e segurança](#️-dados-e-segurança)
- [⚙️ Executar localmente](#️-executar-localmente)
- [☁️ Deploy](#️-deploy)
- [🗺️ Roadmap](#️-roadmap)
- [💡 Visão do projeto](#-visão-do-projeto)

---

## ✨ Sobre o projeto

O **Maplle Learn** é construído em torno de **partidas entre duas pessoas**. Em vez de depender só de exercícios individuais, os participantes praticam tradução, recebem feedback imediato e acompanham a evolução em uma experiência multiplayer.

O mascote **Maplle**, uma bola de cristal caracterizada, é a identidade do produto e o guia visual da experiência.

| 🎯 O que acontece em uma partida | |
| :-- | :-- |
| 🇧🇷 **Origem** | Frases em português geradas por IA |
| 🇫🇷 🇬🇧 **Destino** | Cada jogador escolhe francês ou inglês |
| ⏱️ **Tempo** | Cronômetro por rodada, com tratamento de respostas expiradas |
| 🤖 **Avaliação** | Nota de 0 a 10, correção, explicação gramatical e traduções alternativas |
| 🏆 **Resultado** | Comparação das pontuações ao final da partida |

### 🎯 Objetivos

- Tornar a prática de idiomas mais **interativa e acessível**.
- Incentivar a **consistência** por meio de partidas e gamificação.
- Promover **aprendizagem colaborativa** entre amigos.
- Usar **IA** para gerar desafios e oferecer feedback contextualizado.
- Manter uma arquitetura **segura, observável e preparada para evoluir**.

---

## 🚀 Funcionalidades

<table>
<tr>
<td width="50%" valign="top">

### 🔐 Autenticação e perfil
- Cadastro e login com e-mail e senha
- Login social com **Google** e **GitHub**
- Sessões gerenciadas pelo Supabase Auth
- Perfil com nome de exibição, username e avatar

### 👥 Salas e amizades
- Salas privadas para até duas pessoas
- Código de sala para compartilhar e entrar
- Convites e gerenciamento de amizades
- Estado de prontidão dos participantes
- Sincronização de participantes e da sala

</td>
<td width="50%" valign="top">

### 🎮 Partidas multiplayer
- Respostas **simultâneas**: cada jogador recebe seu próprio desafio
- Idioma-alvo escolhido por participante (francês ou inglês)
- Rodadas e tempo de resposta configuráveis
- Controle de tempo, timeouts e desistência
- Resultado final com comparação de pontuações

### 🤖 Inteligência artificial
- Desafios gerados com **Google Gemini**
- Avaliação e feedback em português brasileiro
- Correções e traduções alternativas
- Base preparada para adaptação gradual de dificuldade

</td>
</tr>
</table>

### 🎨 Experiência visual

Interface própria em tons de roxo, layout responsivo, mascote Maplle integrado e ícones com Lucide React.

---

## 🏗️ Arquitetura

O frontend é uma aplicação **React/Vite** hospedada na **Vercel**. O **Supabase** fornece autenticação, banco de dados, políticas RLS, Realtime e Edge Functions, que coordenam a geração e a avaliação dos desafios com o **Google Gemini**. A telemetria de experiência real do navegador é enviada ao **AWS CloudWatch RUM**.

<div align="center">

![Arquitetura do Maplle Learn](docs/maplle-architecture.drawio.jpeg)

<sub>Diagrama de arquitetura · <a href="docs/maplle-architecture.drawio">abrir o arquivo-fonte no draw.io / diagrams.net</a></sub>

</div>

### 🔄 Fluxo de uma partida

```mermaid
sequenceDiagram
    autonumber
    actor J1 as Jogador 1 (anfitrião)
    actor J2 as Jogador 2
    participant App as React (Vercel)
    participant SB as Supabase<br/>(Auth · DB · Realtime)
    participant EF as Edge Functions
    participant AI as Google Gemini

    J1->>App: Entra e cria a sala
    App->>SB: Auth + RPC create_room
    J2->>App: Entra com o código da sala
    SB-->>App: Realtime sincroniza a sala
    J1->>SB: Inicia quando os dois estão prontos
    loop Cada rodada
        App->>EF: generate-round
        EF->>AI: Gera frase em português
        EF-->>App: Desafio individual por jogador
        J1->>App: Envia tradução
        App->>EF: evaluate-answer
        EF->>AI: Avalia a resposta
        EF->>SB: Salva nota e feedback
        SB-->>App: Realtime atualiza o placar
    end
    EF->>SB: process-timeouts trata respostas expiradas
    SB-->>App: Resultado final da partida
```

<details>
<summary><b>📋 Fluxo resumido em texto</b></summary>

<br />

1. O usuário acessa a aplicação na Vercel e autentica-se pelo Supabase Auth.
2. Os participantes criam ou entram em uma sala e ficam sincronizados pelo Supabase Realtime.
3. O anfitrião configura a partida e a inicia quando os dois jogadores estão prontos.
4. As Edge Functions geram um desafio individual para cada jogador, usando o Gemini.
5. Cada participante envia sua tradução; a função de avaliação valida a partida e pede a avaliação ao Gemini.
6. Respostas, pontuações e feedbacks são persistidos no Supabase e sincronizados entre os participantes.
7. Respostas expiradas passam pelo fluxo de timeout; ao final, o resultado da partida é calculado.

</details>

---

## 🧰 Tecnologias

| Camada | Tecnologia | Responsabilidade |
| :-- | :-- | :-- |
| 🖥️ **Frontend** | React + TypeScript | Interface e lógica do cliente |
| | Vite | Desenvolvimento e build |
| | CSS | Estilização e identidade visual |
| | Lucide React | Ícones da interface |
| ⚡ **Backend** | Supabase Auth | Autenticação e sessões |
| | Supabase PostgreSQL | Persistência dos dados |
| | Supabase RLS | Controle de acesso aos dados |
| | Supabase Realtime | Sincronização de salas e partidas |
| | Supabase Edge Functions | Operações de backend e integração com IA |
| | Supabase RPC | Operações transacionais e regras de negócio no banco |
| 🤖 **IA** | Google Gemini | Geração de desafios e avaliação de respostas |
| ☁️ **AWS** | CloudWatch RUM | Telemetria de experiência real no frontend |
| | Amazon Cognito Identity Pool | Credenciais temporárias para envio de eventos RUM |
| 🚀 **Deploy** | Vercel | Hospedagem e deploy do frontend |

---

## 📊 Observabilidade com AWS

O frontend utiliza o **Amazon CloudWatch Real User Monitoring (RUM)** para acompanhar a experiência de usuários reais na aplicação publicada. A integração usa o pacote [`aws-rum-web`](https://github.com/aws-observability/aws-rum-web), e o envio dos eventos é autorizado por um **Cognito Identity Pool** com credenciais temporárias.

### ✅ Implementado

| Configuração | Estado |
| :-- | :-- |
| App monitor | `maplle-learn-prod` |
| Região AWS | `sa-east-1` (São Paulo) |
| Amostragem de sessões | 20% |
| Performance telemetry | ✅ Ativada |
| JavaScript errors | ✅ Ativada |
| HTTP errors | ✅ Ativada |
| X-Ray tracing | ⛔ Desativado |
| Cookies do RUM | ⛔ Desativados |
| Autorização | Cognito Identity Pool com credenciais temporárias |

O RUM permite observar sessões amostradas, visualizações de página, indicadores de desempenho e erros capturados no navegador.

> [!NOTE]
> **Escopo atual:** o CloudWatch RUM monitora o frontend e as requisições observadas pelo navegador. Os logs de execução das Edge Functions, do Auth e do banco continuam nos recursos de observabilidade do próprio Supabase. A exportação desses logs para a AWS ainda não está configurada.

### 🔭 Próximas evoluções

- [ ] **AWS Budgets** para alertas de custo
- [ ] **CloudWatch Synthetics** para verificar disponibilidade e fluxos críticos
- [ ] **CloudTrail** para auditoria das atividades da conta AWS
- [ ] Avaliar integração dos logs do Supabase com um destino AWS (plano, custos e segurança)
- [ ] Avaliar rastreamento distribuído com X-Ray quando a arquitetura permitir

---

## 💰 Custos e escalonamento

Projeção mensal, em **US$**, para quatro cenários de usuários ativos mensais (MAU). Os valores usam preços de lista consultados em 29/11/2026 e premissas de uso estimadas, portanto são **projeções, não faturas**. A parte AWS foi calculada no [AWS Pricing Calculator](https://calculator.aws/#/estimate?id=ca654d2519eabdc714945ee1aba7c58def01605b) (região São Paulo); Gemini, Supabase e Vercel usam as páginas oficiais de preços.

<div align="center">

![Custos mensais por cenário do Maplle Learn](imagem-escalonamento/maplle-custos.png)

<sub>Tabela de custos · <a href="imagem-escalonamento/maplle-custos.xlsx">abrir a planilha com fórmulas, premissas e gatilhos</a></sub>

</div>

### 📈 Resumo por cenário

| US$/mês | 1 mil MAU | 10 mil MAU | 100 mil MAU | 1 milhão MAU |
| :-- | --: | --: | --: | --: |
| 🤖 Google Gemini | 30,50 | 305,00 | 3.050,00 | 30.500,00 |
| ⚡ Supabase | 25,00 | 25,00 | 168,50 | 4.445,00 |
| 🚀 Vercel | 20,00 | 40,00 | 120,00 | ≥ 320,00 |
| ☁️ AWS (CloudWatch RUM) | 0,96 | 9,60 | 96,00 | 960,00 |
| **Total mensal** | **76,46** | **379,60** | **3.434,50** | **≥ 36.225,00** |
| Total anual | 917,52 | 4.555,20 | 41.214,00 | ≥ 434.700,00 |
| Custo por MAU/mês | 0,076 | 0,038 | 0,034 | 0,036 |
| Participação do Gemini | 40% | 80% | 89% | 84% |

> [!NOTE]
> **AWS:** apenas o CloudWatch RUM tem cobrança direta. Cognito Identity Pool e IAM Role não têm custo direto, e o CloudTrail entra a US$ 0,00. O total geral do Calculator soma os quatro cenários, que são alternativos, então o custo de cada cenário é o subtotal do respectivo grupo.

### 🎯 O que pesa e onde o projeto precisa evoluir

- **IA domina o custo** a partir de 10 mil MAU (80% a 89% do total). O modelo do Gemini muda esse valor em até 20 vezes: com o 2.5 Flash-Lite, o cenário de 10 mil MAU custaria US$ 92 em vez de US$ 305.
- O custo por usuário cai até ~100 mil MAU, quando as taxas fixas são diluídas, e estabiliza em torno de US$ 0,035.
- **Realtime é o primeiro limite técnico:** o plano Pro suporta 500 conexões simultâneas (10.000 sem o *spend cap*).

| Camada | Gatilho | MAU aproximado | O que muda |
| :-- | :-- | --: | :-- |
| Vercel CDN | 1 milhão de requisições incluídas | 5 mil | Tier de 10M requisições (+ US$ 20) |
| Realtime | 500 conexões simultâneas | 10 mil | Desligar o *spend cap* e pagar pacotes de 1.000 conexões |
| RUM | 1 milhão de eventos do teste gratuito | 10 mil | US$ 1 por 100 mil eventos |
| Edge Functions | 2 milhões de invocações | 25 mil | US$ 2 por milhão |
| Realtime | 5 milhões de mensagens | 42 mil | US$ 2,50 por milhão |
| Vercel CDN | 10 milhões de requisições | 50 mil | Tier de 50M requisições (US$ 100) |
| Supabase | 250 GB de egress | 62 mil | US$ 0,09 por GB |
| Supabase | 8 GB de disco | 67 mil | US$ 0,125 por GB; avaliar retenção |
| Supabase Auth | 100 mil MAU | 100 mil | US$ 0,00325 por MAU |
| Realtime | 10.000 conexões sem *spend cap* | 200 mil | Plano negociado (Enterprise) |

<details>
<summary><b>📋 Premissas de uso</b></summary>

<br />

| Premissa | Valor |
| :-- | :-- |
| Sessões por MAU/mês | 8, com 1 partida por sessão (2 jogadores por partida) |
| Partida | 5 rodadas: 5 gerações e 10 avaliações (15 chamadas ao Gemini) |
| Tokens do Gemini por partida | 8.000 de entrada e 3.750 de saída |
| Edge Functions por partida | 20 invocações |
| Mensagens Realtime por partida | 30 |
| Pico de conexões simultâneas | 5% dos MAU |
| RUM | 60 eventos por sessão, amostragem de 20% |
| Planos adotados | Supabase Pro (compute Micro, Medium e XL por cenário) e Vercel Pro |
| Modelo de referência | Gemini 3.1 Flash-Lite |

Essas quantidades são estimativas e devem ser calibradas com os dados reais do Supabase, da Vercel, do Google AI Studio e do app monitor `maplle-learn-prod`. A planilha recalcula todos os custos ao alterar as premissas.

</details>

<details>
<summary><b>🛠️ Alavancas de otimização e itens planejados</b></summary>

<br />

- **Gemini:** usar um modelo Flash-Lite, limitar os tokens de raciocínio e reaproveitar um banco de frases pré-geradas. A Google oferece até 50% de desconto em chamadas em lote, aplicável à pré-geração de desafios, mas não à avaliação em tempo real.
- **RUM:** reduzir a amostragem de 20% para 5% em escala alta (no cenário de 1 milhão, de US$ 960 para US$ 240 por mês).
- **Dados:** definir retenção para `match_rounds` e `match_answers`.
- **Planejados e fora do total:** CloudWatch Synthetics (≈ US$ 25,12/mês no Calculator, região São Paulo, para 11.520 execuções), AWS Budgets (sem custo para alertas sem ações) e exportação dos logs do Supabase para o CloudWatch Logs (≈ US$ 0,50/GB de ingestão, sem contar Kinesis/Firehose, Lambda e S3).

</details>

---

## 🗃️ Dados e segurança

<details>
<summary><b>🗄️ Principais estruturas do banco</b></summary>

<br />

| Estrutura | Finalidade |
| :-- | :-- |
| `profiles` | Dados públicos de perfil: nome, username e avatar |
| `rooms` | Salas, anfitrião, configurações e estado |
| `room_members` | Participantes e estado de prontidão |
| `matches` | Estado e configurações das partidas |
| `match_rounds` | Desafios individuais de cada participante |
| `match_answers` | Respostas, pontuações e feedbacks |
| `match_round_keys` | Referências e guias usados na avaliação, protegidos do acesso comum do cliente |

</details>

A aplicação utiliza:

- 🔒 **Row Level Security (RLS)** para restringir o acesso aos dados
- 🪪 **Supabase Auth** para identificar os usuários
- ⚙️ **RPCs** para operações sensíveis e transacionais
- 🧠 **Edge Functions** para operações de backend e chamadas à IA
- 🔑 **Variáveis de ambiente** para a configuração do cliente
- 🎟️ **Credenciais temporárias do Cognito** para o envio de telemetria RUM

> [!CAUTION]
> Nunca exponha `service_role`, chaves privadas do Gemini, credenciais IAM permanentes ou outros segredos no código do frontend, no repositório ou em variáveis `VITE_*`.

---

## ⚙️ Executar localmente

**Pré-requisitos:** Node.js (versão LTS recomendada), npm, Git e um projeto Supabase configurado e acessível.

```bash
# 1. Clonar o repositório
git clone URL_DO_REPOSITORIO
cd maplle-learn

# 2. Instalar dependências
npm install
```

**3. Configurar as variáveis de ambiente.** Crie um arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_publica

# Telemetria AWS CloudWatch RUM (opcional: sem APP_ID/IDENTITY_POOL_ID a telemetria fica desligada)
VITE_AWS_RUM_APP_ID=72c2cb49-8cd2-481f-9d6c-091e7484cd56
VITE_AWS_RUM_IDENTITY_POOL_ID=sa-east-1:0d310714-ba61-464f-b1b7-c3d814282c4c
VITE_AWS_RUM_REGION=sa-east-1
```

> [!NOTE]
> No CI/CD, as variáveis do RUM vêm dos secrets `VITE_AWS_RUM_APP_ID`, `VITE_AWS_RUM_IDENTITY_POOL_ID` e (opcional) `VITE_AWS_RUM_REGION` do GitHub. Sem eles, o build de produção sai com a telemetria desabilitada.

> [!IMPORTANT]
> Use apenas a chave **pública** do Supabase no frontend. As credenciais do Gemini e do Supabase usadas pelas Edge Functions devem ficar no ambiente seguro do Supabase.

```bash
# 4. Iniciar o ambiente de desenvolvimento
npm run dev

# 5. Validar o build de produção
npm run build
```

O Vite exibirá o endereço local, normalmente `http://localhost:5173`.

---

## ☁️ Deploy

O frontend está publicado na Vercel: **https://maplle-learn.vercel.app/**

- O deploy é feito a partir do repositório conectado à Vercel.
- As variáveis de ambiente necessárias são cadastradas nas configurações do projeto na plataforma.
- As **Supabase Edge Functions** e as alterações de banco são implantadas e gerenciadas no projeto Supabase.

---

## 🗺️ Roadmap

<table>
<tr>
<td width="50%" valign="top">

### ✅ Implementado

- [x] Estrutura inicial com React, TypeScript e Vite
- [x] Identidade visual e mascote Maplle
- [x] Autenticação por e-mail e provedores sociais
- [x] Perfis com avatar e username
- [x] Criação e entrada em salas privadas
- [x] Salas para dois participantes e estado de prontidão
- [x] Configuração de rodadas e tempo de resposta
- [x] Partidas com desafios individuais e respostas simultâneas
- [x] Geração de desafios com Gemini
- [x] Avaliação com pontuação e feedback
- [x] Persistência e sincronização do progresso da partida
- [x] Tratamento de timeout e desistência
- [x] Sistema de amizades e convites
- [x] Deploy do frontend na Vercel
- [x] Integração do AWS CloudWatch RUM em `sa-east-1`

</td>
<td width="50%" valign="top">

### 🔜 Próximos passos

- [ ] Evoluir métricas e alertas de observabilidade
- [ ] Configurar AWS Budgets
- [ ] Adicionar testes sintéticos de disponibilidade e fluxos críticos
- [ ] Avaliar exportação de logs do Supabase para uma plataforma externa
- [ ] Desenvolver chat entre amigos
- [ ] Criar desafios diários gerados por IA
- [ ] Evoluir progressão, histórico e estatísticas dos jogadores
- [ ] Avaliar rastreamento distribuído com AWS X-Ray

</td>
</tr>
</table>

---

## 💡 Visão do projeto

O Maplle Learn nasceu da ideia de que aprender um idioma não precisa ser uma atividade solitária ou repetitiva. Ao aproximar pessoas, desafios e inteligência artificial, o projeto busca transformar a prática em uma experiência compartilhada e motivadora.

A evolução técnica também faz parte da proposta: construir uma aplicação com autenticação, regras de acesso, operações de backend, sincronização em tempo real, deploy contínuo e observabilidade desde as etapas iniciais.

---

<div align="center">

**Maplle Learn**

*Learn together. Grow together. Parlez français!* 🔮

<sub>Desenvolvido por Breno</sub>

</div>
