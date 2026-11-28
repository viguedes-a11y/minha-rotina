# Metodologia — Foco

> Status: proposta para discussão · Atualizado em 2026-11-28

## 1. A hierarquia (definida pela usuária)

Referência: `docs/referencias/hierarquia.jpg`. Seis níveis, do mais amplo ao mais concreto,
cada um com a pergunta que responde:

| Nível | Pergunta que responde |
|---|---|
| 1. **Visão de vida** | Onde quero chegar |
| 2. **Metas anuais** | O que quero conquistar |
| 3. **Ciclos de 12 semanas** | O que vou priorizar |
| 4. **Projetos** (e subprojetos) | O que preciso construir |
| 5. **Tarefas semanais** | O que preciso executar |
| 6. **Ações diárias** (incluindo as 3 prioridades e os blocos de tempo do dia) | O que faço hoje |

Essas perguntas devem aparecer na interface como subtítulos das telas de cada nível — elas
explicam o método sem precisar de manual.

**Áreas da vida não são um nível**: são uma classificação que atravessa todos eles. Cada visão,
meta, projeto e tarefa pertence a uma área, o que permite filtrar e ver o equilíbrio entre elas.

Itens fora da hierarquia, mas ligados a ela:

- **Tarefas avulsas** (sem projeto) — permitidas, mas o app mostra quantas existem para evitar que
  virem a maior parte do trabalho.
- **Tarefas recorrentes** — rotinas (ex.: pagar contas, aula de espanhol às terças).
- **Hábitos** (futuro) — comportamentos contínuos, ligados a uma área.

## 2. Base: “O Ano em 12 Semanas”

Conceitos do livro (Brian P. Moran e Michael Lennington) que adotamos, adaptados:

| Conceito do método | Como entra no Foco |
|---|---|
| Visão | Tela de visão por área da vida |
| O ano tem 12 semanas | Ciclo de 12 semanas é a unidade principal de planejamento |
| Metas de 12 semanas | Metas do ciclo, derivadas das metas anuais |
| Táticas | Tarefas semanais dos projetos, atribuídas a semanas específicas |
| Plano semanal | Tela “Semana”: o que precisa ser feito nesta semana |
| Medição (índice de execução) | % de tarefas semanais concluídas; meta de referência: 85% |
| Indicadores de antecedência e de resultado | Em cada meta: o que medimos de esforço e o que medimos de resultado |
| Bloqueio de tempo (blocos estratégicos, de reserva e de respiro) | Plano do dia em blocos de tempo, ajustável ao longo do dia (ver seção 3.5) |
| Reunião semanal de responsabilidade | Revisão semanal guiada (individual) |
| Semana 13 | Semana de revisão, celebração e planejamento do próximo ciclo |

## 3. A adaptação central: regras de foco

O maior desafio declarado é **administrar vários projetos ao mesmo tempo e concluir antes de iniciar
outros**. Por isso o Foco adiciona regras próprias ao método:

### 3.1 Limite de projetos ativos
- Cada ciclo tem um **número máximo de projetos ativos** (proposta: **3**, configurável).
- Os demais ficam em **Fila** (aprovados, aguardando) ou **Ideias** (ainda não avaliados).
- Para ativar um projeto com o limite cheio, é preciso **concluir** ou **pausar** um ativo.
  Pausar pede um motivo curto — o objetivo é tornar a troca consciente, não proibida.

### 3.2 Todo projeto tem um “pronto”
- Ao criar um projeto: **resultado esperado**, **critério de pronto** e **prazo** (dentro do ciclo
  sempre que possível).
- Projeto grande demais para 12 semanas → dividir em subprojetos ou fases.

### 3.3 Três prioridades por dia
- A tela Hoje destaca **até 3 prioridades**, de preferência ligadas a projetos ativos.
- O resto do dia é “também hoje” — visível, mas secundário.

### 3.5 Blocos de tempo flexíveis
Pedido da usuária: **blocos de tempo planejados, mas ajustáveis conforme o dia**
(referência: `docs/referencias/blocos-de-tempo.png`).

- O dia tem um horário de início e fim (ex.: 07:00 → 21:00) e é dividido em **blocos**
  (ex.: Rotina da manhã, Trabalho profundo, Almoço, Exercício).
- Tarefas podem ser colocadas **dentro** de um bloco ou com horário próprio.
- O plano é um ponto de partida, não uma regra: durante o dia é possível arrastar,
  encurtar, alongar ou trocar blocos.
- **Empurrar em cascata**: se algo atrasou, um toque desloca os blocos seguintes.
- O que não coube volta para a lista do dia ou vai para amanhã — sem culpa, sem alarmes.
- **Modelos de dia** (ex.: “dia de trabalho”, “dia leve”) evitam montar tudo do zero.
- Blocos do tipo do método: estratégico (trabalho profundo nos projetos ativos), reserva
  (e-mails, pendências) e respiro (pausas, lazer).

### 3.6 Projetos vs. áreas
Algo que **nunca termina** é área ou hábito, não projeto. Exemplo de como a lista atual pode se
organizar (**a validar com a usuária**):

| Hoje listado como projeto | Proposta de classificação |
|---|---|
| PlanetaZen | Projeto(s) na área **Trabalho e negócios** |
| Pausa e Escolha — produtos digitais | Projeto(s) na área **Trabalho e negócios** (cada produto pode ser um subprojeto) |
| Mudança para Valência | Projeto na área **Vida e moradia** (com subprojetos: documentos, moradia, logística…) |
| Independência financeira | **Área Finanças** + metas anuais; projetos concretos dentro dela |
| Desenvolvimento pessoal | **Área Crescimento pessoal**; projetos/hábitos dentro dela |
| Estudo de idiomas | **Área Crescimento pessoal** (ou Valência); projeto com marco, ex.: “nível B1 em espanhol” |
| Saúde e bem-estar | **Área Saúde**; principalmente hábitos e recorrentes |

### 3.7 Hábitos
Comportamentos contínuos (ex.: mover o corpo, meditar, estudar espanhol 30 min) ficam como
**hábitos** ligados a uma área, não como projetos. Visualização de referência: **ano em pixels**
— um quadradinho por dia, colorido conforme o registro (`docs/referencias/habitos-ano-em-pixels.jpg`).

## 4. Os rituais

| Ritual | Quando | Duração | O que acontece |
|---|---|---|---|
| Planejamento do dia | Manhã (ou noite anterior) | 2–5 min | Escolher as 3 prioridades; revisar o que está agendado |
| Revisão semanal | Fim de semana (dia configurável) | 20–30 min | Marcar o que foi feito, ver índice de execução, ajustar, planejar a próxima semana |
| Revisão do ciclo | Semana 13 | 1–2 h | Resultado de cada meta, projetos concluídos, lições, escolher projetos do próximo ciclo |
| Revisão anual | Dezembro/janeiro | Meio dia | Revisitar visão e áreas; definir metas do ano |

### Roteiro proposto da revisão semanal
1. **Esvaziar** — processar tarefas capturadas sem organização.
2. **Medir** — índice de execução da semana (automático) e indicadores das metas.
3. **Refletir** — o que funcionou, o que travou (2–3 perguntas curtas).
4. **Checar o foco** — algum projeto ativo ficou sem tarefas? Algum deveria ser pausado/concluído?
5. **Planejar** — escolher as tarefas da próxima semana para cada projeto ativo.

## 5. Calendário de ciclos (proposta)

Ciclos alinhados ao ano, começando na segunda-feira:

| Ciclo | Semanas 1–12 | Semana 13 |
|---|---|---|
| 1 / 2027 | 2027-01-04 → 2027-03-28 | 2027-03-29 → 2027-04-04 |
| 2 / 2027 | 2027-04-05 → 2027-06-27 | 2027-06-28 → 2027-07-04 |
| 3 / 2027 | 2027-07-05 → 2027-09-26 | 2027-09-27 → 2027-10-03 |
| 4 / 2027 | 2027-10-04 → 2027-12-26 | 2027-12-27 → 2028-01-02 |

Alternativa: começar já com um ciclo “de teste” em dezembro de 2026. Decisão em aberto.

## 6. Pontos para discutir

- O limite de 3 projetos ativos faz sentido? Deve valer no total ou por área?
- Projetos “de manutenção” (ex.: operação contínua do PlanetaZen) contam no limite?
- A meta de 85% de execução é a referência certa, ou preferimos começar mais leve?
- Blocos de tempo: já no MVP (versão simples) ou logo depois?
