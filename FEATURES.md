# 7Champ — Funcionalidades e Diferenciais

Fantasy-draft de Fórmula 1 histórica: você monta uma grid de pilotos e carros
de qualquer época (1950 até hoje), disputa uma mini-temporada de 5 corridas
simuladas, e tenta vencer o campeonato de Pilotos ou de Construtores. Tudo
gratuito, sem conta, direto no navegador.

## Como se joga

- **2 modos de jogo**
  - **Modo 1 — Skill Duel**: você draft 2 pilotos que dividem 1 carro
    (mesma máquina, comparação pura de habilidade).
  - **Modo 2 — Frankenstein Car**: você draft 1 piloto + monta um carro
    especulativo combinando **motor de um ano/equipe** + **chassi de outro
    ano/equipe** (2 sorteios de carro, não 1). Ver seção **Frankenstein
    Car — Cálculo de Rating** abaixo.
- **Draft às cegas**: os picks são revelados como cartas misteriosas, uma de
  cada vez (piloto(s) primeiro, depois motor/chassi ou carro), com animação
  de embaralhar antes de virar a carta. No Modo 2, as 3 cartas (piloto,
  motor, chassi) ficam posicionadas sobre um desenho pontilhado/sem
  preenchimento de um carro de F1, cada uma no local anatômico da peça.
- **Budget e rerolls**: você começa com 120 de orçamento e pode pagar para
  rerolar um pick até 3 vezes, com custo progressivo (15 / 30 / 60) — decidir
  quando "aceitar o que veio" ou torrar orçamento numa nova tentativa é a
  tensão central do draft. No Modo 2, piloto/motor/chassi são rerolados
  independentemente, cada um consumindo do mesmo orçamento de 3 rerolls.
- **Grid histórico real**: todo piloto, carro e ano vem de dados reais de F1
  (via API Jolpica-F1) — de 1950 até a última temporada completa. Não existe
  combinação inventada nos pilotos/carros "de preenchimento" (fillers) do
  resto da grid.

## Sistema de ratings

- **Driver Rating** e **Car Rating** (0–99), calculados a partir do
  desempenho histórico real daquele piloto/carro na temporada de origem.
- **Adaptation Factor** (±15): ajuste que reflete o quão bem aquele piloto
  se adapta àquele carro específico (relevante nas combinações
  hipotéticas do Modo 2).
- **Final Rating** (0–100): nota final "de poder de fogo" do pick, média do
  Driver Rating e Car Rating ajustada pelo Adaptation Factor — é a nota
  que decide o resultado das corridas.
- **Badge de rating vistoso** no reveal do draft: 4 níveis visuais (cinza →
  amarelo → vermelho/laranja de destaque → dourado pulsante para picks de
  90+), pra dar um momento de suspense/recompensa a um pick muito bom.

## Frankenstein Car — Cálculo de Rating (Modo 2)

Substitui o antigo "sortear 1 carro pronto de um ano" por uma montagem
especulativa em 2 peças, evitando qualquer tentativa de simular física real
(inviável para décadas sem dados de engenharia estruturados).

- **Motor** (sorteado de um ano/equipe) → gera o **Power Score** (0–99).
- **Chassi** (sorteado de outro ano/equipe, aero incluída) → gera o
  **Handling Score** (0–99).
- Ambos vêm direto da mesma fórmula do `Car Rating` já usada no resto do
  jogo — sem curadoria manual por enquanto (ajustes editoriais por
  era/equipe, tipo "motor turbo Honda 1988 = Power +15", ficam como item de
  backlog futuro, do mesmo porte do trabalho de curadoria de dados de
  pista).

```
FinalCarRating = (PowerScore_motor × 0.5) + (HandlingScore_chassi × 0.5)
```

- `FinalCarRating` entra no `Final Rating` normalmente, no lugar do Car
  Rating de carro único.
- **Sem equipe real por trás da montagem**: motor e chassi podem vir de
  equipes/anos completamente diferentes, então o campeonato de
  Construtores e o Álbum de figurinhas tratam a construção do jogador de
  forma genérica, como **"Your Team"** — não é uma equipe real
  colecionável (o Álbum registra só a figurinha do piloto nesse modo).
- **Não há penalidade por combinação anacrônica** (ex: motor 2020 + chassi 1960) — isso é o ponto central do modo, não um erro. Combinações com gap
  extremo entre os anos do motor/chassi recebem um selo visual **"Extreme
  Mismatch"** (sem emoji — reaproveita a linguagem visual do badge de
  rating), reaproveitando a lógica de raridade que já existe pros combos
  hipotéticos.

## Simulação de corrida

Cada corrida da mini-temporada roda numa simulação orientada a eventos, não
é só "quem tem rating maior vence":

- Incidente na largada, safety car, bandeira vermelha, chuva surpresa
- DNF (abandono), com penalidade de grid herdada para a _próxima_ corrida
- Degradação de pneus progressiva (varia por circuito)
- Janelas de ultrapassagem, disputa acirrada na última volta, decisão dos
  comissários, foto de chegada
- Cada circuito tem estatísticas próprias (carga aerodinâmica, desgaste de
  pneu, chance de chuva, dificuldade de ultrapassagem) que pesam no evento

## Mini-temporada e campeonato

- 5 corridas sorteadas entre **20 circuitos reais**, cada um com o traçado
  extraído de referências reais (mapas do Wikimedia Commons), não desenhado
  à mão — inclusive detalhes como o cruzamento em "8" de Suzuka.
- Sistema de pontos igual ao da F1 atual (25-18-15-12-10-8-6-4-2-1).
- Duplo campeonato: **Pilotos** e **Construtores** (agrupados por
  equipe+ano — um Ferrari '75 e um Ferrari '05 contam como carros
  diferentes). Vencer qualquer um dos dois conta como vitória da partida.
- Tela de resultado final destaca claramente qual(is) linha(s) da tabela são
  do jogador (cor de destaque + ícone).
- **Share grid**: resumo da mini-temporada em emojis (🟩 pódio / 🟨 pontos /
  🟥 fora), copiável com um clique — no estilo Wordle.

## Match History (Histórico de Partidas)

> Renomeado — antes chamado de "Álbum". Ver a seção **Sticker Album** abaixo
> para a nova feature de colecionismo, que agora usa o nome "Álbum".

- Histórico de todas as mini-temporadas já jogadas: data, modo, picks,
  resultado.
- Detecção automática de **combo raro**: quando o gap entre o ano do piloto
  e o ano do carro é grande (picks hipotéticos ou carro compartilhado
  "improvável"), a combinação é marcada como rara.
- Conquista **"SevenChamp"**: desbloqueia após vencer 7 mini-temporadas.
- Progresso salvo localmente no navegador (sem necessidade de criar conta
  hoje — login/perfis está planejado para o futuro, com banco em Supabase).

## Sticker Album (Álbum de Figurinhas)

Álbum de colecionismo, estilo figurinha Panini, separado do Match History.

- **Regra de desbloqueio**: o jogador ganha a figurinha de um piloto/equipe
  apenas ao **completar a mini-temporada inteira** (5 corridas) usando
  aquele piloto/equipe — incentiva terminar partidas, não só começar. No
  Modo 2 (Frankenstein Car), só a figurinha do piloto é registrada — não
  existe uma equipe real por trás da montagem motor+chassi pra colecionar.
- **1 figurinha por piloto/equipe, independente do ano**: jogar de novo com
  um piloto/equipe já colecionado (em outro ano) não gera duplicata — a
  figurinha representa a identidade do piloto/equipe, não o ano específico.
- **Raridade visual**: reaproveita a mesma lógica visual do badge de rating
  (4 níveis, do cinza ao dourado pulsante) usada no draft, a partir do
  Driver/Car Rating real daquele pick.
- **Variante "Combo Raro"**: se a figurinha foi conquistada através de uma
  combinação já detectada como rara (gap grande ano-piloto/ano-carro), ela
  ganha uma borda/efeito visual especial, diferenciando de uma figurinha
  "comum" do mesmo piloto.
- **Organização por década real**: páginas do álbum divididas por décadas
  (1950s, 1960s... 2020s), mostrando só as décadas com pelo menos 1
  figurinha coletada.
- **Progresso visível**: contador de figurinhas coletadas na tela principal
  do álbum.
- Progresso salvo localmente no navegador, mesma lógica do Match History
  (migra pro Supabase junto quando login for implementado).

## Identidade visual

- Tema escuro com vermelho de F1, tipografia Titillium Web.
- Ícones 100% em pixel-art desenhados sob medida (capacete, carro, troféu,
  bandeira, semáforo de largada etc.) — zero emoji na interface do jogo
  (a única exceção é o texto do share grid, que usa emoji de propósito por
  ser um formato pensado pra colar em chat/redes sociais).
- Bandeira de nacionalidade dos pilotos (SVG real, não emoji — emoji de
  bandeira não renderiza como imagem no Windows) nas telas de draft,
  classificação e histórico.
- Sequência de largada animada ("Lights Out") antes de cada corrida.

## Infraestrutura

- Hospedado na Cloudflare Pages (edge, gratuito/baixo custo).
- Cache dos dados históricos da API Jolpica-F1 em Cloudflare KV.

## Backlog de Ideias de Originalidade (Não Implementado)

Ideias discutidas para reforçar diferenciação frente a concorrentes diretos
(16Wins, F1-0, F1 Draft) — nenhuma implementada ainda, registradas aqui
para priorização futura.

- **Curadoria de Power/Handling por era**: ajustes editoriais manuais no
  Frankenstein Car (ex: motor turbo Honda 1988 = Power +15, chassi Red
  Bull era Newey = Handling +10) — ~700-900 entradas a definir, mesmo
  porte do trabalho de curadoria de dados de pista.
- **Team Radio com personalidade por era**: frase fictícia de rádio de
  equipe em certos eventos da corrida (largada, ultrapassagem, DNF), com
  tom que muda pela década do piloto (ex: piloto dos anos 60 soa mais
  seco/formal; piloto dos 2020 soa mais "orientado a dados").
- **Curva/momento nomeado no evento**: já que os traçados são reais,
  eventos de ultrapassagem/incidente podem citar o nome real da curva
  (ex: "Overtake attempt into Eau Rouge!" em Spa, "Battle through the
  Senna S" em Interlagos).
- **Underdog Multiplier**: bônus de pontuação quando um pick de orçamento
  baixo supera um pick de orçamento alto no resultado — recompensa acerto
  de avaliação, não só quem gastou mais.
- **Desafio semanal curado**: além do sorteio aleatório padrão, um desafio
  semanal com tema editorial intencional (ex: "The Wet Weather Special",
  "Giant Killer Week" favorecendo picks baratos) para gerar conteúdo
  recorrente e conversa entre jogadores.
- **Constructor Legacy**: painel (dentro do Match History ou do Sticker
  Album) somando o desempenho histórico do jogador por
  equipe/construtor ao longo de todas as partidas (ex: "68% de taxa de
  pódio com carros da Williams").
- **Denominador real de figurinhas** ("X/Y"): roster mestre de todos os
  pilotos/equipes já classificados na F1 (1950-hoje), construído uma vez
  via crawl completo da API Jolpica — hoje o Álbum mostra só a contagem
  coletada, sem total.
- **Código de figurinha compartilhável**: gerar um código pra uma
  figurinha rara/duplicada, resgatável por um amigo sem exigir login de
  nenhum dos dois lados.
