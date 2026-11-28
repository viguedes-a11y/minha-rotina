# AGENTS.md — Foco

Guia para qualquer agente de IA (ou pessoa) que trabalhe neste repositório.
Leia este arquivo inteiro antes de propor ou alterar qualquer coisa.

## 1. O que é este projeto

**Foco** (nome provisório) é um aplicativo de gestão de **áreas da vida, metas, ciclos de 12 semanas,
projetos e tarefas**, com ênfase em **concluir projetos antes de iniciar outros**.

- Uso inicial: pessoal (uma única usuária, a dona do repositório).
- Futuro possível: produto comercial. Decisões técnicas não devem fechar essa porta,
  mas também não devem antecipar complexidade que o uso pessoal ainda não exige.
- Plataformas: celular e computador, com a mesma experiência adaptada a cada tela.

## 2. Fase atual: MVP DE USO PESSOAL (Fase 2)

O app de verdade está em `foco/` (React + FastAPI + PostgreSQL, hospedado na Railway, como o PlanetaZen).
O protótipo antigo (`prototipo/foco.html`) fica só como referência visual.

O trabalho continua **por etapas, em conjunto com a usuária**:

1. Proponha; não decida sozinho. Toda escolha relevante vira uma pergunta ou uma opção recomendada.
2. Mudanças pequenas e revisáveis. Teste no celular (largura ~390 px) e no computador antes de entregar.
3. Quando uma decisão for tomada, registre-a em `docs/07-decisoes.md` e atualize os documentos afetados.
4. **Nunca perder dados**: nada de apagar ou recriar tabelas; o modelo de dados é a tabela genérica
   `registros` (tipo + JSON). Campos novos entram no JSON, com valor padrão no app.

### Convenções do código
- Frontend em `foco/frontend/src`: uma página por arquivo em `pages/`, peças comuns em `ui.jsx`,
  datas e regras em `util.js`, dados e salvamento em `store.jsx` (atualiza a tela na hora e salva no servidor).
- Backend em `foco/backend/main.py`; dados iniciais em `seed.py` (só o que a usuária contou, nada inventado).
- Estética: tons neutros (bege, oliva), Cormorant Garamond nos títulos, Inter no texto, Allura em toques
  cursivos, rótulos de seção em caixa alta com ✧, fotos com o filtro `--photo`. Referências em `docs/referencias/`.

## 3. Mapa da documentação

| Arquivo | Conteúdo |
|---|---|
| `docs/01-visao-do-produto.md` | Problema, para quem, princípios, o que o Foco é e não é |
| `docs/02-metodologia.md` | Hierarquia, adaptação do método de 12 semanas, regras de foco |
| `docs/03-funcionalidades.md` | Catálogo de funcionalidades com prioridade (MVP / depois) |
| `docs/04-navegacao.md` | Estrutura de telas e navegação (celular e computador) |
| `docs/05-referencias-visuais.md` | Direções visuais, tipografia, cores, referências |
| `docs/06-roadmap.md` | Fases, entregas e critérios para avançar |
| `docs/07-decisoes.md` | Registro de decisões tomadas e perguntas em aberto |
| `foco/` | O app de verdade (veja `foco/README.md` para publicar) |
| `prototipo/foco.html` | Protótipo antigo, só referência visual |
| `docs/referencias/` | Imagens de referência enviadas pela usuária (hierarquia, estética, hábitos, blocos de tempo) |

## 4. Glossário do domínio

Use sempre estes termos, em português, na interface, na documentação e (no futuro) no código.

Hierarquia (6 níveis, com a pergunta que cada um responde):
Visão de vida (onde quero chegar) → Metas anuais (o que quero conquistar) → Ciclos de 12 semanas
(o que vou priorizar) → Projetos (o que preciso construir) → Tarefas semanais (o que preciso
executar) → Ações diárias (o que faço hoje).

- **Área da vida** — dimensão permanente da vida (ex.: Saúde, Finanças). Não termina.
  Não é um nível da hierarquia: classifica itens de todos os níveis.
- **Visão** — como a usuária quer que cada área esteja em 3–5 anos. Texto livre, inspirador.
- **Meta anual** — resultado concreto e mensurável para o ano, ligado a uma área.
- **Ciclo** — período de 12 semanas de execução + 1 semana de revisão (semana 13).
- **Bloco de tempo** — faixa de horário planejada no dia (ex.: Trabalho profundo 09:00–12:00),
  ajustável ao longo do dia.
- **Meta do ciclo** — recorte da meta anual que cabe em um ciclo.
- **Projeto** — esforço com **início, fim e critério de pronto**. Pode ter subprojetos.
- **Projeto ativo** — projeto em execução no ciclo atual. **Não há limite** de ativos;
  eles ficam em uma ordem de prioridade definida pela usuária.
- **Ideia** — projeto registrado, ainda não iniciado.
- **Tarefa semanal** — passo planejado para uma semana específica (no método: “tática”).
- **Ação diária** — o que de fato será feito em um dia; inclui as **prioridades do dia**.
- **Tarefa recorrente** — tarefa que se repete em um padrão (diária, semanal, etc.).
- **Hábito** — comportamento contínuo acompanhado por frequência (fase futura).
- **Revisão semanal** — ritual de fechar a semana, medir execução e planejar a próxima.
- **Índice de execução** — % das tarefas semanais planejadas que foram concluídas.

## 5. Princípios que guiam qualquer proposta

1. **Prioridade clara, sem limites impostos.** O app não limita quantos projetos existem; ele deixa
   claro o que vem primeiro e mostra o progresso, para que cada projeto chegue ao fim.
2. **Hoje em primeiro lugar.** A tela mais usada é a do dia; ela precisa abrir rápido e ser clara.
3. **Cada tarefa tem um porquê.** Sempre que possível, uma tarefa se liga a um projeto, que se
   liga a uma meta, que se liga a uma área.
4. **Minimalismo elegante.** Poucos elementos por tela, muito respiro, tipografia cuidadosa.
5. **Captura sem atrito.** Adicionar uma tarefa deve levar segundos; organizar pode vir depois.

## 6. Sobre este repositório

- Os arquivos `index.html` (“Minha Rotina”) e `marmitas.html` são páginas pessoais já existentes,
  **independentes do Foco**. Não altere esses arquivos sem pedido explícito.
- A identidade visual de `index.html` (verde profundo, dourado, creme; Cormorant Garamond + DM Sans)
  é uma das referências visuais em discussão — veja `docs/05-referencias-visuais.md`.
- Se o Foco vai morar neste repositório ou em um repositório próprio ainda está em aberto
  (`docs/07-decisoes.md`).

## 7. Convenções

- Idioma: português do Brasil em documentação, interface e mensagens de commit.
- Datas absolutas (ex.: 2026-11-28), nunca “semana que vem”.
