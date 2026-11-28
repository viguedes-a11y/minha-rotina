# Estrutura de navegação — Foco

> Status: proposta para discussão · Atualizado em 2026-11-28

## 1. Ideia geral

A navegação segue a hierarquia **do mais próximo (hoje) para o mais distante (visão)**.
O que é usado todo dia fica a um toque; o que é usado uma vez por ciclo fica um nível abaixo.

| Frequência de uso | Telas |
|---|---|
| Várias vezes ao dia | Hoje, captura rápida (+) |
| Algumas vezes por semana | Semana, Projetos |
| Uma vez por semana | Revisão semanal |
| Uma vez por ciclo | Ciclo, Metas |
| Raramente | Áreas e visão, Configurações |

## 2. Celular — barra inferior com 4 abas + botão central

```
┌─────────────────────────────┐
│                             │
│        (conteúdo)           │
│                             │
├─────────────────────────────┤
│ Hoje  Semana  (+)  Projetos  Ciclo │
└─────────────────────────────┘
```

- **Hoje** — 3 prioridades, também hoje, recorrentes, atrasadas; alterna entre lista e linha do tempo (blocos).
- **Semana** — plano da semana por dia; alternância para visão mensal.
- **(+)** — captura rápida, disponível em qualquer tela.
- **Projetos** — ativos no topo, em ordem de prioridade; abaixo Ideias, Pausados, Concluídos.
- **Ciclo** — semana X de 12, metas do ciclo, índice de execução, acesso à revisão semanal.

Acessos secundários (pelo ícone de perfil/menu no topo): Metas anuais, Áreas e visão,
Caixa de entrada, Histórico de revisões, Configurações.

## 3. Computador — barra lateral

```
┌──────────────┬──────────────────────────────┬───────────────┐
│ Foco         │                              │               │
│              │                              │  Detalhe da   │
│ Hoje         │       Conteúdo principal     │  tarefa ou    │
│ Semana       │                              │  projeto      │
│ Calendário   │                              │  (painel      │
│ Projetos     │                              │   opcional)   │
│ Ciclo        │                              │               │
│ Metas        │                              │               │
│ Áreas        │                              │               │
│ ──────────   │                              │               │
│ Entrada (3)  │                              │               │
│ Revisão      │                              │               │
└──────────────┴──────────────────────────────┴───────────────┘
```

- Mais espaço permite expor todos os níveis na barra lateral.
- Painel de detalhe à direita evita trocar de tela para editar.
- Atalhos de teclado (ex.: `N` nova tarefa, `T` hoje, `W` semana) — fase V2.

Cada tela de nível da hierarquia mostra, como subtítulo, a pergunta que ela responde
(ex.: Projetos — “O que preciso construir”). Ver `02-metodologia.md`, seção 1.

## 4. Telas principais (rascunho de conteúdo)

### Hoje
```
Sábado, 28 de novembro          Semana 4 de 12

PRIORIDADES
○ Enviar documentos do visto          Valência
○ Revisar página de vendas            Pausa e Escolha
○ 30 min de espanhol                  Idiomas

TAMBÉM HOJE
○ Responder fornecedor                PlanetaZen
○ Pagar contas                        ↻ recorrente

ATRASADAS (2)                         reprogramar →
```

### Hoje — modo linha do tempo (blocos de tempo)
Alternância no topo da tela Hoje: **Lista | Linha do tempo**.
```
07:00 → 21:00                     [+ Bloco] [+ Tarefa] [Cascata]

07:00 ┃ Rotina da manhã  07:00–09:00
09:00 ┃ Trabalho profundo · Valência  09:00–12:00
      ┃   ○ Enviar documentos do visto
12:30 ┃ Almoço  12:30–13:30
14:00 ┃ Pausa e Escolha  14:00–16:00
      ┃   ○ Revisar página de vendas
18:00 ┃ Exercício  18:00–19:00
```
Arrastar para mover, puxar a borda para alongar, “Cascata” empurra o resto do dia.

### Projetos
```
ATIVOS  (ordem de prioridade)
▸ Mudança para Valência     ████████░░  72%   prazo 15/03
▸ Lançar produto X          ███░░░░░░░  30%   prazo 28/03

IDEIAS (6)   PAUSADOS (1)   CONCLUÍDOS
```

### Ciclo
```
Ciclo 1 · 2027        Semana 4 de 12   ▮▮▮▮▯▯▯▯▯▯▯▯ ▯

Execução desta semana   78%    (meta 85%)
Execução do ciclo       82%

METAS DO CICLO
• Visto aprovado                      em andamento
• Produto X com 20 vendas             6 / 20

[ Fazer revisão semanal ]
```

## 5. Fluxos-chave a validar

1. **Capturar → organizar**: “+” → título → (opcional) projeto/data → caixa de entrada se vazio.
2. **Priorizar projetos**: arrastar os projetos ativos para definir a ordem de prioridade.
3. **Planejar a semana**: para cada projeto ativo, escolher as tarefas da semana.
4. **Escolher prioridades do dia**: a partir das tarefas da semana, marcar até 3.
4b. **Montar e ajustar o dia**: aplicar um modelo de dia, encaixar tarefas nos blocos, ajustar ao longo do dia.
5. **Revisão semanal**: roteiro de 5 passos (ver `02-metodologia.md`).

## 6. Pontos para discutir

- “Ciclo” merece uma aba própria no celular, ou fica dentro de “Projetos”?
- O calendário mensal precisa de aba própria ou basta a alternância dentro de “Semana”?
- Onde a usuária quer ver as áreas da vida no dia a dia: como cor/etiqueta, filtro, ou ambos?
