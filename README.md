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
[![AWS](https://img.shields.io/badge/AWS-Cloud_Infrastructure-FF9900?style=flat-square&logo=amazonaws&logoColor=white)](https://aws.amazon.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## 📑 Sumário

- [✨ Sobre o projeto](#-sobre-o-projeto)
- [🚀 Funcionalidades](#-funcionalidades)
- [🏗️ Arquitetura](#️-arquitetura)
- [🧰 Tecnologias](#-tecnologias)
- [☁️ Ferramentas e serviços AWS na aplicação](#️-ferramentas-e-serviços-aws-na-aplicação)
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
- Manter uma arquitetura **escalável, segura, observável e preparada para evoluir**.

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

Interface própria em tons de roxo, layout responsivo, mascote Maplle integrado com Rive e ícones com Lucide React.

---

## 🏗️ Arquitetura

O **Maplle Learn** combina hospedagem web na **Vercel**, backend gerenciado no **Supabase** (Auth, PostgreSQL com RLS, Realtime e Edge Functions integradas ao **Google Gemini**) e uma infraestrutura **AWS** na região **`sa-east-1` (São Paulo)** responsável por **computação escalável (EC2 + Auto Scaling)**, **automação de deploy (Systems Manager)**, **armazenamento de ativos (S3)**, **observabilidade real do cliente (CloudWatch RUM)**, **autenticação temporária (Cognito)** e **governança/auditoria (IAM + CloudTrail)**.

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
    participant App as React (Vercel / S3)
    participant AWS as AWS<br/>(RUM · Cognito · EC2/ASG)
    participant SB as Supabase<br/>(Auth · DB · Realtime)
    participant EF as Edge Functions
    participant AI as Google Gemini

    App->>AWS: Cognito emite credencial temporária
    App-->>AWS: CloudWatch RUM coleta métricas reais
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

1. O usuário acessa a aplicação e autentica-se pelo Supabase Auth; em paralelo, o SDK do **CloudWatch RUM** obtém credenciais temporárias via **Amazon Cognito** para telemetria.
2. Os participantes criam ou entram em uma sala e ficam sincronizados pelo Supabase Realtime.
3. O anfitrião configura a partida e a inicia quando os dois jogadores estão prontos.
4. As Edge Functions geram um desafio individual para cada jogador, usando o Gemini.
5. Cada participante envia sua tradução; a função de avaliação valida a partida e pede a avaliação ao Gemini.
6. Respostas, pontuações e feedbacks são persistidos no Supabase e sincronizados entre os participantes.
7. A camada de infraestrutura AWS (**EC2**, **Auto Scaling**, **Systems Manager**, **S3**, **IAM** e **CloudTrail**) sustenta o escalonamento de instâncias, automação de entrega, armazenamento de artefatos/ativos e governança operacional.

</details>

---

## 🧰 Tecnologias

| Camada | Tecnologia | Responsabilidade |
| :-- | :-- | :-- |
| 🖥️ **Frontend** | React + TypeScript | Interface e lógica do cliente |
| | Vite | Desenvolvimento e build |
| | CSS + Rive | Estilização, identidade visual e animações do mascote Maplle |
| | Lucide React | Ícones da interface |
| ⚡ **Backend** | Supabase Auth | Autenticação e sessões |
| | Supabase PostgreSQL | Persistência dos dados |
| | Supabase RLS | Controle de acesso aos dados |
| | Supabase Realtime | Sincronização de salas e partidas |
| | Supabase Edge Functions | Operações de backend e integração com IA |
| | Supabase RPC | Operações transacionais e regras de negócio no banco |
| 🤖 **IA** | Google Gemini | Geração de desafios e avaliação de respostas |
| ☁️ **AWS (Computação, Storage & Automação)** | Amazon EC2 | Instâncias virtuais para execução de serviços e containers Docker |
| | Amazon EC2 Auto Scaling | Escalonamento automático horizontal de instâncias conforme a demanda |
| | AWS Systems Manager (SSM) | Automação de deploy, execução remota e gestão operacional sem SSH |
| | Amazon S3 | Armazenamento e persistência de ativos estáticos e artefatos de deploy |
| ☁️ **AWS (Observabilidade, Segurança & FinOps)** | Amazon CloudWatch RUM | Monitoramento de experiência real de usuários (RUM) no frontend |
| | Amazon Cognito Identity Pool | Emissão de credenciais temporárias para envio seguro de telemetria |
| | AWS IAM (Roles & Policies) | Controle de acesso com privilégio mínimo entre serviços e clientes |
| | AWS CloudTrail | Auditoria e rastreabilidade de eventos e chamadas de API na conta |
| | AWS Pricing Calculator | Modelagem financeira e simulação de custos por cenários de escala |
| 🚀 **Deploy & CI/CD** | Vercel + Docker + GitHub Actions | Build containerizado, pipelines automatizados e hospedagem |

---

## ☁️ Ferramentas e serviços AWS na aplicação

A arquitetura **AWS** do **Maplle Learn** foi projetada na região **`sa-east-1` (São Paulo)** para garantir baixa latência aos jogadores no Brasil e cobrir quatro pilares essenciais: **computação elástica**, **automação operacional e armazenamento**, **observabilidade em tempo real** e **segurança/governança**.

### 🖥️ 1. Computação e Escalonamento

#### Amazon EC2 (Elastic Compute Cloud)
- **O que faz:** Fornece capacidade computacional escalável na nuvem por meio de instâncias virtuais configuráveis para rodar aplicações, serviços e containers.
- **Como é usado no Maplle Learn:** Hospeda os ambientes containerizados (Docker) da aplicação na arquitetura de infraestrutura AWS, executando os serviços de suporte e processamento da plataforma em `sa-east-1`.
- **Por que ajuda:** Garante controle total sobre o ambiente de execução, isolamento de recursos e previsibilidade de desempenho durante picos simultâneos de partidas multiplayer.

#### Amazon EC2 Auto Scaling
- **O que faz:** Monitora a carga das instâncias EC2 e adiciona ou remove máquinas automaticamente de acordo com políticas de demanda e saúde (*health checks*).
- **Como é usado no Maplle Learn:** Gerencia o grupo de instâncias EC2 da aplicação, ajustando a capacidade computacional conforme o aumento ou redução do número de jogadores ativos e substituindo automaticamente qualquer instância que apresente falha.
- **Por que ajuda:** Garante **alta disponibilidade** e **elasticidade** sem intervenção manual: a aplicação absorve picos de acesso sem queda de performance e reduz instâncias ociosas em horários de baixo movimento, otimizando custos.

---

### ⚙️ 2. Automação Operacional e Armazenamento

#### AWS Systems Manager (SSM)
- **O que faz:** Centraliza a gestão operacional, configuração e execução remota de comandos/scripts nas instâncias EC2 de forma segura e auditável.
- **Como é usado no Maplle Learn:** Automatiza rotinas de deploy, atualização de containers e manutenção nas instâncias EC2 gerenciadas pelo Auto Scaling (via *Run Command* / *Session Manager*), sem necessidade de abrir portas SSH (`22`) para a internet.
- **Por que ajuda:** Elimina o gerenciamento manual de chaves SSH e reduz drasticamente a superfície de ataque das máquinas, além de tornar o processo de entrega e atualização repetível e menos sujeito a falhas humanas.

#### Amazon S3 (Simple Storage Service)
- **O que faz:** Serviço de armazenamento de objetos altamente durável (99,999999999%), escalável e seguro para arquivos estáticos, mídias e artefatos.
- **Como é usado no Maplle Learn:** Realiza a persistência de ativos estáticos da aplicação, arquivos de mídia/recursos visuais e artefatos de build/deploy consumidos pelas rotinas automatizadas.
- **Por que ajuda:** Desacopla o armazenamento de arquivos das instâncias EC2 (tornando as instâncias *stateless* para que o Auto Scaling possa criá-las ou destruí-las livremente sem perda de dados), com altíssima disponibilidade e baixo custo por GB.

---

### 📊 3. Observabilidade de Produção

#### Amazon CloudWatch RUM (`aws-rum-web`)
- **O que faz:** Serviço de *Real User Monitoring* que coleta métricas reais de desempenho, navegação e erros diretamente do navegador dos usuários finais.
- **Como é usado no Maplle Learn:** Integrado ao frontend React/Vite por meio do SDK [`aws-rum-web`](https://github.com/aws-observability/aws-rum-web), conectado ao *App Monitor* `maplle-learn-prod` (`sa-east-1`). Captura visualizações de página, Core Web Vitals (LCP, INP, CLS), exceções de JavaScript em tempo de execução e falhas de requisições HTTP.
- **Por que ajuda:** Em duelos com cronômetro por rodada, engasgos de interface ou erros silenciosos de rede prejudicam a experiência do jogador. O CloudWatch RUM permite diagnosticar gargalos reais em diferentes dispositivos e conexões e priorizar correções com base em telemetria real de produção.

---

### 🔐 4. Segurança, Governança e FinOps

#### Amazon Cognito Identity Pool
- **O que faz:** Serviço de federação de identidades que concede credenciais temporárias e restritas da AWS (via STS) para clientes não autenticados no navegador.
- **Como é usado no Maplle Learn:** Faz a ponte segura entre o navegador do jogador e a API do CloudWatch RUM. Sempre que uma sessão amostrada inicia no frontend, o SDK solicita credenciais temporárias ao Identity Pool em `sa-east-1` para assinar o envio dos eventos de telemetria.
- **Por que ajuda:** Permite que o frontend envie dados diretamente para a AWS **sem jamais expor chaves fixas de acesso** (`AWS_ACCESS_KEY_ID` ou `AWS_SECRET_ACCESS_KEY`) no código-fonte ou no bundle público.

#### AWS IAM (Identity and Access Management)
- **O que faz:** Controla permissões granulares de acesso entre usuários, instâncias e serviços AWS por meio de *Roles* e *Policies*.
- **Como é usado no Maplle Learn:** Aplica o princípio do **privilégio mínimo (*Least Privilege*)** em duas frentes:
  1. **Role do Cognito (Client-side):** autoriza exclusivamente a ação `rum:PutRumEvents` restrita ao ARN do monitor `maplle-learn-prod`.
  2. **Instance Profile das EC2:** concede às instâncias apenas as permissões necessárias para comunicação com o **AWS Systems Manager** e leitura de artefatos no **Amazon S3**.
- **Por que ajuda:** Garante isolamento e segurança em profundidade — mesmo se um token temporário do navegador for inspecionado, ele não possui permissão para ler dados, alterar recursos ou acessar qualquer outro serviço da conta.

#### AWS CloudTrail
- **O que faz:** Serviço de auditoria e governança que registra o histórico contínuo de chamadas de API e eventos de gerenciamento realizados na conta AWS.
- **Como é usado no Maplle Learn:** Monitora e registra automaticamente alterações administrativas nos recursos do projeto (instâncias EC2, grupos de Auto Scaling, buckets S3, App Monitor do RUM, políticas IAM e Identity Pool) na camada gratuita de eventos de gerenciamento.
- **Por que ajuda:** Assegura rastreabilidade completa (*quem fez o quê, quando e de onde*) sobre toda a infraestrutura cloud sem custo adicional.

#### AWS Pricing Calculator (FinOps)
- **O que faz:** Simulador oficial para projetar custos mensais e anuais de serviços AWS por região, volume de tráfego e premissas de uso.
- **Como é usado no Maplle Learn:** Utilizado para modelar a sustentabilidade financeira da arquitetura em `sa-east-1` em quatro cenários de crescimento (de 1 mil a 1 milhão de MAU).
- **Por que ajuda:** Orienta decisões técnicas baseadas em custo antes mesmo de escalar — como calibrar a amostragem do RUM de 20% para 5% em alta escala, reduzindo em 75% o gasto projetado com telemetria.

---

### ⚙️ Configuração do App Monitor (`maplle-learn-prod`)

| Parâmetro | Valor / Estado | Motivo técnico |
| :-- | :-- | :-- |
| **App Monitor** | `maplle-learn-prod` | Identificador do ambiente de produção |
| **Região AWS** | `sa-east-1` (São Paulo) | Menor tempo de resposta para jogadores no Brasil |
| **Amostragem de sessões** | `20%` | Equilíbrio entre visibilidade estatística e permanência na franquia gratuita (1M eventos/mês) |
| **Performance telemetry** | ✅ Ativada | Mede carregamento de páginas e fluidez da interface durante as partidas |
| **JavaScript errors** | ✅ Ativada | Captura exceções não tratadas no cliente React |
| **HTTP errors** | ✅ Ativada | Monitora falhas nas chamadas às APIs e Edge Functions |
| **X-Ray tracing** | ⛔ Desativado | Mantido desligado enquanto as Edge Functions operam no Supabase |
| **Cookies do RUM** | ⛔ Desativados | Preserva a privacidade do usuário e reduz requisitos de consentimento de cookies |
| **Autorização** | Cognito Identity Pool + IAM Role | Credenciais temporárias restritas apenas a `rum:PutRumEvents` |

> [!NOTE]
> **Escopo atual da observabilidade:** O CloudWatch RUM monitora o frontend e as requisições observadas pelo navegador, enquanto EC2, Auto Scaling, S3 e CloudTrail operam na camada de infraestrutura e auditoria da AWS. Os logs das Edge Functions, do Auth e do banco continuam nos recursos nativos do Supabase.

### 🔭 Próximas evoluções na AWS

| Serviço planejado | O que faz | Como vai ajudar o Maplle Learn |
| :-- | :-- | :-- |
| **AWS Budgets** | Monitora gastos e dispara alertas automáticos por e-mail/SNS ao atingir limites definidos | Evita surpresas na fatura caso o volume de eventos RUM ou recursos EC2 ultrapasse o orçamento previsto |
| **CloudWatch Synthetics** | Executa scripts automatizados (*Canaries*) simulando usuários reais em intervalos programados | Testa 24/7 os fluxos críticos (login, criação de sala e rodada) e alerta sobre indisponibilidade antes dos usuários |
| **CloudWatch Logs** | Centraliza, indexa e permite consultas estruturadas sobre logs de aplicação e sistema | Unificará logs das instâncias EC2/SSM e eventual exportação dos logs do Supabase para correlação ponta a ponta |
| **AWS X-Ray** | Rastreamento distribuído entre requisições do cliente e serviços de backend | Permitirá mapear latência exata entre frontend, EC2 e serviços integrados |

---

## 💰 Custos e escalonamento

Projeção mensal, em **US$**, para quatro cenários de usuários ativos mensais (MAU). Os valores usam preços de lista consultados em 29/11/2026 e premissas de uso estimadas, portanto são **projeções, não faturas**. A parte de observabilidade AWS foi calculada no [AWS Pricing Calculator](https://calculator.aws/#/estimate?id=ca654d2519eabdc714945ee1aba7c58def01605b) (região São Paulo); Gemini, Supabase e Vercel usam as páginas oficiais de preços.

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
> **AWS:** na simulação de observabilidade do Calculator, apenas o CloudWatch RUM tem cobrança direta por eventos ingestados. Cognito Identity Pool, IAM Role e CloudTrail (eventos de gerenciamento) não possuem custo direto; custos de instâncias EC2 e armazenamento S3 variam conforme o dimensionamento do grupo de Auto Scaling e o volume de objetos armazenados.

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
- **Auto Scaling & S3:** ajustar políticas de *scale-in* agressivas fora dos horários de pico e aplicar regras de ciclo de vida (*S3 Lifecycle*) para expirar artefatos antigos de build.
- **Dados:** definir retenção para `match_rounds` e `match_answers`.
- **Planejados e fora do total:** CloudWatch Synthetics (≈ US$ 25,12/mês no Calculator, região São Paulo, para 11.520 execuções), AWS Budgets (sem custo para alertas sem ações) e exportação dos logs do Supabase para o CloudWatch Logs (≈ US$ 0,50/GB de ingestão).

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
- 🎟️ **Credenciais temporárias do Amazon Cognito** vinculadas a uma **IAM Role** restrita a `rum:PutRumEvents` para envio de telemetria RUM
- 🛡️ **Instance Profiles IAM + AWS Systems Manager** para operação segura das instâncias EC2 sem exposição de SSH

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
```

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

- O deploy web contínuo é realizado a partir do repositório conectado à Vercel e pipelines CI/CD.
- A infraestrutura AWS em `sa-east-1` utiliza **Amazon EC2** sob **Auto Scaling**, com entrega e manutenção automatizadas via **AWS Systems Manager** e armazenamento de ativos/artefatos no **Amazon S3**.
- As **Supabase Edge Functions** e as alterações de banco são implantadas e gerenciadas no projeto Supabase.

---

## 🗺️ Roadmap

<table>
<tr>
<td width="50%" valign="top">

### ✅ Implementado

- [x] Estrutura inicial com React, TypeScript e Vite
- [x] Identidade visual e mascote Maplle (Rive)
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
- [x] Containerização com Docker e deploy contínuo
- [x] Infraestrutura AWS em `sa-east-1` (EC2, Auto Scaling, Systems Manager, S3, CloudWatch RUM, Cognito, IAM e CloudTrail)

</td>
<td width="50%" valign="top">

### 🔜 Próximos passos

- [ ] Evoluir métricas e alertas de observabilidade
- [ ] Configurar AWS Budgets
- [ ] Adicionar testes sintéticos com CloudWatch Synthetics
- [ ] Avaliar exportação de logs do Supabase para o CloudWatch Logs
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

A evolução técnica também faz parte da proposta: construir uma aplicação completa com autenticação, regras de acesso, operações de backend, sincronização em tempo real, computação elástica, automação de deploy, governança cloud e observabilidade desde as etapas iniciais.

---

<div align="center">

**Maplle Learn**

*Learn together. Grow together. Parlez français!* 🔮

<sub>Desenvolvido por Breno, Kalell, Joermerson, Gabriel e Nathyel</sub>

</div>
